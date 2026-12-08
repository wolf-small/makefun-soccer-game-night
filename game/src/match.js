// match.js — the match itself, one job: run the game from kickoff to full time.
// Clock, score, phases (menu / play / goal / fulltime), possession, goals,
// and the frame loop. Rendering lives in render.js, sound in audio.js.
// The clock shows a 90:00 match: 120 real seconds map to 90 match minutes.

import {
  BALL_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GOAL_CELEBRATION_SECONDS,
  KEYS,
  MATCH_LENGTH_SECONDS,
  PITCH,
  PITCH_CENTER_X,
  PITCH_CENTER_Y,
  PLAYER_RADIUS,
  SHOOTING,
  TEAM_DEFS,
} from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { carryBall, createTeams, driveControlled, nearestOutfielder, passBall, placeKickoff, shootBall, trySteal, updatePlayers } from './players.js';
import { createBall, distance, resetBall, stepBall } from './physics.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { formatMatchClock } from './hud.js';

/** A fresh match: kickoff formation, 0-0, a full 90:00 on the board. */
export function createMatch() {
  const teams = createTeams();
  return {
    phase: 'menu', // menu | play | goal | fulltime
    teams,
    ball: createBall(),
    clock: MATCH_LENGTH_SECONDS,
    score: [0, 0],
    controlled: null,
    charge: 0, // shot charge, 0..1 while a shoot key is held
    charging: false,
    goalTimer: 0,
    goalScorer: null,
    flash: 0, // GOAL banner strength, 0..1
    particles: [],
    muted: false,
    frozen: false, // demo screenshots: the state is posed, the clock stands still
    elapsed: 0,
    result: null, // 'Copperfield win' | 'Draw' | ... once the whistle blows
    winner: -1, // team index, or -1 for a draw
    goldenGoal: false, // level at 90:00: the next goal wins the bowl
    overtime: 0, // seconds played past 90:00, while sudden death is on
    stats: {
      shots: [0, 0], // shots taken, per team
      passes: [0, 0], // completed passes, per team
      possession: [0, 0], // seconds on the ball, per team
    },
    events: [], // newest first, { clock, clockText, text }: goals and shots
    report: null, // lazily built by updatePlay; closed over this match
    shotName: null, // the ?shot= pose in force, or null in live play
    shotCrowd: null, // crowd state forced by a pose: seated | leaning | erupting
    ledGoal: false, // a pose's LED boards flash GOAL! without the centre banner
    runHighlight: null, // the green runner a pose points at, or null
  };
}

/** Note a match event for the log panel: newest first, keep the last four. */
function logEvent(match, text) {
  match.events.unshift({ clock: match.clock, clockText: formatMatchClock(match), text });
  if (match.events.length > 4) match.events.length = 4;
}

/** The report the players hand their shots and passes to: count them. */
function makeReport(match) {
  return {
    onShot(team, shooter) {
      match.stats.shots[team] += 1;
      logEvent(match, `SHOT #${shooter.slot + 1} ${match.teams[team].short}`);
    },
    onPass(team, passer, receiver) {
      match.stats.passes[team] += 1;
      void receiver;
      void passer;
    },
  };
}

function ownGoalX(teamIndex) {
  return teamIndex === 0 ? PITCH.left : PITCH.right;
}

function spawnCheer(match, x, y, count, color) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 220;
    match.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 120,
      life: 0.9 + Math.random() * 0.9,
      age: 0,
      size: 2 + Math.random() * 4,
      color: color ?? ['#ffd23e', '#ff7a2f', '#2fd6c2', '#ffffff'][i % 4],
    });
  }
}

function updateParticles(match, dt) {
  for (const p of match.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 300 * dt;
    p.vx *= Math.pow(0.4, dt);
  }
  match.particles = match.particles.filter((p) => p.age < p.life);
}

function kickoff(match, kickingTeam) {
  match.teams.forEach((team) => placeKickoff(team));
  resetBall(match.ball);
  match.ball.x = PITCH_CENTER_X;
  match.ball.y = PITCH_CENTER_Y;
  // The kicking team's forward takes the kickoff from the centre spot.
  const kickoffTeam = match.teams[kickingTeam];
  const forward = kickoffTeam.players.find((p) => p.role === 'FW') ?? kickoffTeam.players[0];
  const behind = TEAM_DEFS[kickingTeam].attacksRight ? -1 : 1;
  forward.x = PITCH_CENTER_X + behind * 20;
  forward.y = PITCH_CENTER_Y;
  forward.homeX = forward.x;
  forward.homeY = forward.y;
  match.ball.owner = forward;
  match.ball.x = PITCH_CENTER_X;
  match.ball.y = PITCH_CENTER_Y;
  match.controlled = nearestOutfielder(match.teams[0], match.ball);
  match.controlled.isControlled = true;
  match.charge = 0;
  match.charging = false;
}

