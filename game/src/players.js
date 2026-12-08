// players.js — movement and AI, one job: decide where every player runs.
// The controlled player answers the keyboard; teammates find space, opponents
// press the carrier and mark, keepers guard their line. Passing, shooting and
// tackling live here too, because they are things a player does with the ball.
// Every player also carries a pose and a facing, so the drawing layer can show
// a shooting swing, a sprint lean, a pressing crouch, a slide, a dive, a knee
// slide or head-in-hands — one distinct pose per role and moment.

import {
  BALL_PHYSICS,
  BALL_RADIUS,
  FORMATION,
  GOAL_MOUTH_HALF,
  KEYS,
  PITCH,
  PITCH_CENTER_X,
  PITCH_CENTER_Y,
  PLAYER_RADIUS,
  SHOOTING,
  SPEEDS,
  STAMINA,
  TEAM_DEFS,
} from './config.js';
import { distance, kickBall } from './physics.js';

/** Both teams, six players each, standing on their kickoff spots. */
export function createTeams() {
  const teams = TEAM_DEFS.map((def, teamIndex) => ({
    ...def,
    teamIndex,
    players: FORMATION.map((slot, i) => makePlayer(teamIndex, i, slot)),
  }));
  teams.forEach((team) => placeKickoff(team));
  return teams;
}

/** Stand a team on its kickoff formation, keepers on their lines. */
export function placeKickoff(team) {
  team.players.forEach((player, i) => {
    const spot = homeSpot(team.teamIndex, FORMATION[i]);
    player.x = spot.x;
    player.y = spot.y;
    player.homeX = spot.x;
    player.homeY = spot.y;
    player.vx = 0;
    player.vy = 0;
  });
}

/** The outfield player of a team nearest the ball. */
export function nearestOutfielder(team, ball) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of team.players) {
    if (player.role === 'GK') continue;
    const d = distance(player.x, player.y, ball.x, ball.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  return best;
}

/** Drive the controlled player with the keyboard; returns its move direction. */
export function driveControlled(player, input, dt) {
  const moveX = input.axis(KEYS.left, KEYS.right);
  const moveY = input.axis(KEYS.up, KEYS.down);
  const wantSprint = input.isHeld(KEYS.sprint) && !player.exhausted && player.stamina > 0;
  const topSpeed = wantSprint ? SPEEDS.sprint : SPEEDS.walk;
  recoverStamina(player, wantSprint, dt);

  const len = Math.hypot(moveX, moveY) || 1;
  player.vx += (moveX / len) * SPEEDS.acceleration * dt * (moveX || moveY ? 1 : 0);
  player.vy += (moveY / len) * SPEEDS.acceleration * dt * (moveX || moveY ? 1 : 0);
  if (!moveX && !moveY) {
    player.vx *= Math.pow(0.001, dt);
    player.vy *= Math.pow(0.001, dt);
  }
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > topSpeed) {
    player.vx = (player.vx / speed) * topSpeed;
    player.vy = (player.vy / speed) * topSpeed;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  clampToPitch(player);
  setFacing(player, moveX);
  player.pose = speed > 200 ? 'run' : moveX || moveY ? 'jog' : 'idle';
  return { x: moveX, y: moveY };
}

/**
 * Move every player one frame. `controlled` is the user's player (null in
 * menus); `carrier` is whoever holds the ball, if anyone. `report` is
 * passed through to AI shots and passes so the match can count them.
 */
export function updatePlayers(teams, ball, controlled, carrier, dt, report) {
  for (const team of teams) {
    for (const player of team.players) {
      if (player === controlled) continue;
      const press = ball.owner === null || ball.owner.team !== player.team;
      updateAiPlayer(player, ball, teams, carrier, press, dt, report);
    }
  }
}

/** Glue a dribbled ball to its carrier's feet, just ahead of them. */
export function carryBall(ball, carrier, moveDir) {
  const lead = BALL_PHYSICS.dribbleOffset;
  const dx = moveDir.x || (carrier.vx === 0 ? 0 : carrier.vx / Math.hypot(carrier.vx, carrier.vy));
  const dy = moveDir.y || (carrier.vy === 0 ? 0 : carrier.vy / Math.hypot(carrier.vx, carrier.vy));
  const len = Math.hypot(dx, dy) || 1;
  ball.x = carrier.x + (dx / len) * lead;
  ball.y = carrier.y + (dy / len) * lead;
  ball.z = 0;
  ball.vx = carrier.vx;
  ball.vy = carrier.vy;
  ball.trail.length = 0;
}

/**
 * Pass to the teammate best aligned with `aim` (a direction, or a pitch
 * point when the mouse aimed it). Returns the receiver, or null.
 */
export function passBall(ball, passer, teams, aim) {
  const mates = teams[passer.team].players.filter((p) => p !== passer && p.role !== 'GK');
  if (mates.length === 0) return null;
  let receiver = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy) || 1;
    let alignment;
    if (aim && aim.point) {
      alignment = -distance(mate.x, mate.y, aim.point.x, aim.point.y) / 400;
    } else {
      const ax = aim?.x ?? 0;
      const ay = aim?.y ?? 0;
      const aLen = Math.hypot(ax, ay) || 1;
      alignment = (dx * ax + dy * ay) / (dist * aLen);
    }
    const score = alignment * 2 - dist / 900;
    if (score > bestScore) {
      bestScore = score;
      receiver = mate;
    }
  }
  if (!receiver) return null;
  // Lead the receiver so the pass arrives at their feet, easing in.
  const leadX = receiver.x + receiver.vx * 0.35;
  const leadY = receiver.y + receiver.vy * 0.35;
  const dist = distance(passer.x, passer.y, leadX, leadY);
  const speed = Math.min(BALL_PHYSICS.passSpeed, 380 + dist * 0.9);
  kickBall(ball, passer.x, passer.y, leadX, leadY, speed);
  ball.lastTouch = passer;
  passer.pose = 'pass';
  passer.poseT = 0.35;
  return receiver;
}

