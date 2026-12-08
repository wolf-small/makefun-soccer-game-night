// pitch.js — the grass, one job: a pitch worth playing on.
// Vivid mown stripes, worn grass before each goal, the stands' shadow along
// the far touchline, and every marking: boundary, halfway line, centre circle
// and spot, penalty boxes, goal areas, spots and corner arcs, both ends.

import { COLORS, PITCH, PITCH_CENTER_X, PITCH_CENTER_Y } from './config.js';

/** Draw the whole pitch: grass, wear, markings. */
export function drawPitch(ctx) {
  drawGrass(ctx);
  drawWear(ctx);
  drawMarkings(ctx);
  drawStandShadow(ctx);
}

function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// Seeded grass speckle: the same blades every frame, no shimmer.
const SPECKLE = (() => {
  const rand = seededRandom(20261208);
  return Array.from({ length: 420 }, () => ({
    x: PITCH.left + rand() * (PITCH.right - PITCH.left),
    y: PITCH.top + rand() * (PITCH.bottom - PITCH.top),
    light: rand() < 0.5,
  }));
})();

function drawGrass(ctx) {
  ctx.fillStyle = COLORS.pitchA;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Mowing stripes, vivid green on vivid green.
  const stripeWidth = (PITCH.right - PITCH.left) / 10;
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = COLORS.pitchB;
    ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.bottom - PITCH.top);
  }
  // Grass speckle: thousands of tiny light and dark blades.
  for (const blade of SPECKLE) {
    ctx.fillStyle = blade.light ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.06)';
    ctx.fillRect(blade.x, blade.y, 3, 1.5);
  }
}

/** Worn, paler grass where the keepers and strikers work hardest. */
function drawWear(ctx) {
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? 1 : -1;
    const wear = ctx.createRadialGradient(
      x0 + dir * 60, PITCH_CENTER_Y, 10,
      x0 + dir * 60, PITCH_CENTER_Y, 190,
    );
    wear.addColorStop(0, COLORS.pitchWear);
    wear.addColorStop(1, 'rgba(214, 178, 94, 0)');
    ctx.fillStyle = wear;
    ctx.fillRect(Math.min(x0, x0 + dir * 190), PITCH_CENTER_Y - 190, 190, 380);
  }
}

function drawMarkings(ctx) {
  ctx.strokeStyle = COLORS.line;
  ctx.fillStyle = COLORS.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo(PITCH_CENTER_X, PITCH.top);
  ctx.lineTo(PITCH_CENTER_X, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CENTER_X, PITCH_CENTER_Y, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CENTER_X, PITCH_CENTER_Y, 5, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, goal areas, spots and corner arcs, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(x0, PITCH_CENTER_Y - 150, dir * 150, 300);
    ctx.strokeRect(x0, PITCH_CENTER_Y - 88, dir * 62, 176);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, PITCH_CENTER_Y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0, PITCH.top, 18, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0, PITCH.bottom, 18, -Math.PI / 2, 0);
    ctx.stroke();
  }
}

/** The far stand's soft shadow falling across the top of the grass. */
function drawStandShadow(ctx) {
  const shadow = ctx.createLinearGradient(0, PITCH.top, 0, PITCH.top + 46);
  shadow.addColorStop(0, 'rgba(4, 26, 20, 0.28)');
  shadow.addColorStop(1, 'rgba(4, 26, 20, 0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, 46);
}