function startPlay(match, audio) {
  match.phase = 'play';
  kickoff(match, 1);
  audio.whistle();
}

function onGoal(match, scoringTeam, audio) {
  match.score[scoringTeam] += 1;
  match.phase = 'goal';
  match.goalTimer = GOAL_CELEBRATION_SECONDS;
  match.flash = 1;
  match.goalScorer = match.ball.lastTouch;
  const scorer = match.ball.lastTouch;
  if (scorer) {
    scorer.pose = 'celebrate';
    scorer.poseT = 0;
  }
  // The nearest conceding player drops his head.
  const conceding = match.teams[1 - scoringTeam];
  const sad = nearestOutfielder(conceding, match.ball);
  if (sad) {
    sad.pose = 'disappointed';
    sad.poseT = 0;
  }
  logEvent(
    match,
    `GOAL! ${scorer ? `#${scorer.slot + 1} ` : ''}${match.teams[scoringTeam].short} ${match.score[0]}–${match.score[1]}`,
  );
  const goalX = scoringTeam === 0 ? PITCH.right : PITCH.left;
  spawnCheer(match, goalX, PITCH_CENTER_Y, 90);
  spawnCheer(match, PITCH_CENTER_X, PITCH.top + 30, 60);
  audio.cheer();
  audio.whistle();
}

function endMatch(match, audio) {
  const [home, away] = match.score;
  // Level at full time: no whistle — sudden death decides the bowl instead.
  if (!match.goldenGoal && home === away) {
    match.goldenGoal = true;
    match.overtime = 0;
    match.clock = 0;
    logEvent(match, `FULL TIME ${home}–${away} — SUDDEN DEATH`);
    audio.whistle();
    return;
  }
  match.phase = 'fulltime';
  match.clock = 0;
  match.winner = home === away ? -1 : home > away ? 0 : 1;
  match.result =
    match.winner === -1
      ? 'It ends level — honours shared under the lights.'
      : match.goldenGoal
        ? `Sudden death! ${match.teams[match.winner].name} take the Verdant Bowl.`
        : `${match.teams[match.winner].name} take the derby.`;
  // The winners celebrate, the losers drop their heads.
  for (const team of match.teams) {
    for (const player of team.players) {
      player.pose = team.teamIndex === match.winner ? 'celebrate' : 'disappointed';
      player.poseT = 0;
    }
  }
  audio.whistleLong();
}

function switchControl(match) {
  const ball = match.ball;
  if (match.controlled) match.controlled.isControlled = false;
  let next = null;
  if (ball.owner && ball.owner.team === 0) {
    next = ball.owner.role === 'GK' ? nearestOutfielder(match.teams[0], ball) : ball.owner;
  } else {
    next = nearestOutfielder(match.teams[0], ball);
  }
  match.controlled = next;
  if (next) next.isControlled = true;
}

