// shots.js — scripted demo states, one job: pose the match for screenshots.
// A ?shot=<name> URL poses a frozen frame of real game state (real players,
// real ball, real scoreboard) so a screenshot shows the game at its best.
// Nothing here runs during normal play. Every pose shows both goals, both
// keepers, all twelve players and the big central scoreboard, through the one
// shared camera — never a zoom-crop.

import { GOAL_MOUTH_HALF, PITCH, PITCH_CENTER_X, PITCH_CENTER_Y } from './config.js';
import { formatMatchClock } from './hud.js';

/** Place a player: spot, pose, facing, stamina. */
function place(match, teamIndex, slot, x, y, opts = {}) {
  const player = match.teams[teamIndex].players[slot];
  player.x = x;
  player.y = y;
  player.homeX = x;
  player.homeY = y;
  player.vx = 0;
  player.vy = 0;
  player.pose = opts.pose ?? 'idle';
  player.poseT = 0;
  player.facing = opts.facing ?? (teamIndex === 0 ? 1 : -1);
  if (opts.stamina !== undefined) player.stamina = opts.stamina;
  player.exhausted = (opts.stamina ?? player.stamina) < 12;
}

function pose(match, { score, clock, phase, flash = 0, shotName, shotCrowd, ledGoal = false }) {
  match.score = score;
  match.clock = clock;
  match.phase = phase;
  match.flash = flash;
  match.frozen = true;
  match.particles = [];
  match.goldenGoal = false;
  match.overtime = 0;
  match.shotName = shotName;
  match.shotCrowd = shotCrowd;
  match.ledGoal = ledGoal;
  match.runHighlight = null;
  match.elapsed = 0.4;
}

/** Seed the match-data counters so a posed frame shows real match data. */
function seedStats(match, { shots, passes, possession, events }) {
  match.stats = { shots, passes, possession };
  match.events = events.map(([clock, text]) => ({
    clock,
    clockText: formatMatchClock({ clock, phase: 'play' }),
    text,
  }));
}

/** Pose the midfield battle the cover shows: 1–0, a pass in flight, both teams up. */
function poseCover(match) {
  pose(match, { score: [1, 0], clock: 72, phase: 'play', shotName: 'cover', shotCrowd: 'seated' });
  seedStats(match, {
    shots: [3, 1],
    passes: [7, 4],
    possession: [58, 42],
    events: [
      [72, 'SHOT #6 COPPERFIELD'],
      [88, 'GOAL! #4 COPPERFIELD 1–0'],
    ],
  });
  // Copperfield push forward down the right; Marlowe drop back to defend.
  place(match, 0, 0, 100, PITCH_CENTER_Y, { stamina: 95 });
  place(match, 0, 1, 430, 350, { pose: 'jog', stamina: 76 });
  place(match, 0, 2, 410, 650, { stamina: 70 });
  place(match, 0, 3, 700, 380, { pose: 'pass', stamina: 78 }); // the passer, ball just left his foot
  place(match, 0, 4, 560, 620, { pose: 'run', stamina: 84 });
  place(match, 0, 5, 880, 460, { pose: 'run', stamina: 88 }); // the runner, meeting the pass
  place(match, 1, 0, 1180, PITCH_CENTER_Y, { stamina: 92 });
  place(match, 1, 1, 900, 330, { pose: 'press', stamina: 24 }); // exhausted presser, red arc
  place(match, 1, 2, 920, 640, { pose: 'press', stamina: 38 }); // second presser, amber
  place(match, 1, 3, 1010, 420, { pose: 'jog', stamina: 55 });
  place(match, 1, 4, 990, 590, { stamina: 62 });
  place(match, 1, 5, 1060, 500, { pose: 'jog', stamina: 70 });
  match.ball.owner = null;
  match.ball.x = 800;
  match.ball.y = 425;
  match.ball.z = 0;
  match.ball.vx = 420;
  match.ball.vy = 180;
  match.ball.trail = [
    { x: 700, y: 380, z: 0 },
    { x: 725, y: 392, z: 0 },
    { x: 750, y: 403, z: 0 },
    { x: 775, y: 414, z: 0 },
    { x: 800, y: 425, z: 0 },
  ];
  match.controlled = match.teams[0].players[5];
  match.controlled.isControlled = true;
  match.runHighlight = match.teams[0].players[5];
}

/** Pose the press: 1–1, two exhausted defenders hunting the carrier, a green runner upfield. */
function posePress(match) {
  pose(match, { score: [1, 1], clock: 48, phase: 'play', shotName: 'press', shotCrowd: 'leaning' });
  seedStats(match, {
    shots: [4, 3],
    passes: [9, 7],
    possession: [52, 48],
    events: [
      [48, 'SHOT #6 COPPERFIELD'],
      [60, 'GOAL! #3 MARLOWE 1–1'],
    ],
  });
  place(match, 0, 0, 100, PITCH_CENTER_Y, { stamina: 95 });
  place(match, 0, 1, 500, 340, { pose: 'jog', stamina: 76 });
  place(match, 0, 2, 480, 660, { stamina: 70 });
  place(match, 0, 3, 760, 380, { pose: 'run', stamina: 90 }); // the green run, upfield
  place(match, 0, 4, 700, 600, { pose: 'jog', stamina: 72 });
  place(match, 0, 5, 950, 480, { stamina: 66 }); // the carrier, pressed on both sides
  place(match, 1, 0, 1180, PITCH_CENTER_Y, { stamina: 92 });
  place(match, 1, 1, 990, 420, { pose: 'press', stamina: 18 }); // exhausted, red, dust at heels
  place(match, 1, 2, 1010, 550, { pose: 'press', stamina: 24 }); // second presser, red
  place(match, 1, 3, 880, 330, { pose: 'jog', stamina: 45 });
  place(match, 1, 4, 860, 640, { stamina: 58 });
  place(match, 1, 5, 1080, 500, { pose: 'press', stamina: 33 });
  const carrier = match.teams[0].players[5];
  match.ball.owner = carrier;
  match.ball.x = carrier.x + 20;
  match.ball.y = carrier.y;
  match.ball.z = 0;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.trail = [];
  match.controlled = carrier;
  match.controlled.isControlled = true;
  match.runHighlight = match.teams[0].players[3];
}

