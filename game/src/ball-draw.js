// ball-draw.js — the ball, one job: a ball that reads at speed.
// The trail shows a pass travelling; a rising shot gets a curved trajectory,
// a dotted drop line from the ball to the turf, and a shadow clearly detached
// from the ball on the grass — the ball and its shadow are never one blob.

import { BALL_RADIUS } from './config.js';

/** Draw the ball, its trail, its trajectory arc and its detached shadow. */
export function drawBall(ctx, ball) {
  drawTrajectory(ctx, ball);
  drawBallShadow(ctx, ball);
  drawBallBody(ctx, ball);
}

/** The curved trajectory of a rising shot, from the trail, fading behind. */
function drawTrajectory(ctx, ball) {
  if (ball.trail.length < 2) return;
  const rising = ball.z > 20 || ball.vz > 0;
  ctx.lineCap = 'round';
  for (let i = 1; i < ball.trail.length; i++) {
    const a = ball.trail[i - 1];
    const b = ball.trail[i];
    const alpha = (i / ball.trail.length) * (rising ? 0.9 : 0.45);
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = rising ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - a.z * 0.55);
    ctx.lineTo(b.x, b.y - b.z * 0.55);
    ctx.stroke();
  }
  // A rising shot also gets a dotted arc above the trail, so the curve reads.
  if (rising && ball.trail.length > 3) {
    const start = ball.trail[0];
    ctx.strokeStyle = 'rgba(255, 210, 62, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y - start.z * 0.55);
    ctx.quadraticCurveTo(
      (start.x + ball.x) / 2, Math.min(start.y, ball.y) - 70 - ball.z * 0.55,
      ball.x, ball.y - ball.z * 0.55,
    );
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** The shadow stays on the turf; the ball lifts above it, clearly detached. */
function drawBallShadow(ctx, ball) {
  const lift = ball.z * 0.55;
  const shadowScale = Math.max(0.45, 1 - ball.z / 500);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_RADIUS - 1, BALL_RADIUS * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dotted drop line: the vertical link between a high ball and its shadow.
  if (ball.z > 45) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([1, 5]);
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y - lift + BALL_RADIUS);
    ctx.lineTo(ball.x, ball.y + BALL_RADIUS - 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBallBody(ctx, ball) {
  const lift = ball.z * 0.55;
  const cx = ball.x;
  const cy = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, BALL_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  // Pentagon patches, so the ball reads as a ball even at thumbnail size.
  ctx.fillStyle = '#20242a';
  ctx.beginPath();
  ctx.arc(cx - 2, cy - 1, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 4, cy + 3, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 1, cy - 5, 1.6, 0, Math.PI * 2);
  ctx.fill();
}
