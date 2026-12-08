// shots.js — scripted demo states, one job: pose the match for screenshots.
// A ?shot=<name> URL poses a frozen frame of real game state (real players,
// real ball, real scoreboard) so a screenshot shows the game at its best.
// Nothing here runs during normal play.

import { GOAL_MOUTH_HALF, PITCH, PITCH_CENTER_X, PITCH_CENTER_Y } from './config.js';

function place(match, teamIndex, slot, x, y) {
  const player = match.teams[teamIndex].players[slot];
  player.x = x;
  player.y = y;
  player.homeX = x;
  player.homeY = y;
  player.vx = 0;
  player.vy = 0;
}

function pose(match, { score, clock, phase, flash = 0 }) {
  match.score = score;
  match.clock = clock;
  match.phase = phase;
  match.flash = flash;
  match.frozen = true;
  match.particles = [];
  match.goldenGoal = false;
  match.overtime = 0;
}

/** Seed the match-data counters so a posed frame shows real match data. */
function seedStats(match, { shots, passes, possession, events }) {
  match.stats = { shots, passes, possession };
  match.events = events.map(([clock, text]) => ({ clock, text }));
}

/** Pose the midfield battle the cover shows: 1–0, a pass in flight, both teams up. */
function poseCover(match) {
  pose(match, { score: [1, 0], clock: 72, phase: 'play' });
  seedStats(match, {
    shots: [3, 1],
    passes: [7, 4],
    possession: [52, 38],
    events: [
      [72, 'SHOT #5 HARBOR'],
      [88, 'GOAL! #4 HARBOR 1–0'],
    ],
  });
  // Harbor (team 0) push forward down the right; Ember drop back to defend.
  place(match, 0, 0, PITCH.left + 30, PITCH_CENTER_Y);
  place(match, 0, 1, 560, 250);
  place(match, 0, 2, 520, 590);
  place(match, 0, 3, 700, 330); // the passer, ball just left his foot
  place(match, 0, 4, 860, 470); // the forward, running onto the pass
  place(match, 1, 0, PITCH.right - 30, PITCH_CENTER_Y);
  place(match, 1, 1, 900, 260);
  place(match, 1, 2, 880, 600);
  place(match, 1, 3, 1000, 420);
  place(match, 1, 4, 1060, 520);
  match.ball.owner = null;
  match.ball.x = 800;
  match.ball.y = 418;
  match.ball.z = 0;
  match.ball.vx = 420;
  match.ball.vy = 180;
  match.ball.trail = [
    { x: 700, y: 330, z: 0 },
    { x: 725, y: 352, z: 0 },
    { x: 750, y: 374, z: 0 },
    { x: 775, y: 396, z: 0 },
    { x: 800, y: 418, z: 0 },
  ];
  match.controlled = match.teams[0].players[4];
  match.controlled.isControlled = true;
  match.controlled.stamina = 82;
}

/** Pose the moment after a goal: GOAL flash, confetti, the crowd on its feet. */
function poseCelebration(match) {
  pose(match, { score: [2, 1], clock: 34, phase: 'goal', flash: 1 });
  seedStats(match, {
    shots: [4, 2],
    passes: [9, 6],
    possession: [60, 42],
    events: [
      [34, 'GOAL! #5 HARBOR 2–1'],
      [41, 'SHOT #5 HARBOR'],
    ],
  });
  place(match, 0, 0, PITCH.left + 30, PITCH_CENTER_Y);
  place(match, 0, 1, 900, 300);
  place(match, 0, 2, 860, 600);
  place(match, 0, 3, 1030, 330);
  place(match, 0, 4, 1090, 470); // scorer, arms up by the goal
  place(match, 1, 0, PITCH.right - 40, PITCH_CENTER_Y + 40);
  place(match, 1, 1, 980, 250);
  place(match, 1, 2, 950, 590);
  place(match, 1, 3, 1080, 560);
  place(match, 1, 4, 1010, 480);
  match.ball.x = PITCH.right + 12;
  match.ball.y = PITCH_CENTER_Y - 10;
  match.ball.z = 0;
  match.ball.owner = null;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.goalScorer = match.teams[0].players[4];
  // Confetti already in the air above the goal.
  for (let i = 0; i < 70; i++) {
    const angle = (i / 70) * Math.PI * 2;
    match.particles.push({
      x: PITCH.right - 60 - Math.cos(angle) * (40 + (i % 5) * 26),
      y: PITCH_CENTER_Y - Math.sin(angle) * (30 + (i % 4) * 30),
      vx: 0,
      vy: 0,
      life: 3,
      age: 0.2 + (i % 7) * 0.08,
      size: 3 + (i % 3),
      color: ['#ffd23e', '#ff7a2f', '#2fd6c2', '#ffffff'][i % 4],
    });
  }
  match.controlled = match.teams[0].players[4];
  match.controlled.isControlled = true;
}