/** Pose the goal: the 3-in-1 — curved rising shot, detached shadow, ball
 *  bulging the net past a diving keeper, the crowd erupting behind the goal. */
function poseGoal(match) {
  pose(match, { score: [2, 1], clock: 24, phase: 'play', shotName: 'goal', shotCrowd: 'erupting', ledGoal: true });
  seedStats(match, {
    shots: [5, 2],
    passes: [11, 6],
    possession: [60, 40],
    events: [
      [24, 'SHOT #6 COPPERFIELD'],
      [40, 'GOAL! #4 COPPERFIELD 1–0'],
    ],
  });
  place(match, 0, 0, 100, PITCH_CENTER_Y, { stamina: 95 });
  place(match, 0, 1, 500, 340, { pose: 'run', stamina: 76 });
  place(match, 0, 2, 480, 660, { pose: 'jog', stamina: 70 });
  place(match, 0, 3, 760, 360, { pose: 'run', stamina: 82 });
  place(match, 0, 4, 700, 620, { pose: 'run', stamina: 78 });
  place(match, 0, 5, 940, 440, { pose: 'shoot', stamina: 70 }); // the shooter, swing complete
  place(match, 1, 0, 1170, 470, { pose: 'dive', facing: -1, stamina: 88 }); // keeper at full stretch
  place(match, 1, 1, 1010, 400, { pose: 'disappointed', stamina: 30 });
  place(match, 1, 2, 1000, 620, { pose: 'press', stamina: 22 });
  place(match, 1, 3, 900, 340, { pose: 'jog', stamina: 55 });
  place(match, 1, 4, 880, 640, { stamina: 62 });
  place(match, 1, 5, 1060, 540, { pose: 'disappointed', stamina: 41 });
  match.ball.owner = null;
  match.ball.x = PITCH.right + 18; // just past the line, bulging the net
  match.ball.y = PITCH_CENTER_Y - GOAL_MOUTH_HALF + 15;
  match.ball.z = 60;
  match.ball.vx = 520;
  match.ball.vy = -160;
  match.ball.vz = 120;
  match.ball.trail = [
    { x: 940, y: 440, z: 40 },
    { x: 1010, y: 432, z: 90 },
    { x: 1080, y: 425, z: 130 },
    { x: 1150, y: 438, z: 110 },
    { x: 1228, y: 452, z: 60 },
  ];
  match.controlled = match.teams[0].players[5];
  match.controlled.isControlled = true;
}

/** Pose full time: 3–2 at 90:00, the card on the left, a knee-slide on the right. */
function poseFullTime(match) {
  pose(match, { score: [3, 2], clock: 0, phase: 'fulltime', shotName: 'fulltime', shotCrowd: 'erupting', ledGoal: true });
  seedStats(match, {
    shots: [8, 5],
    passes: [14, 9],
    possession: [58, 42],
    events: [
      [0, 'FULL TIME 3–2'],
      [12, 'GOAL! #6 COPPERFIELD 3–2'],
    ],
  });
  match.result = 'Copperfield take the Verdant Bowl.';
  match.winner = 0;
  place(match, 0, 0, 140, 640, { pose: 'celebrate', stamina: 90 });
  place(match, 0, 1, 320, 290, { pose: 'celebrate', stamina: 84 });
  place(match, 0, 2, 420, 660, { pose: 'jog', stamina: 72 });
  place(match, 0, 3, 980, 420, { pose: 'celebrate', stamina: 80 });
  place(match, 0, 4, 660, 640, { pose: 'run', stamina: 76 });
  place(match, 0, 5, 900, 560, { pose: 'celebrate', stamina: 88 }); // knee-slide, arms up
  place(match, 1, 0, 1180, PITCH_CENTER_Y, { pose: 'disappointed', stamina: 60 });
  place(match, 1, 1, 1060, 330, { pose: 'disappointed', stamina: 34 });
  place(match, 1, 2, 980, 650, { stamina: 55 });
  place(match, 1, 3, 800, 320, { pose: 'jog', stamina: 58 });
  place(match, 1, 4, 820, 640, { pose: 'disappointed', stamina: 44 });
  place(match, 1, 5, 1060, 480, { pose: 'disappointed', stamina: 38 });
  match.ball.owner = null;
  match.ball.x = PITCH.right + 12; // the winner, resting in the net
  match.ball.y = PITCH_CENTER_Y - 10;
  match.ball.z = 0;
  match.ball.vx = 0;
  match.ball.vy = 0;
  match.ball.trail = [];
  match.controlled = match.teams[0].players[5];
  match.controlled.isControlled = true;
}

const SHOTS = {
  cover: poseCover,
  press: posePress,
  goal: poseGoal,
  fulltime: poseFullTime,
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
