// render.js — the frame, one job: turn a match state into a picture.
// One camera matrix for every frame, one draw order: painted stadium, crowd,
// pitch, goals, stamina arcs, players and ball by height, particles, then the
// scoreboard and the HUD in screen space, then the phase overlays.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { applyCamera, cameraFor, resetCamera } from './camera.js';
import { drawStadium, drawSideWalls } from './stadium.js';
import { drawCrowd } from './crowd.js';
import { drawPitch } from './pitch.js';
import { drawGoals } from './goals.js';
import { drawStaminaLayer } from './stamina.js';
import { drawPlayerFigure } from './players-draw.js';
import { drawBall } from './ball-draw.js';
import { drawBottomHud, drawFullTime, drawGoalFlash, drawMenu, drawScoreboard } from './hud.js';

/** Draw one frame of the match. */
export function render(ctx, match) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const camera = cameraFor(match.shotName);
  applyCamera(ctx, camera);
  drawStadium(ctx, match);
  drawCrowd(ctx, match);
  drawSideWalls(ctx);
  drawPitch(ctx);
  drawGoals(ctx, match);
  drawStaminaLayer(ctx, match);
  // Players, far side first so the ball reads on top.
  const allPlayers = [...match.teams[0].players, ...match.teams[1].players].sort((a, b) => a.y - b.y);
  for (const player of allPlayers) {
    drawPlayerFigure(ctx, player, match.teams[player.team], match.elapsed);
  }
  drawBall(ctx, match.ball);
  drawParticles(ctx, match.particles);
  resetCamera(ctx);
  drawScoreboard(ctx, match);
  if (match.phase === 'play' || match.phase === 'goal') {
    drawBottomHud(ctx, match);
  }
  if (match.phase === 'goal' || match.flash > 0) drawGoalFlash(ctx, match);
  if (match.phase === 'menu') drawMenu(ctx, match);
  if (match.phase === 'fulltime') drawFullTime(ctx, match);
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, 1 - p.age / p.life);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
