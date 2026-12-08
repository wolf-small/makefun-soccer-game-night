// stadium.js — the painted ground, one job: the stadium around the pitch.
// A hand-painted backdrop (sky, roof, floodlights, empty stepped stands) fills
// the top band; the LED boards along the far touchline are drawn in code so
// they can flash GOAL! when the ball crosses the line. If the painted image
// has not loaded yet, a painted gradient band stands in — the game never waits.

import { CANVAS_WIDTH, COLORS, LED_STRIP_HEIGHT, PITCH, STADIUM_BAND_HEIGHT, STADIUM_IMAGE } from './config.js';

/** Draw the stadium band and the LED boards. */
export function drawStadium(ctx, match) {
  drawBackdrop(ctx);
  drawLedStrip(ctx, match);
}

/** Load the painted backdrop, once. Callers draw a fallback until it arrives. */
export function loadBackdrop() {
  if (typeof Image === 'undefined') return null;
  if (loadBackdrop.image) return loadBackdrop.image;
  const image = new Image();
  image.src = STADIUM_IMAGE;
  loadBackdrop.image = image;
  return image;
}

function drawBackdrop(ctx) {
  const image = loadBackdrop();
  if (image && image.complete && image.naturalWidth > 0) {
    // The painted panorama is 1280x320; the band is 1280x240, a gentle squash.
    ctx.drawImage(image, 0, 0, CANVAS_WIDTH, STADIUM_BAND_HEIGHT);
    return;
  }
  // Fallback while the painting loads: a bright painted sky and stands.
  const sky = ctx.createLinearGradient(0, 0, 0, STADIUM_BAND_HEIGHT);
  sky.addColorStop(0, '#7ec8f7');
  sky.addColorStop(0.35, '#bfe6fb');
  sky.addColorStop(0.36, '#f3e2c2');
  sky.addColorStop(1, '#e8c9a0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, STADIUM_BAND_HEIGHT);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (let i = 0; i < 5; i++) {
    const x = 120 + i * 230;
    ctx.beginPath();
    ctx.ellipse(x, 42, 64, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#d9b98c';
  for (let row = 0; row < 4; row++) {
    ctx.fillStyle = row % 2 === 0 ? '#c9a06b' : '#d9b98c';
    ctx.fillRect(0, 110 + row * 32, CANVAS_WIDTH, 26);
  }
}

const LED_MESSAGES = ['VERDANT BOWL', 'MAKE.FUN', 'COPPERFIELD UTD', 'MARLOWE ATH', 'SUDDEN-DEATH DERBY'];

/** The boards along the far touchline: adverts in play, GOAL! after a goal. */
function drawLedStrip(ctx, match) {
  const y = STADIUM_BAND_HEIGHT;
  // A live goal, a fading flash, or a posed goal frame all light the boards.
  const flashing = match.phase === 'goal' || match.flash > 0 || match.ledGoal;
  ctx.fillStyle = flashing ? '#ffd23e' : '#0d3b2e';
  ctx.fillRect(0, y, CANVAS_WIDTH, LED_STRIP_HEIGHT);
  ctx.fillStyle = flashing ? '#1a1206' : '#e8f5ef';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (flashing) {
    const on = Math.floor(match.elapsed * 6) % 2 === 0;
    if (on) ctx.fillText('★  GOAL!  ★  GOAL!  ★  GOAL!  ★', CANVAS_WIDTH / 2, y + LED_STRIP_HEIGHT / 2 + 1);
    return;
  }
  // Five boards across the touchline, alternating messages and team colours.
  const boardWidth = CANVAS_WIDTH / 5;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#0d3b2e' : '#123f33';
    ctx.fillRect(i * boardWidth, y, boardWidth, LED_STRIP_HEIGHT);
    ctx.fillStyle = i % 2 === 0 ? '#9fd8cf' : '#ffc46b';
    ctx.fillText(LED_MESSAGES[i], i * boardWidth + boardWidth / 2, y + LED_STRIP_HEIGHT / 2 + 1);
  }
  ctx.fillStyle = COLORS.floodlight;
  ctx.fillRect(0, y + LED_STRIP_HEIGHT - 2, CANVAS_WIDTH, 2);
}

/** The dark stand walls flanking the pitch, left and right of the goals. */
export function drawSideWalls(ctx) {
  ctx.fillStyle = '#0d3b2e';
  ctx.fillRect(0, PITCH.top, PITCH.left - 8, PITCH.bottom - PITCH.top);
  ctx.fillRect(PITCH.right + 8, PITCH.top, CANVAS_WIDTH - PITCH.right - 8, PITCH.bottom - PITCH.top);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(0, PITCH.top, 10, PITCH.bottom - PITCH.top);
  ctx.fillRect(CANVAS_WIDTH - 10, PITCH.top, 10, PITCH.bottom - PITCH.top);
}