/** Pose a shot on goal: the ball rising toward the top corner, keeper diving. */
function poseShotOnGoal(match) {
  pose(match, { score: [1, 1], clock: 55, phase: 'play' });
  seedStats(match, {
    shots: [3, 2],
    passes: [6, 5],
    possession: [48, 44],
    events: [
      [55, 'SHOT #5 HARBOR'],
      [71, 'SHOT #3 EMBER'],
    ],
  });
  place(match, 0, 0, PITCH.left + 30, PITCH_CENTER_Y);
  place(match, 0, 1, 700, 280);
  place(match, 0, 2, 640, 620);
  place(match, 0, 3, 900, 330);
  place(match, 0, 4, 940, 430); // shooter, just released
  place(match, 1, 0, PITCH.right - 46, PITCH_CENTER_Y - 34); // keeper diving up
  place(match, 1, 1, 1000, 260);
  place(match, 1, 2, 990, 600);
  place(match, 1, 3, 1080, 420);
  place(match, 1, 4, 1060, 540);
  match.ball.owner = null;
  match.ball.x = 1060;
  match.ball.y = PITCH_CENTER_Y - GOAL_MOUTH_HALF + 34;
  match.ball.z = 150;
  match.ball.vx = 520;
  match.ball.vy = -160;
  match.ball.vz = 120;
  match.ball.trail = [
    { x: 940, y: 430, z: 40 },
    { x: 980, y: 410, z: 90 },
    { x: 1020, y: 392, z: 130 },
  ];
  match.controlled = match.teams[0].players[4];
  match.controlled.isControlled = true;
  match.controlled.stamina = 64;
}

/** Pose kickoff: both teams in formation, the ball on the spot, 2:00 to play. */
function poseKickoff(match) {
  pose(match, { score: [0, 0], clock: 120, phase: 'play' });
  seedStats(match, { shots: [0, 0], passes: [0, 0], possession: [0, 0], events: [] });
  match.teams.forEach((team) => {
    team.players.forEach((player) => {
      player.x = player.homeX;
      player.y = player.homeY;
      player.vx = 0;
      player.vy = 0;
    });
  });
  // The kickoff taker stands on the centre spot, the ball at their feet.
  const forward = match.teams[0].players[4];
  forward.x = PITCH_CENTER_X - 20;
  forward.y = PITCH_CENTER_Y;
  match.ball.owner = forward;
  match.ball.x = PITCH_CENTER_X;
  match.ball.y = PITCH_CENTER_Y;
  match.controlled = match.teams[0].players[3];
  match.controlled.isControlled = true;
}

const SHOTS = {
  cover: poseCover,
  celebration: poseCelebration,
  shot: poseShotOnGoal,
  kickoff: poseKickoff,
};

/**
 * Apply a named demo state to a match. Unknown names leave the match alone
 * (the menu shows instead), so a bad query never breaks the game.
 */
export function applyShot(match, name) {
  const poseFn = SHOTS[name];
  if (!poseFn) return;
  poseFn(match);
}
