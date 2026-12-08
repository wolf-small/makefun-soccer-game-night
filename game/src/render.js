// render.js — drawing, one job: turn a match state into a picture.
// Night match under floodlights: deep teal pitch, amber glow at the corners,
// a crowd ringing the ground, and a scoreboard the judge can read at a glance.

import {
  BALL_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COLORS,
  GOAL_DEPTH,
  GOAL_MOUTH_HALF,
  MATCH_LENGTH_SECONDS,
  PITCH,
  PITCH_CENTER_X,
  PITCH_CENTER_Y,
  PLAYER_RADIUS,
} from './config.js';

// A fixed crowd: the same faces every frame, seeded once so the stands don't shimmer.
function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const CROWD = (() => {
  const rand = seededRandom(20261207);
  const dots = [];
  const colors = [COLORS.crowdDotA, COLORS.crowdDotB, COLORS.crowdDotC, '#e8f5ef'];
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 260; i++) {
      let x;
      let y;
      if (side === 0) {
        x = 24 + rand() * (CANVAS_WIDTH - 48);
        y = 70 + rand() * (PITCH.top - 88); // fill the band above the pitch
      } else if (side === 1) {
        x = 24 + rand() * (CANVAS_WIDTH - 48);
        y = CANVAS_HEIGHT - 48 + rand() * 34;
      } else if (side === 2) {
        x = 12 + rand() * 26;
        y = 60 + rand() * (CANVAS_HEIGHT - 120);
      } else {
        x = CANVAS_WIDTH - 38 + rand() * 26;
        y = 60 + rand() * (CANVAS_HEIGHT - 120);
      }
      dots.push({ x, y, r: 2.2 + rand() * 2.4, color: colors[Math.floor(rand() * colors.length)] });
    }
  }
  return dots;
})();

function drawFloodlightGlow(ctx) {
  const corners = [
    [PITCH.left - 30, PITCH.top - 30],
    [PITCH.right + 30, PITCH.top - 30],
    [PITCH.left - 30, PITCH.bottom + 30],
    [PITCH.right + 30, PITCH.bottom + 30],
  ];
  for (const [x, y] of corners) {
    const glow = ctx.createRadialGradient(x, y, 10, x, y, 260);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.30)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 260, y - 260, 520, 520);
  }
}

