// hud.js — the furniture, one job: everything that is not the pitch.
// The big central scoreboard hanging over the stands, the compact HUD strip
// below the touchline, the GOAL! flash, the menu and the full-time card. The
// match must be able to end, and the end must be legible at 256x160.

import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COLORS,
  MATCH_LENGTH_SECONDS,
  SCOREBOARD,
} from './config.js';

/** The match clock as the fans see it: a 90:00 match, 2:00 of real time.
 *  One real second is 45 match seconds: 120 real seconds make 90:00. */
export function formatMatchClock(match) {
  if (match.phase === 'fulltime') return '90:00';
  const elapsed = (MATCH_LENGTH_SECONDS - Math.max(0, match.clock)) * 45;
  const minutes = Math.floor(elapsed / 60);
  const seconds = Math.floor(elapsed % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** The named twist and the win condition, always on the board. */
export function missionText(match) {
  if (match.goldenGoal) return '★ SUDDEN DEATH — NEXT GOAL WINS';
  return '★ LEAD AT 90:00 WINS THE BOWL';
}

/** Live match data, from the match's own counters: shots and passes. */
export function statsText(match) {
  const s = match.stats;
  return `SHOTS ${s.shots[0]}–${s.shots[1]}   ·   PASSES ${s.passes[0]}–${s.passes[1]}`;
}

/** The big central scoreboard: a video board hanging over the stands. */
export function drawScoreboard(ctx, match) {
  const { x, y, w, h } = SCOREBOARD;
  const cx = x + w / 2;
  // Hangers up to the roof.
  ctx.strokeStyle = '#3a2f22';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 60, y);
  ctx.lineTo(x + 60, 0);
  ctx.moveTo(x + w - 60, y);
  ctx.lineTo(x + w - 60, 0);
  ctx.stroke();
  // Panel.
  ctx.fillStyle = COLORS.board;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.boardTrim;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = COLORS.boardTrim;
  ctx.fillRect(x, y, w, 3);

  ctx.textBaseline = 'middle';
  // Row 1: the competition.
  ctx.fillStyle = COLORS.hudClock;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VERDANT BOWL  ·  THE VERDANT DERBY', cx, y + 16);
  // Row 2: the teams and the big score.
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(match.teams[0].short, cx - 78, y + 48);
  ctx.textAlign = 'left';
  ctx.fillText(match.teams[1].short, cx + 78, y + 48);
  ctx.fillStyle = match.teams[0].shirt;
  ctx.fillRect(cx - 72, y + 36, 20, 20);
  ctx.fillStyle = match.teams[1].shirt;
  ctx.fillRect(cx + 52, y + 36, 20, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score[0]}  –  ${match.score[1]}`, cx, y + 50);
  // Row 3: the clock, the mission, the live data.
  ctx.fillStyle = COLORS.hudClock;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(match.goldenGoal ? '★ GG' : formatMatchClock(match), x + 16, y + 84);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(missionText(match), cx, y + 84);
  ctx.textAlign = 'right';
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#9fc4b8';
  ctx.fillText(statsText(match), x + w - 14, y + 84);
}

/** The compact HUD strip below the touchline: stamina, log, controls. */
export function drawBottomHud(ctx, match) {
  const y = CANVAS_HEIGHT - 44;
  ctx.fillStyle = COLORS.hudBar;
  ctx.fillRect(0, y, CANVAS_WIDTH, 44);
  ctx.fillStyle = COLORS.floodlight;
  ctx.fillRect(0, y, CANVAS_WIDTH, 2);
  drawStaminaCard(ctx, match, y);
  drawMatchLog(ctx, match, y);
  drawControlsHint(ctx, y);
}

function drawStaminaCard(ctx, match, y) {
  const player = match.controlled;
  if (!player) return;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`STAMINA  ${Math.round(player.stamina)}`, 24, y + 12);
  ctx.fillStyle = '#123b33';
  ctx.fillRect(24, y + 24, 200, 8);
  ctx.fillStyle = player.stamina > 30 ? COLORS.floodlight : '#ff5a3c';
  ctx.fillRect(24, y + 24, 200 * (player.stamina / 100), 8);
  if (match.charging) {
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText('SHOT POWER', 240, y + 12);
    ctx.fillStyle = '#123b33';
    ctx.fillRect(240, y + 24, 120, 8);
    ctx.fillStyle = '#ff5a3c';
    ctx.fillRect(240, y + 24, 120 * match.charge, 8);
  }
}

/** The match log: the last two real events, with the clock time they happened. */
function drawMatchLog(ctx, match, y) {
  const x = 400;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (match.events.length === 0) {
    ctx.fillText('MATCH LOG — goals and shots appear here', x, y + 22);
    return;
  }
  const first = match.events[0];
  ctx.fillText(`${first.clockText ?? ''}   ${first.text}`, x, y + 14);
  if (match.events.length > 1) {
    const second = match.events[1];
    ctx.fillStyle = '#9fc4b8';
    ctx.fillText(`${second.clockText ?? ''}   ${second.text}`, x, y + 32);
  }
}

function drawControlsHint(ctx, y) {
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD move · Space pass · Click aim pass · Hold C shoot · Shift sprint', CANVAS_WIDTH - 24, y + 22);
}

/** The GOAL! flash: a wash of gold and the score, never a whiteout. */
export function drawGoalFlash(ctx, match) {
  if (match.flash <= 0) return;
  ctx.globalAlpha = match.flash * 0.16;
  ctx.fillStyle = COLORS.goalFlash;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.globalAlpha = 1;
  ctx.font = 'bold 92px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1a1206';
  ctx.globalAlpha = Math.min(1, match.flash + 0.3);
  ctx.fillText('GOAL!', CANVAS_WIDTH / 2, 330);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${match.teams[0].name} ${match.score[0]} – ${match.score[1]} ${match.teams[1].name}`, CANVAS_WIDTH / 2, 410);
  ctx.globalAlpha = 1;
}