/**
 * Shoot at the opposing goal. `power` 0..1 from the charge; aim shifts the
 * target up or down the mouth. The shot rises and curls a little.
 */
export function shootBall(ball, shooter, power, aimY, dt) {
  const goalX = TEAM_DEFS[shooter.team].attacksRight ? PITCH.right : PITCH.left;
  const targetY = PITCH_CENTER_Y + aimY * (GOAL_MOUTH_HALF - 18);
  const speed = 420 + power * (BALL_PHYSICS.maxShotSpeed - 420);
  const lift = power * SHOOTING.risePerPower;
  const curve = (aimY >= 0 ? 1 : -1) * power * SHOOTING.curvePerPower;
  kickBall(ball, shooter.x, shooter.y, goalX, targetY, speed, lift, curve);
  ball.lastTouch = shooter;
  shooter.pose = 'shoot';
  shooter.poseT = 0.45;
  return { speed, lift };
}

/** Try to win the ball: a nearby opponent pokes it loose. Returns true on a steal. */
export function trySteal(ball, defender, carrier, now) {
  if (!carrier || carrier.team === defender.team) return false;
  if (now - defender.stealAt < BALL_PHYSICS.stealCooldownSeconds) return false;
  if (distance(defender.x, defender.y, ball.x, ball.y) > BALL_PHYSICS.stealDistance) return false;
  defender.stealAt = now;
  defender.pose = 'slide';
  defender.poseT = 0.55;
  ball.owner = null;
  ball.vx = (ball.x - defender.x) * 6;
  ball.vy = (ball.y - defender.y) * 6;
  ball.vz = 60;
  return true;
}

function makePlayer(teamIndex, slot, def) {
  return {
    team: teamIndex,
    slot,
    role: def.role,
    name: `${TEAM_DEFS[teamIndex].short} ${def.role}${slot}`,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    stamina: STAMINA.max,
    exhausted: false,
    homeX: 0,
    homeY: 0,
    stealAt: -10, // last steal time, for the cooldown
    shotCooldown: 0, // seconds until this player may shoot again
    passCooldown: 0, // seconds until this player may pass again
    isControlled: false,
    pose: 'idle', // idle | jog | run | press | shoot | pass | slide | dive | celebrate | disappointed
    poseT: 0, // seconds left on a timed pose (shoot / pass / slide / dive)
    facing: TEAM_DEFS[teamIndex].attacksRight ? 1 : -1,
    hair: ['#2b1d12', '#4a2f18', '#141414', '#8a6b3a', '#5b3a1e'][slot % 5],
  };
}

