// stamina.js — stamina and pressing, one job: show Criterion 2 on the pitch.
// A stamina arc under every player's boots (green 75–100, amber 40–74, red
// under 40), dust at the heels of exhausted pressers, closing arrows on the
// two defenders hunting the carrier, and a green arrow ahead of the teammate
// making the run to meet the through ball.

import { PITCH_CENTER_X } from './config.js';
import { distance } from './physics.js';

/** Draw every stamina arc, the pressing arrows and the dust. */
export function drawStaminaLayer(ctx, match) {
  const allPlayers = [...match.teams[0].players, ...match.teams[1].players];
  for (const player of allPlayers) {
    drawStaminaArc(ctx, player);
  }
  drawPressing(ctx, match, allPlayers);
  drawRunArrow(ctx, match);
}

/** The arc under one player's boots: a ring that drains with their legs. */
function drawStaminaArc(ctx, player) {
  const radius = 30;
  const cx = player.x;
  const cy = player.y + 4;
  const fraction = Math.max(0, Math.min(1, player.stamina / 100));
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = staminaColor(player.stamina);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2);
  ctx.stroke();
  if (player.exhausted) {
    ctx.fillStyle = '#ff5a3c';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', cx, cy - radius - 10);
  }
}

/** Green 75–100, amber 40–74, red under 40. */
export function staminaColor(stamina) {
  if (stamina >= 75) return '#37d67a';
  if (stamina >= 40) return '#ffb347';
  return '#ff5a3c';
}

/** The two pressing defenders: dust at their heels, arrows closing on the carrier. */
function drawPressing(ctx, match, allPlayers) {
  const carrier = match.ball.owner;
  if (!carrier) return;
  const foes = allPlayers
    .filter((p) => p.team !== carrier.team && p.role !== 'GK')
    .sort((a, b) => distance(a.x, a.y, carrier.x, carrier.y) - distance(b.x, b.y, carrier.x, carrier.y))
    .slice(0, 2);
  for (const foe of foes) {
    const d = distance(foe.x, foe.y, carrier.x, carrier.y);
    if (d > 170) continue;
    // Closing arrow: two chevrons between the presser and the carrier.
    const mx = (foe.x + carrier.x) / 2;
    const my = (foe.y + carrier.y) / 2;
    const angle = Math.atan2(carrier.y - foe.y, carrier.x - foe.x);
    drawChevron(ctx, mx, my, angle, foe.stamina < 40 ? '#ff5a3c' : '#ffffff');
    // Dust at the heels of an exhausted presser.
    if (foe.stamina < 40) {
      const t = match.elapsed * 3 + foe.slot;
      for (let i = 0; i < 3; i++) {
        const puff = (t + i * 0.33) % 1;
        ctx.fillStyle = `rgba(214, 178, 94, ${((1 - puff) * 0.7).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(foe.x - foe.facing * (10 + puff * 16), foe.y + 2 - puff * 8, 3 + puff * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** The green teammate making the run: an arrow ahead of them, upfield.
 *  Only in live play — never on a celebration or a full-time frame. */
function drawRunArrow(ctx, match) {
  if (match.phase !== 'play') return;
  let runner = match.runHighlight ?? null;
  if (!runner) {
    const carrier = match.ball.owner;
    const teamIndex = carrier ? carrier.team : 0;
    const ahead = match.teams[teamIndex].attacksRight ? 1 : -1;
    let best = null;
    let bestScore = -Infinity;
    for (const player of match.teams[teamIndex].players) {
      if (player.role === 'GK' || player === carrier) continue;
      if (player.stamina < 75) continue;
      const score = ahead * (player.x - (carrier ? carrier.x : PITCH_CENTER_X)) - Math.abs(player.y - 498) / 10;
      if (score > bestScore) {
        bestScore = score;
        best = player;
      }
    }
    runner = best;
  }
  if (!runner || runner.stamina < 75) return;
  const ahead = match.teams[runner.team].attacksRight ? 1 : -1;
  const ax = runner.x + ahead * 44;
  const ay = runner.y - 6;
  drawChevron(ctx, ax, ay, ahead > 0 ? 0 : Math.PI, '#37d67a');
  ctx.fillStyle = '#37d67a';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RUN', ax, ay - 18);
}

/** One chevron, pointing along `angle`. Drawn large: it must read at 256px wide. */
function drawChevron(ctx, x, y, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1.3, 1.3);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-4, -8);
  ctx.lineTo(-4, 8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(6, -8);
  ctx.lineTo(6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