function updatePlay(match, input, audio, dt) {
  match.elapsed += dt;
  match.report ??= makeReport(match);
  if (match.goldenGoal) {
    match.overtime += dt;
  } else {
    match.clock = Math.max(0, match.clock - dt);
  }
  if (match.flash > 0) match.flash = Math.max(0, match.flash - dt * 0.7);

  const ball = match.ball;
  const carrier = ball.owner;
  // Possession: whoever holds the ball owns the clock.
  if (carrier) match.stats.possession[carrier.team] += dt;

  // Who the player drives: the carrier when we have it, else the nearest man.
  const shouldControlCarrier = carrier && carrier.team === 0 && carrier.role !== 'GK';
  if (!match.controlled || (shouldControlCarrier && match.controlled !== carrier)) {
    switchControl(match);
  } else if (!carrier && match.controlled) {
    const nearest = nearestOutfielder(match.teams[0], ball);
    if (nearest !== match.controlled && distance(nearest.x, nearest.y, ball.x, ball.y) < 120) {
      switchControl(match);
    }
  }

  let moveDir = { x: 0, y: 0 };
  if (match.controlled) {
    moveDir = driveControlled(match.controlled, input, dt);
    if (carrier === match.controlled) carryBall(ball, carrier, moveDir);
  }

  updatePlayers(match.teams, ball, match.controlled, carrier, dt, match.report);

  // Tackles: any opponent close to the carrier can poke it loose.
  if (carrier) {
    for (const foe of match.teams[1 - carrier.team].players) {
      if (trySteal(ball, foe, carrier, match.elapsed)) {
        audio.kick();
        break;
      }
    }
    if (ball.owner) carryBall(ball, ball.owner, { x: ball.owner.vx, y: ball.owner.vy });
  }

  // Pick up a loose ball: the first player close enough, slow ball only.
  if (!ball.owner && Math.hypot(ball.vx, ball.vy) < 320) {
    for (const team of match.teams) {
      for (const player of team.players) {
        if (distance(player.x, player.y, ball.x, ball.y) < PLAYER_RADIUS + BALL_RADIUS + 2) {
          ball.owner = player;
          ball.lastTouch = player;
          ball.vx = 0;
          ball.vy = 0;
          ball.vz = 0;
          break;
        }
      }
      if (ball.owner) break;
    }
  }

  // The player's actions with the ball.
  const me = match.controlled;
  if (me && ball.owner === me) {
    const click = input.takeClick();
    if (click) {
      const receiver = passBall(ball, me, match.teams, { point: click });
      if (receiver) {
        match.stats.passes[0] += 1;
        audio.kick();
      }
    } else if (input.wasPressed(KEYS.pass)) {
      const aim = { x: moveDir.x, y: moveDir.y };
      const receiver = passBall(ball, me, match.teams, aim);
      if (receiver) {
        match.stats.passes[0] += 1;
        audio.kick();
      }
    }
    if (input.isHeld(KEYS.shoot)) {
      match.charging = true;
      match.charge = Math.min(1, match.charge + dt / SHOOTING.chargeSeconds);
    } else if (match.charging) {
      const power = SHOOTING.minPower + match.charge * (SHOOTING.maxPower - SHOOTING.minPower);
      const mouse = input.mousePosition();
      const aimY = Math.max(-1, Math.min(1, (mouse.y - PITCH_CENTER_Y) / 200 + moveDir.y * 0.5));
      shootBall(ball, me, power, aimY, dt);
      match.report.onShot(0, me);
      audio.kick();
      match.charge = 0;
      match.charging = false;
    }
  } else {
    match.charge = 0;
    match.charging = false;
  }

  // Clicking the pitch without the ball just aims the next pass: nothing to do.
  if (ball.owner !== me) input.takeClick();

  const goal = stepBall(ball, dt);
  if (goal === 'goal-home') onGoal(match, 0, audio);
  else if (goal === 'goal-away') onGoal(match, 1, audio);

  if (match.clock <= 0 && match.phase === 'play' && !match.goldenGoal) endMatch(match, audio);
  updateParticles(match, dt);
}

function updateGoalPhase(match, audio, dt) {
  match.goalTimer -= dt;
  if (match.flash > 0) match.flash = Math.max(0, match.flash - dt * 0.5);
  updatePlayers(match.teams, match.ball, null, null, dt);
  updateParticles(match, dt);
  if (match.goalTimer <= 0) {
    // A goal in sudden-death time ends the bowl on the spot.
    if (match.goldenGoal) {
      endMatch(match, audio);
      return;
    }
    match.phase = 'play';
    kickoff(match, match.score[0] > match.score[1] ? 1 : 0);
  }
}

/** One frame of the match, whatever the phase. */
export function updateMatch(match, input, audio, dt) {
  if (match.frozen) {
    updateParticles(match, dt);
    return;
  }
  if (input.wasPressed(KEYS.mute)) match.muted = !match.muted;
  audio.setMuted(match.muted);

  if (match.phase === 'menu') {
    if (input.wasPressed(KEYS.start) || input.takeClick()) {
      if (input.hasGesture()) audio.unlock();
      startPlay(match, audio);
    }
    updateParticles(match, dt);
    return;
  }
  if (match.phase === 'fulltime') {
    if (input.wasPressed(KEYS.restart)) {
      const fresh = createMatch();
      Object.assign(match, fresh);
      match.report = null; // the old report closed over the old match
      startPlay(match, audio);
      return;
    }
    const click = input.takeClick();
    // The PLAY AGAIN row of the centred full-time card (x 420–860, y 460–520).
    if (click && click.y > 460 && click.y < 520 && click.x > 420 && click.x < 860) {
      const fresh = createMatch();
      Object.assign(match, fresh);
      match.report = null; // the old report closed over the old match
      startPlay(match, audio);
      return;
    }
    updateParticles(match, dt);
    return;
  }
  if (match.phase === 'goal') {
    updateGoalPhase(match, audio, dt);
    return;
  }
  updatePlay(match, input, audio, dt);
}

/**
 * Boot the game on a canvas: wire input, audio and the frame loop, and honour
 * a ?shot= demo state for screenshots. Exposes the match on window.GAME so a
 * play-test can read the score, clock and phase.
 */
export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const match = createMatch();
  const input = createInput(canvas);
  const audio = createAudio();
  window.GAME = { match, input, audio };

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShot(match, shot);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    updateMatch(match, input, audio, dt);
    render(ctx, match);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return match;
}