function homeSpot(teamIndex, slot) {
  const pitchWidth = PITCH.right - PITCH.left;
  const pitchHeight = PITCH.bottom - PITCH.top;
  const attacksRight = TEAM_DEFS[teamIndex].attacksRight;
  const fx = attacksRight ? slot.x : 1 - slot.x;
  return {
    x: PITCH.left + fx * pitchWidth,
    y: PITCH.top + slot.y * pitchHeight,
  };
}

function clampToPitch(player) {
  player.x = Math.max(PITCH.left + 8, Math.min(PITCH.right - 8, player.x));
  player.y = Math.max(PITCH.top + 8, Math.min(PITCH.bottom - 8, player.y));
}

function steer(player, targetX, targetY, topSpeed, dt) {
  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const len = Math.hypot(dx, dy);
  if (len < 4) {
    player.vx *= Math.pow(0.2, dt);
    player.vy *= Math.pow(0.2, dt);
  } else {
    player.vx += (dx / len) * SPEEDS.acceleration * dt;
    player.vy += (dy / len) * SPEEDS.acceleration * dt;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > topSpeed) {
      player.vx = (player.vx / speed) * topSpeed;
      player.vy = (player.vy / speed) * topSpeed;
    }
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  clampToPitch(player);
  setFacing(player, player.vx);
}

/** Face the run direction, or the ball when standing still. */
function setFacing(player, moveX) {
  if (moveX > 12) player.facing = 1;
  else if (moveX < -12) player.facing = -1;
}

function recoverStamina(player, sprinting, dt) {
  if (sprinting) {
    player.stamina = Math.max(0, player.stamina - STAMINA.sprintDrainPerSecond * dt);
    if (player.stamina <= 0) player.exhausted = true;
  } else {
    player.stamina = Math.min(STAMINA.max, player.stamina + STAMINA.recoverPerSecond * dt);
    if (player.exhausted && player.stamina > STAMINA.exhaustedBelow * 3) player.exhausted = false;
  }
}

/** Tick a timed pose down; when it ends the player falls back to run/idle. */
function tickPose(player, dt) {
  if (player.poseT > 0) {
    player.poseT = Math.max(0, player.poseT - dt);
    if (player.poseT === 0 && (player.pose === 'shoot' || player.pose === 'pass' || player.pose === 'slide' || player.pose === 'dive')) {
      player.pose = 'idle';
    }
  }
}

/** Where a support player should stand: spread out, ahead of the ball. */
function supportSpot(player, ball, teamAttacksRight) {
  const ahead = teamAttacksRight ? 1 : -1;
  const lane = (player.slot - 2.5) * 0.2; // stagger across the pitch
  const x = Math.max(
    PITCH.left + 40,
    Math.min(PITCH.right - 40, ball.x + ahead * (90 + player.slot * 40)),
  );
  const y = Math.max(
    PITCH.top + 50,
    Math.min(PITCH.bottom - 50, PITCH_CENTER_Y + lane * (PITCH.bottom - PITCH.top) + (ball.y - PITCH_CENTER_Y) * 0.25),
  );
  return { x, y };
}

/** A keeper shadows the ball along its own goal line and rushes a loose ball. */
function updateKeeper(player, ball, ownGoalX, dt) {
  tickPose(player, dt);
  const guardX = ownGoalX + (ownGoalX < PITCH_CENTER_X ? 26 : -26);
  const ballComing = ball.owner === null && Math.abs(ball.vx) > 240;
  if (ballComing && ((ownGoalX < PITCH_CENTER_X && ball.vx < 0) || (ownGoalX > PITCH_CENTER_X && ball.vx > 0))) {
    // A shot is coming: dive across the mouth to meet it.
    if (player.pose !== 'dive') {
      player.pose = 'dive';
      player.poseT = 0.6;
    }
    steer(player, ball.x, ball.y, SPEEDS.keeper * 1.25, dt);
    return;
  }
  const trackY = PITCH_CENTER_Y + (ball.y - PITCH_CENTER_Y) * 0.55;
  steer(player, guardX, trackY, SPEEDS.keeper, dt);
  if (player.pose !== 'dive') player.pose = 'idle';
}

/**
 * One AI player for a frame. `press` means this team is chasing the ball;
 * `carrier` is the player holding it, if any. `report` (optional) takes
 * { onShot, onPass } so the match can count real shots and passes.
 */
