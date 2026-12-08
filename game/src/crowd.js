// crowd.js — the crowd, one job: the stands react to the ball.
// The same seeded faces every frame (no shimmer), in three states: seated and
// watching, leaning forward tense, and a full eruption — arms, scarves, flags,
// flashes and confetti when the ball crosses the line. The crowd is drawn over
// the painted stands, in the rows the backdrop's tiers leave open.

import { CANVAS_WIDTH, CROWD_ROWS } from './config.js';

/** Draw the crowd in the match's current state, plus confetti when erupting. */
export function drawCrowd(ctx, match) {
  const state = crowdState(match);
  for (const row of CROWD) {
    drawFan(ctx, row, state, match.elapsed);
  }
  if (state === 'erupting') {
    drawFlashes(ctx, match.elapsed);
    drawConfetti(ctx, match.elapsed);
  }
}

/** Which state the crowd is in: erupting on a goal or at full time, leaning
 *  when the ball is in the final third, seated otherwise. */
export function crowdState(match) {
  if (match.phase === 'goal' || match.phase === 'fulltime' || match.flash > 0) return 'erupting';
  if (match.shotCrowd) return match.shotCrowd;
  const ball = match.ball;
  if (ball && !ball.owner) {
    const nearGoal = ball.x < 330 || ball.x > 950;
    if (nearGoal) return 'leaning';
  }
  return 'seated';
}

function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const SHIRTS = ['#ffd9a0', '#9fd8cf', '#ff9d7a', '#e8f5ef', '#ffb347', '#c9a0ff', '#ff7a2f', '#149a6c', '#e07b28', '#ffffff'];
const SCARVES = ['#e07b28', '#149a6c', '#ffd23e', '#ffffff', '#ff5a3c'];

const CROWD = (() => {
  const rand = seededRandom(20261208);
  const fans = [];
  for (const [rowIndex, y] of CROWD_ROWS.entries()) {
    const count = 64 + rowIndex * 6;
    for (let i = 0; i < count; i++) {
      const x = 28 + (i / count) * (CANVAS_WIDTH - 56) + (rand() - 0.5) * 8;
      fans.push({
        x,
        y: y + (rand() - 0.5) * 6,
        size: 5.5 + rowIndex * 0.7 + rand() * 1.4,
        shirt: SHIRTS[Math.floor(rand() * SHIRTS.length)],
        scarf: SCARVES[Math.floor(rand() * SCARVES.length)],
        phase: rand() * Math.PI * 2,
        flag: rand() < 0.08,
        skin: ['#e8b98a', '#c98d5f', '#8a5a3a', '#f2c9a0'][Math.floor(rand() * 4)],
      });
    }
  }
  return fans;
})();

/** One fan: head and shoulders seated, leaning, or standing with arms up. */
function drawFan(ctx, fan, state, elapsed) {
  const bob = state === 'erupting' ? Math.abs(Math.sin(elapsed * 7 + fan.phase)) * 5 : 0;
  const y = fan.y - bob;
  const lean = state === 'leaning' ? 3 : 0;
  // Shoulders.
  ctx.fillStyle = fan.shirt;
  ctx.beginPath();
  ctx.arc(fan.x, y + fan.size * 0.9, fan.size, Math.PI, 0);
  ctx.fill();
  // Scarf stripe across the shoulders.
  ctx.fillStyle = fan.scarf;
  ctx.fillRect(fan.x - fan.size, y + fan.size * 0.55, fan.size * 2, 2.5);
  // Head.
  ctx.fillStyle = fan.skin;
  ctx.beginPath();
  ctx.arc(fan.x + lean, y - fan.size * 0.4, fan.size * 0.62, 0, Math.PI * 2);
  ctx.fill();
  if (state === 'erupting') {
    // Arms thrown up, waving.
    const wave = Math.sin(elapsed * 9 + fan.phase) * 3;
    ctx.strokeStyle = fan.shirt;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fan.x - fan.size * 0.8, y + fan.size * 0.6);
    ctx.lineTo(fan.x - fan.size * 1.5, y - fan.size * 1.4 + wave);
    ctx.moveTo(fan.x + fan.size * 0.8, y + fan.size * 0.6);
    ctx.lineTo(fan.x + fan.size * 1.5, y - fan.size * 1.4 - wave);
    ctx.stroke();
    if (fan.flag) {
      ctx.strokeStyle = '#5b3a1e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fan.x, y - fan.size);
      ctx.lineTo(fan.x + 2, y - fan.size * 3.4);
      ctx.stroke();
      ctx.fillStyle = fan.scarf;
      ctx.beginPath();
      ctx.moveTo(fan.x + 2, y - fan.size * 3.4);
      ctx.lineTo(fan.x + 14, y - fan.size * 3.0);
      ctx.lineTo(fan.x + 2, y - fan.size * 2.5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (state === 'leaning') {
    // Hands on knees, leaning in: two short forearms forward.
    ctx.strokeStyle = fan.skin;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fan.x - fan.size * 0.6, y + fan.size * 0.7);
    ctx.lineTo(fan.x - fan.size * 0.4, y + fan.size * 1.5);
    ctx.moveTo(fan.x + fan.size * 0.6, y + fan.size * 0.7);
    ctx.lineTo(fan.x + fan.size * 0.4, y + fan.size * 1.5);
    ctx.stroke();
  }
}

const FLASHES = (() => {
  const rand = seededRandom(777);
  return Array.from({ length: 26 }, () => ({
    x: 60 + rand() * (CANVAS_WIDTH - 120),
    y: 100 + rand() * 110,
    phase: rand() * Math.PI * 2,
  }));
})();

/** Camera flashes popping across the erupting stands. */
function drawFlashes(ctx, elapsed) {
  for (const flash of FLASHES) {
    const on = Math.sin(elapsed * 5 + flash.phase) > 0.55;
    if (!on) continue;
    const r = 3 + Math.sin(elapsed * 5 + flash.phase) * 1.5;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(flash.x - r - 4, flash.y);
    ctx.lineTo(flash.x + r + 4, flash.y);
    ctx.moveTo(flash.x, flash.y - r - 4);
    ctx.lineTo(flash.x, flash.y + r + 4);
    ctx.stroke();
  }
}

const CONFETTI = (() => {
  const rand = seededRandom(4242);
  return Array.from({ length: 90 }, (_, i) => ({
    x: 40 + rand() * (CANVAS_WIDTH - 80),
    y0: 60 + rand() * 160,
    speed: 24 + rand() * 40,
    sway: 8 + rand() * 14,
    phase: rand() * Math.PI * 2,
    color: ['#ffd23e', '#ff7a2f', '#2fd6c2', '#ffffff', '#ff5a3c'][i % 5],
    size: 2.5 + rand() * 2.5,
  }));
})();

/** Confetti drifting down over the stands after a goal. */
function drawConfetti(ctx, elapsed) {
  for (const piece of CONFETTI) {
    const y = piece.y0 + ((elapsed * piece.speed) % 180);
    const x = piece.x + Math.sin(elapsed * 2 + piece.phase) * piece.sway;
    ctx.fillStyle = piece.color;
    ctx.fillRect(x, y, piece.size, piece.size * 0.6);
  }
}