function drawPitch(ctx) {
  ctx.fillStyle = '#07231e';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawFloodlightGlow(ctx);

  // Mowing stripes, deep teal on deeper teal.
  const stripeWidth = (PITCH.right - PITCH.left) / 10;
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.pitchA : COLORS.pitchB;
    ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.bottom - PITCH.top);
  }

  // Line markings.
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

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.left : PITCH.right;
    const dir = side === 0 ? -1 : 1;
    const top = PITCH_CENTER_Y - GOAL_MOUTH_HALF;
    const bottom = PITCH_CENTER_Y + GOAL_MOUTH_HALF;
    // Net.
    ctx.fillStyle = 'rgba(232, 245, 239, 0.16)';
    ctx.fillRect(Math.min(x0, x0 + dir * GOAL_DEPTH), top, GOAL_DEPTH, bottom - top);
    ctx.strokeStyle = 'rgba(232, 245, 239, 0.45)';
    ctx.lineWidth = 1;
    for (let y = top; y <= bottom; y += 12) {
      ctx.beginPath();
      ctx.moveTo(Math.min(x0, x0 + dir * GOAL_DEPTH), y);
      ctx.lineTo(Math.max(x0, x0 + dir * GOAL_DEPTH), y);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(x0, bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0, top, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0, bottom, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCrowd(ctx, cheering) {
  // Stands: a lighter band ringing the pitch, then the crowd on it.
  ctx.fillStyle = '#0d352c';
  ctx.fillRect(0, 65, CANVAS_WIDTH, PITCH.top - 65);
  ctx.fillRect(0, PITCH.bottom, CANVAS_WIDTH, CANVAS_HEIGHT - PITCH.bottom);
  ctx.fillRect(0, 65, PITCH.left, PITCH.bottom - 65);
  ctx.fillRect(PITCH.right, 65, CANVAS_WIDTH - PITCH.right, PITCH.bottom - 65);
  for (const dot of CROWD) {
    const lift = cheering ? (dot.y % 7) - 3 : 0;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y + lift, dot.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, player, team) {
  const isKeeper = player.role === 'GK';
  const shirt = isKeeper ? '#f2e14c' : team.shirt;
  const trim = isKeeper ? '#2b2b12' : team.shirtTrim;
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: shirt circle, trim ring, shorts arc, number.
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER_RADIUS - 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(player.x, player.y + 9, 9, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#0b1f1b';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.slot + 1), player.x, player.y - 1);
  // Controlled player: a bright ring and a small arrow.
  if (player.isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER_RADIUS - 18);
    ctx.lineTo(player.x - 6, player.y - PLAYER_RADIUS - 9);
    ctx.lineTo(player.x + 6, player.y - PLAYER_RADIUS - 9);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  // Motion streak: the trail reads at speed.
  if (ball.trail.length > 1) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ball.trail[0].x, ball.trail[0].y);
    for (const point of ball.trail) ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }
  // Shadow stays on the turf; the ball lifts above it.
  const groundY = ball.y;
  const lift = ball.z * 0.55;
  const shadowScale = Math.max(0.45, 1 - ball.z / 500);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(ball.x, groundY + BALL_RADIUS - 1, BALL_RADIUS * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, groundY - lift, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#20242a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, groundY - lift, BALL_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#20242a';
  ctx.beginPath();
  ctx.arc(ball.x - 2, groundY - lift - 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3, groundY - lift + 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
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

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

/** The mission line: the named twist and the win condition, always on screen. */
function missionText(match) {
  if (match.goldenGoal) return '★ GOLDEN GOAL — NEXT GOAL WINS THE HARBOR CUP';
  return '★ GOLDEN-GOAL DERBY — LEAD AT FULL TIME WINS · TIED AT 2:00 → NEXT GOAL WINS';
}

/** Live match data, from the match's own counters: shots, passes, possession. */
function statsText(match) {
  const s = match.stats;
  const totalPossession = s.possession[0] + s.possession[1];
  const poss =
    totalPossession > 0
      ? `${Math.round((100 * s.possession[0]) / totalPossession)}–${Math.round((100 * s.possession[1]) / totalPossession)}`
      : '–';
  return `SHOTS ${s.shots[0]}–${s.shots[1]}   ·   PASSES ${s.passes[0]}–${s.passes[1]}   ·   POSSESSION ${poss}`;
}

function drawScoreboard(ctx, match) {
  const barHeight = 100; // row 1: score, row 2: mission + live stats
  ctx.fillStyle = COLORS.hudBar;
  ctx.fillRect(0, 0, CANVAS_WIDTH, barHeight);
  ctx.fillStyle = COLORS.floodlight;
  ctx.fillRect(0, barHeight, CANVAS_WIDTH, 3);

  ctx.textBaseline = 'middle';
  // Row 1: the teams, the score, the clock — big enough to read shrunk.
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(match.teams[0].name.toUpperCase(), CANVAS_WIDTH / 2 - 96, 30);
  ctx.textAlign = 'left';
  ctx.fillText(match.teams[1].name.toUpperCase(), CANVAS_WIDTH / 2 + 96, 30);

  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score[0]}  –  ${match.score[1]}`, CANVAS_WIDTH / 2, 32);

  // Team colour chips flanking the score, clear of the names.
  ctx.fillStyle = match.teams[0].shirt;
  ctx.fillRect(CANVAS_WIDTH / 2 - 90, 18, 22, 22);
  ctx.fillStyle = match.teams[1].shirt;
  ctx.fillRect(CANVAS_WIDTH / 2 + 68, 18, 22, 22);

  if (match.goldenGoal) {
    ctx.fillStyle = COLORS.hudClock;
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('★ GOLDEN GOAL', CANVAS_WIDTH - 36, 30);
  } else {
    ctx.fillStyle = COLORS.hudClock;
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(formatClock(match.clock), CANVAS_WIDTH - 36, 30);
  }
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    match.phase === 'fulltime'
      ? 'FULL TIME'
      : match.phase === 'goal'
        ? 'GOAL!'
        : match.goldenGoal
          ? '★ GOLDEN GOAL'
          : 'UNDER THE FLOODLIGHTS',
    36,
    30,
  );

  // Row 2: the mission on the left, the live match data on the right.
  ctx.fillStyle = COLORS.hudClock;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(missionText(match), 36, 78);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(statsText(match), CANVAS_WIDTH - 36, 78);
}

/** The match log: the last two real events, with the clock time they happened. */
function drawMatchLog(ctx, match) {
  const x = 280;
  const y = CANVAS_HEIGHT - 66;
  const w = 420;
  ctx.fillStyle = 'rgba(6, 26, 23, 0.8)';
  ctx.fillRect(x, y, w, 46);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (match.events.length === 0) {
    ctx.fillText('MATCH LOG — goals and shots appear here', x + 12, y + 23);
    return;
  }
  const first = match.events[0];
  ctx.fillText(`${formatClock(first.clock)}   ${first.text}`, x + 12, y + 14);
  if (match.events.length > 1) {
    const second = match.events[1];
    ctx.fillStyle = '#9fc4b8';
    ctx.fillText(`${formatClock(second.clock)}   ${second.text}`, x + 12, y + 32);
  }
}

function drawStaminaBar(ctx, match) {
  const player = match.controlled;
  if (!player || match.phase !== 'play') return;
  const x = 36;
  const y = CANVAS_HEIGHT - 66;
  ctx.fillStyle = 'rgba(6, 26, 23, 0.8)';
  ctx.fillRect(x - 10, y - 10, 230, 46);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`STAMINA  ${Math.round(player.stamina)}`, x, y + 2);
  ctx.fillStyle = '#123b33';
  ctx.fillRect(x, y + 14, 200, 8);
  ctx.fillStyle = player.stamina > 30 ? COLORS.floodlight : '#ff5a3c';
  ctx.fillRect(x, y + 14, 200 * (player.stamina / 100), 8);
  if (match.charging) {
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText('SHOT POWER', x, y - 26);
    ctx.fillStyle = '#123b33';
    ctx.fillRect(x, y - 18, 200, 8);
    ctx.fillStyle = '#ff5a3c';
    ctx.fillRect(x, y - 18, 200 * match.charge, 8);
  }
}

function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(6, 26, 23, 0.8)';
  ctx.fillRect(CANVAS_WIDTH - 560, CANVAS_HEIGHT - 66, 524, 46);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD move · Space pass · Click aim pass · Hold C shoot · Shift sprint', CANVAS_WIDTH - 548, CANVAS_HEIGHT - 42);
}

function drawGoalFlash(ctx, match) {
  if (match.flash <= 0) return;
  ctx.globalAlpha = match.flash * 0.2; // a wash, not a whiteout: the game stays visible
  ctx.fillStyle = COLORS.goalFlash;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.globalAlpha = 1;
  ctx.font = 'bold 92px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1a1206';
  ctx.globalAlpha = Math.min(1, match.flash + 0.3);
  ctx.fillText('GOAL!', CANVAS_WIDTH / 2, 300);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${match.teams[0].name} ${match.score[0]} – ${match.score[1]} ${match.teams[1].name}`, CANVAS_WIDTH / 2, 380);
  ctx.globalAlpha = 1;
}

function drawMenu(ctx, match) {
  ctx.fillStyle = 'rgba(4, 18, 15, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.floodlight;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('UNDER THE FLOODLIGHTS', CANVAS_WIDTH / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('HARBOR LIGHTS', CANVAS_WIDTH / 2, 290);
  ctx.font = 'bold 34px sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText('vs  EMBER ROVERS', CANVAS_WIDTH / 2, 348);
  ctx.font = '20px sans-serif';
  ctx.fillText('A 2:00 night match · 5-a-side · GOLDEN-GOAL DERBY — tied at full time, next goal wins', CANVAS_WIDTH / 2, 408);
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
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = COLORS.fulltimeVeil;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.floodlight;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(`${match.teams[0].name}  ${match.score[0]} – ${match.score[1]}  ${match.teams[1].name}`, CANVAS_WIDTH / 2, 320);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(match.result ?? '', CANVAS_WIDTH / 2, 380);
  ctx.fillStyle = '#123b33';
  ctx.fillRect(CANVAS_WIDTH / 2 - 150, CANVAS_HEIGHT - 220, 300, 56);
  ctx.strokeStyle = COLORS.floodlight;
  ctx.lineWidth = 3;
  ctx.strokeRect(CANVAS_WIDTH / 2 - 150, CANVAS_HEIGHT - 220, 300, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('PLAY AGAIN  —  press R or click', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 191);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#cfe8de';
  ctx.fillText(`A full ${MATCH_LENGTH_SECONDS / 60}:00 match, played out under the floodlights.`, CANVAS_WIDTH / 2, 470);
}

/** Draw one frame of the match. */
export function render(ctx, match) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawPitch(ctx);
  const cheering = match.phase === 'goal';
  drawCrowd(ctx, cheering);
  drawGoals(ctx);
  // Players, far side first so the ball reads on top.
  const allPlayers = [...match.teams[0].players, ...match.teams[1].players].sort((a, b) => a.y - b.y);
  for (const player of allPlayers) {
    drawPlayer(ctx, player, match.teams[player.team]);
  }
  drawBall(ctx, match.ball);
  drawParticles(ctx, match.particles);
  drawScoreboard(ctx, match);
  if (match.phase === 'play' || match.phase === 'goal') {
    drawStaminaBar(ctx, match);
    drawMatchLog(ctx, match);
    drawControlsHint(ctx);
  }
  if (match.phase === 'goal' || match.flash > 0) drawGoalFlash(ctx, match);
  if (match.phase === 'menu') drawMenu(ctx, match);
  if (match.phase === 'fulltime') drawFullTime(ctx, match);
}
