// goals.js — the goals, one job: two goals that read at a glance.
// White posts and a meshed net box behind each goal line, with a top face for
// depth. When the ball is in the net, the mesh bulges around it — the moment
// the ball crosses the line is visible, not just scored.

import { GOAL_DEPTH, GOAL_MOUTH_HALF, PITCH, PITCH_CENTER_Y } from './config.js';

/** Draw both goals, and the net bulge when the ball is inside one. */
export function drawGoals(ctx, match) {
  for (const side of [0, 1]) {
    drawGoal(ctx, match, side);
  }
}

function drawGoal(ctx, match, side) {
  const x0 = side === 0 ? PITCH.left : PITCH.right;
  const dir = side === 0 ? -1 : 1;
  const top = PITCH_CENTER_Y - GOAL_MOUTH_HALF;
  const bottom = PITCH_CENTER_Y + GOAL_MOUTH_HALF;
  const netX0 = Math.min(x0, x0 + dir * GOAL_DEPTH);
  const ball = match.ball;
  const ballInNet =
    ball.owner === null &&
    Math.abs(ball.y - PITCH_CENTER_Y) < GOAL_MOUTH_HALF &&
    (side === 0 ? ball.x < x0 : ball.x > x0) &&
    Math.abs(ball.x - x0) < GOAL_DEPTH + 14;
  const bulge = ballInNet ? Math.min(20, Math.abs(ball.x - x0)) : 0;

  // Net box: mesh, with a top face for depth and a bulge where the ball sits.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(netX0, top, GOAL_DEPTH, bottom - top);
  // A crisp white frame around the net box, so the goal reads at a glance.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(netX0, top, GOAL_DEPTH, bottom - top);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 1.2;
  for (let y = top; y <= bottom; y += 12) {
    const bow = bulge * Math.max(0, 1 - Math.abs(y - ball.y) / 70);
    ctx.beginPath();
    ctx.moveTo(netX0, y);
    ctx.lineTo(netX0 + GOAL_DEPTH + (ballInNet ? bow : 0), y);
    ctx.stroke();
  }
  for (let i = 0; i <= 2; i++) {
    const x = netX0 + (i * GOAL_DEPTH) / 2;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
  }
  // Top face: the net's depth, sloping away from the pitch.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.beginPath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x0 + dir * GOAL_DEPTH, top - 12);
  ctx.lineTo(x0 + dir * GOAL_DEPTH, bottom - 12);
  ctx.lineTo(x0, bottom);
  ctx.closePath();
  ctx.fill();
  // The bulge: the mesh pushed out around the ball.
  if (ballInNet) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0 + dir * GOAL_DEPTH, ball.y - 26);
    ctx.quadraticCurveTo(x0 + dir * (GOAL_DEPTH + bulge + 8), ball.y, x0 + dir * GOAL_DEPTH, ball.y + 26);
    ctx.stroke();
  }
  // Posts and the line between them: thick white, round caps.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x0, bottom);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0, top, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x0, bottom, 7, 0, Math.PI * 2);
  ctx.fill();
}