/** The menu: a bright board over the pitch, before kickoff. */
export function drawMenu(ctx, match) {
  ctx.fillStyle = 'rgba(8, 42, 32, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.floodlight;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('A BRIGHT DAY AT THE VERDANT BOWL', CANVAS_WIDTH / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('VERDANT BOWL', CANVAS_WIDTH / 2, 290);
  ctx.font = 'bold 34px sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('COPPERFIELD  vs  MARLOWE', CANVAS_WIDTH / 2, 348);
  ctx.font = '20px sans-serif';
  ctx.fillText('A 90:00 derby · 6-a-side · SUDDEN DEATH — level at full time, next goal wins', CANVAS_WIDTH / 2, 408);
  ctx.fillStyle = '#123b33';
  ctx.fillRect(CANVAS_WIDTH / 2 - 150, 452, 300, 56);
  ctx.strokeStyle = COLORS.floodlight;
  ctx.lineWidth = 3;
  ctx.strokeRect(CANVAS_WIDTH / 2 - 150, 452, 300, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('KICK OFF  —  press Enter or click', CANVAS_WIDTH / 2, 481);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#cfe8de';
  ctx.fillText('WASD / arrows move · Space pass · Click to aim a pass · Hold C to shoot · Shift to sprint · M mute', CANVAS_WIDTH / 2, 560);
  void match;
}

/** The full-time card: a big legible panel in the centre, both goals clear. */
export function drawFullTime(ctx, match) {
  const x = 420;
  const y = 300;
  const w = 440;
  const h = 220;
  ctx.fillStyle = COLORS.fulltimeVeil;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.boardTrim;
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.floodlight;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('FULL TIME', x + w / 2, y + 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(`${match.score[0]} – ${match.score[1]}`, x + w / 2, y + 88);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(`${match.teams[0].name}  vs  ${match.teams[1].name}`, x + w / 2, y + 126);
  ctx.fillStyle = COLORS.hudClock;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('90:00', x + w / 2, y + 158);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('PLAY AGAIN  —  press R or click', x + w / 2, y + 192);
}
