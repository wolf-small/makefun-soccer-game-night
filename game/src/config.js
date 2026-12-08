// config.js — every tunable number for the Verdant Bowl derby.
// Copperfield United vs Marlowe Athletic, 6-a-side, a bright daytime final
// under a painted sky. One job: constants. Nothing here imports anything.

// The pitch sits below the painted stands band and the LED boards, and above
// the bottom HUD strip. Grass fills most of the frame; sky is a thin band.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const STADIUM_BAND_HEIGHT = 240; // painted sky + roof + stands image
export const LED_STRIP_HEIGHT = 18; // boards along the far touchline

export const PITCH = {
  left: 70,
  right: 1210,
  top: STADIUM_BAND_HEIGHT + LED_STRIP_HEIGHT,
  bottom: 756,
};
export const PITCH_CENTER_X = (PITCH.left + PITCH.right) / 2;
export const PITCH_CENTER_Y = (PITCH.top + PITCH.bottom) / 2;
export const GOAL_MOUTH_HALF = 70; // goal mouth half-height, in pitch pixels
export const GOAL_DEPTH = 34; // how far the net sticks out past the line

export const MATCH_LENGTH_SECONDS = 120; // a 2:00 match, shown as 90:00
export const GOAL_CELEBRATION_SECONDS = 2.6;

export const TEAM_DEFS = [
  {
    name: 'Copperfield',
    short: 'COPPERFIELD',
    shirt: '#e07b28',
    shirtTrim: '#ffe9d6',
    shorts: '#1d2f4a',
    socks: '#e07b28',
    attacksRight: true,
    homeKit: 'copper',
    keeperShirt: '#f2e14c',
  },
  {
    name: 'Marlowe',
    short: 'MARLOWE',
    shirt: '#149a6c',
    shirtTrim: '#eafaf6',
    shorts: '#f4fbf7',
    socks: '#149a6c',
    attacksRight: false,
    homeKit: 'marlowe',
    keeperShirt: '#7b5cff',
  },
];

// 6-a-side: one keeper and five outfielders. Home spots are fractions of the
// pitch, mirrored per team; x is measured from the team's own goal.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5 },
  { role: 'DF', x: 0.24, y: 0.26 },
  { role: 'DF', x: 0.24, y: 0.74 },
  { role: 'MF', x: 0.44, y: 0.35 },
  { role: 'MF', x: 0.44, y: 0.65 },
  { role: 'FW', x: 0.6, y: 0.5 },
];

export const PLAYER_RADIUS = 17; // physics radius, kept for tackles and pickups
export const FIGURE_HEIGHT = 104; // drawn 2.5D figure, boots to hair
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
  pitchA: '#2f9e57', // vivid mown green, stripe A
  pitchB: '#2a8f4e', // vivid mown green, stripe B
  pitchWear: 'rgba(214, 178, 94, 0.20)', // worn grass before each goal
  line: '#ffffff',
  floodlight: '#ffb347', // amber floodlight glow
  crowdDotA: '#ffd9a0',
  crowdDotB: '#9fd8cf',
  crowdDotC: '#ff9d7a',
  hudBar: 'rgba(8, 42, 32, 0.88)',
  hudText: '#f4fbf7',
  hudClock: '#ffc46b',
  goalFlash: '#ffd23e',
  fulltimeVeil: 'rgba(4, 26, 20, 0.82)',
  board: '#0d3b2e', // scoreboard panel
  boardTrim: '#ffb347',
};

// The painted stadium backdrop: sky, roof, floodlights, empty stepped stands.
// Crowd rows are drawn over it in code, so the stands stay aligned.
export const STADIUM_IMAGE = 'assets/stadium-backdrop.webp';
export const CROWD_ROWS = [118, 148, 178, 205]; // crowd rows over the stands

// The big central scoreboard hangs over the stands, readable at a glance.
export const SCOREBOARD = { x: 300, y: 12, w: 680, h: 100 };