function updateAiPlayer(player, ball, teams, carrier, press, dt, report) {
  const ownGoalX = TEAM_DEFS[player.team].attacksRight ? PITCH.left : PITCH.right;
  if (player.role === 'GK') {
    updateKeeper(player, ball, ownGoalX, dt);
    return;
  }
  tickPose(player, dt);
  recoverStamina(player, false, dt);
  player.shotCooldown = Math.max(0, player.shotCooldown - dt);
  player.passCooldown = Math.max(0, player.passCooldown - dt);

  const myTeam = teams[player.team];
  const otherTeam = teams[1 - player.team];
  const iHaveIt = carrier === player;

  if (iHaveIt) {
    // Carry it forward: dribble toward the opposing goal, veering from pressure.
    const goalX = TEAM_DEFS[player.team].attacksRight ? PITCH.right : PITCH.left;
    const nearestFoe = nearestOutfielder(otherTeam, { x: player.x, y: player.y });
    const foeDistance = nearestFoe ? distance(nearestFoe.x, nearestFoe.y, player.x, player.y) : Infinity;
    // Pressed hard in our own half: lay it off to the teammate upfield.
    if (foeDistance < 80 && player.passCooldown <= 0) {
      player.passCooldown = 5;
      const receiver = passBall(ball, player, teams, { x: TEAM_DEFS[player.team].attacksRight ? 1 : -1, y: 0 });
      if (receiver) {
        report?.onPass?.(player.team, player, receiver);
        return;
      }
    }
    // In shooting range: take the shot — the keeper has to earn his clean sheet.
    const distToGoal = Math.hypot(goalX - player.x, PITCH_CENTER_Y - player.y);
    if (distToGoal < 300 && player.shotCooldown <= 0) {
      player.shotCooldown = 4;
      shootBall(ball, player, 0.55 + Math.random() * 0.35, (Math.random() * 2 - 1) * 0.7, dt);
      report?.onShot?.(player.team, player);
      return;
    }
    let targetY = PITCH_CENTER_Y + (player.y - PITCH_CENTER_Y) * 0.4;
    if (nearestFoe && foeDistance < 90) {
      targetY = player.y + (player.y < PITCH_CENTER_Y ? -120 : 120);
    }
    steer(player, goalX, targetY, SPEEDS.walk * 0.92, dt);
    if (player.poseT === 0) player.pose = 'run';
    return;
  }

  if (press) {
    const foeCarrier = carrier && carrier.team !== player.team ? carrier : null;
    if (foeCarrier) {
      // The closest two press the carrier; the rest mark their nearest foe.
      const pressers = [...myTeam.players]
        .filter((p) => p.role !== 'GK')
        .sort((a, b) => distance(a.x, a.y, foeCarrier.x, foeCarrier.y) - distance(b.x, b.y, foeCarrier.x, foeCarrier.y));
      if (pressers[0] === player || pressers[1] === player) {
        steer(player, foeCarrier.x, foeCarrier.y, SPEEDS.walk * 1.05, dt);
        if (player.poseT === 0) player.pose = 'press';
        return;
      }
    } else {
      // Loose ball: the nearest player chases it.
      const chaser = nearestOutfielder(myTeam, ball);
      if (chaser === player) {
        steer(player, ball.x, ball.y, SPEEDS.walk * 1.08, dt);
        if (player.poseT === 0) player.pose = 'run';
        return;
      }
    }
  }

  // Otherwise hold shape: mark the nearest opponent, drifting home.
  const mark = nearestOutfielder(otherTeam, { x: player.x, y: player.y });
  if (mark && distance(mark.x, mark.y, player.x, player.y) < 130 && ball.owner?.team !== player.team) {
    steer(player, mark.x, mark.y + (player.slot % 2 === 0 ? -24 : 24), SPEEDS.walk * 0.85, dt);
    if (player.poseT === 0) player.pose = 'jog';
    return;
  }
  const spot = supportSpot(player, ball, TEAM_DEFS[player.team].attacksRight);
  const homePull = { x: (spot.x + player.homeX) / 2, y: (spot.y + player.homeY) / 2 };
  steer(player, homePull.x, homePull.y, SPEEDS.walk * 0.8, dt);
  if (player.poseT === 0) player.pose = 'idle';
}
