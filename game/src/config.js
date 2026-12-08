// config.js — every tunable number for Harbor Lights FC vs Ember Rovers.
// One job: constants. Nothing here imports anything, nothing here runs.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

// The pitch lives below the scoreboard bar (two rows: score, then the
// mission line) and above the bottom HUD strip.
export const PITCH = {
  left: 70,
  right: 1210,
  top: 152,
  bottom: 730,
};
export const PITCH_CENTER_X = (PITCH.left + PITCH.right) / 2;
export const PITCH_CENTER_Y = (PITCH.top + PITCH.bottom) / 2;
export const GOAL_MOUTH_HALF = 70; // goal mouth half-height, in pitch pixels
export const GOAL_DEPTH = 26; // how far the net sticks out past the line

export const MATCH_LENGTH_SECONDS = 120; // a 2:00 match
export const GOAL_CELEBRATION_SECONDS = 2.6;

export const TEAM_DEFS = [
  {
    name: 'Harbor Lights',
    short: 'HARBOR',
    shirt: '#2fd6c2',
    shirtTrim: '#eafaf6',
    shorts: '#0e2f2b',
    socks: '#2fd6c2',
    attacksRight: true,
    homeKit: 'teal',
  },
  {
    name: 'Ember Rovers',
    short: 'EMBER',
    shirt: '#ff7a2f',
    shirtTrim: '#ffe9d6',
    shorts: '#2b1408',
    socks: '#ff7a2f',
    attacksRight: false,
    homeKit: 'ember',
  },
];

// 5-a-side: one keeper and four outfielders. Home spots are fractions of the
// pitch, mirrored per team; x is measured from the team's own goal.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.26, y: 0.28 },
  { role: 'DF', x: 0.26, y: 0.72 },
  { role: 'MF', x: 0.46, y: 0.38 },
  { role: 'FW', x: 0.62, y: 0.62 },
];

export const PLAYER_RADIUS = 17; // big enough to read at contact-sheet scale
export const BALL_RADIUS = 11; // the ball must read at speed, even shrunk

export const SPEEDS = {
  walk: 175, // px per second, base outfield speed
  sprint: 268, // sprint speed while stamina lasts
  keeper: 200,
  acceleration: 1400, // how fast a player reaches top speed
  drag: 6.5, // velocity damping when no input
};

export const STAMINA = {
  max: 100,
  sprintDrainPerSecond: 34,
  recoverPerSecond: 17,
  exhaustedBelow: 12, // under this, sprint does nothing until recovered
};

export const BALL_PHYSICS = {
  friction: 0.62, // per-second velocity retention while rolling
  wallBounce: 0.55, // touchline / end-line bounce kept energy
  gravity: 1500, // px/s^2 pulling a risen ball back to the turf
  maxShotSpeed: 980,
  passSpeed: 560,
  dribbleOffset: 20, // ball sits this far ahead of its carrier
  stealDistance: 26, // an opponent this close can win the ball
  stealCooldownSeconds: 0.9,
};

export const SHOOTING = {
  chargeSeconds: 0.9, // hold to charge, release to shoot
  minPower: 0.35,
  maxPower: 1.0,
  risePerPower: 620, // vertical launch speed at full power
  curvePerPower: 150, // lateral curve on a full-power shot
};

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  pass: ['Space', 'KeyX'],
  shoot: ['KeyC', 'KeyZ'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
  mute: ['KeyM'],
};

export const COLORS = {
  pitchA: '#0e4a3f', // deep teal mowing stripe A
  pitchB: '#0b3d35', // deep teal mowing stripe B
  line: '#e8f5ef',
  floodlight: '#ffb347', // amber floodlight glow
  crowdDotA: '#ffd9a0',
  crowdDotB: '#9fd8cf',
  crowdDotC: '#ff9d7a',
  hudBar: 'rgba(6, 26, 23, 0.82)',
  hudText: '#f2f7f4',
  hudClock: '#ffc46b',
  goalFlash: '#ffd23e',
  fulltimeVeil: 'rgba(4, 18, 15, 0.78)',
};
