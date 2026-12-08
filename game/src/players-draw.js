// players-draw.js — the players, one job: draw 2.5D cel-shaded footballers.
// One distinct pose per role and moment: a shooting swing, a sprint lean, a
// pressing crouch, a sliding tackle kicking up grass, a keeper at full stretch,
// a knee-slide celebration, head-in-hands disappointment. No two players share
// a bitmap: every figure is drawn from its own joints, and every shadow is
// glued to its boots.

import { FIGURE_HEIGHT } from './config.js';

/** Draw one player: shadow glued to the boots, then the figure in its pose. */
export function drawPlayerFigure(ctx, player, team, time) {
  const x = player.x;
  const y = player.y;
  const facing = player.facing || 1;
  const isKeeper = player.role === 'GK';
  const shirt = isKeeper ? team.keeperShirt : team.shirt;
  const shorts = isKeeper ? '#2b2b12' : team.shorts;
  const socks = isKeeper ? '#f2e14c' : team.socks;

  // Shadow, glued to the boots: wider when the figure is stretched out.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  const shadowRx = player.pose === 'dive' || player.pose === 'slide' ? 36 : 24;
  ctx.ellipse(x, y + 3, shadowRx, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  if (player.pose === 'dive') {
    // The keeper at full stretch: the whole figure rotates to horizontal,
    // arms reaching toward the ball, legs trailing.
    ctx.rotate(facing * 1.25);
  } else {
    ctx.scale(facing, 1);
    const lean = player.pose === 'run' ? 0.2 : player.pose === 'press' ? 0.14 : 0;
    ctx.rotate(lean);
  }
  const pose = player.pose === 'dive' ? 'stretch' : player.pose;
  const joints = poseJoints(pose, time + player.slot * 1.3);
  drawFigure(ctx, joints, { shirt, shorts, socks, hair: player.hair, keeper: isKeeper });
  ctx.restore();

  // Shirt number, drawn upright in world space — never mirrored by facing.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.slot + 1), x + facing * 2, y - 70);

  // The controlled player: a bright ring at the boots and an arrow overhead.
  if (player.isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 32, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x, y - FIGURE_HEIGHT - 16);
    ctx.lineTo(x - 7, y - FIGURE_HEIGHT - 6);
    ctx.lineTo(x + 7, y - FIGURE_HEIGHT - 6);
    ctx.closePath();
    ctx.fill();
  }
}

/** A thick rounded line: the limb primitive every pose is built from. */
function seg(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Joint positions for a pose, facing right, feet at (0, 0), up is negative y.
 * phase drives the run cycle so a sprint reads as motion, not a statue.
 */
function poseJoints(pose, time) {
  const p = Math.sin(time * 9);
  switch (pose) {
    case 'run':
      return {
        hip: [0, -52], shoulder: [2, -86], head: [5, -97],
        feet: [[16 + p * 3, -2], [-18 - p * 3, -10]], knees: [[12, -30], [-14, -30]],
        hands: [[18, -70], [-16, -66]], elbows: [[10, -78], [-8, -76]],
      };
    case 'jog':
      return {
        hip: [0, -52], shoulder: [0, -86], head: [2, -97],
        feet: [[-12, -4], [12, -2]], knees: [[-10, -28], [10, -28]],
        hands: [[-14, -62], [14, -62]], elbows: [[-11, -72], [11, -72]],
      };
    case 'press':
      return {
        hip: [0, -44], shoulder: [3, -76], head: [5, -87],
        feet: [[-10, 0], [10, 0]], knees: [[-14, -20], [14, -20]],
        hands: [[20, -58], [16, -50]], elbows: [[14, -68], [12, -62]],
      };
    case 'shoot':
      return {
        hip: [0, -52], shoulder: [2, -86], head: [4, -97],
        feet: [[6, 0], [-26, -16]], knees: [[8, -26], [-14, -32]],
        hands: [[-18, -72], [20, -74]], elbows: [[-14, -80], [16, -80]],
      };
    case 'pass':
      return {
        hip: [0, -52], shoulder: [2, -86], head: [4, -97],
        feet: [[6, 0], [-18, -8]], knees: [[8, -26], [-12, -30]],
        hands: [[-14, -70], [16, -72]], elbows: [[-11, -78], [13, -78]],
      };
    case 'slide':
      return {
        hip: [-6, -30], shoulder: [-20, -50], head: [-24, -60],
        feet: [[28, -2], [22, -12]], knees: [[10, -16], [6, -24]],
        hands: [[-28, -4], [-32, -58]], elbows: [[-26, -28], [-28, -52]],
      };
    case 'stretch':
      return {
        hip: [0, -52], shoulder: [0, -86], head: [2, -97],
        feet: [[-4, -2], [4, -2]], knees: [[-4, -26], [4, -26]],
        hands: [[8, -108], [16, -106]], elbows: [[4, -96], [10, -94]],
      };
    case 'celebrate':
      return {
        hip: [0, -40], shoulder: [2, -74], head: [4, -85],
        feet: [[12, 0], [-20, -8]], knees: [[10, -22], [-10, -2]],
        hands: [[-8, -104], [12, -106]], elbows: [[-6, -88], [10, -88]],
      };
    case 'disappointed':
      return {
        hip: [0, -52], shoulder: [0, -86], head: [1, -94],
        feet: [[-8, 0], [8, 0]], knees: [[-8, -26], [8, -26]],
        hands: [[-6, -98], [6, -98]], elbows: [[-18, -82], [18, -82]],
      };
    default: // idle
      return {
        hip: [0, -52], shoulder: [0, -86], head: [2, -97],
        feet: [[-8, 0], [8, 0]], knees: [[-8, -26], [8, -26]],
        hands: [[-13, -56], [13, -56]], elbows: [[-11, -72], [11, -72]],
      };
  }
}

/** Draw the figure from its joints: legs, torso with cel shade, arms, head. */
function drawFigure(ctx, j, style) {
  const [hipX, hipY] = j.hip;
  const [shX, shY] = j.shoulder;
  const [headX, headY] = j.head;
  // Back leg, then back arm, so the torso covers their roots.
  seg(ctx, hipX, hipY, j.knees[1][0], j.knees[1][1], 9, style.socks);
  seg(ctx, j.knees[1][0], j.knees[1][1], j.feet[1][0], j.feet[1][1], 9, style.socks);
  seg(ctx, shX, shY, j.elbows[1][0], j.elbows[1][1], 8, style.shirt);
  seg(ctx, j.elbows[1][0], j.elbows[1][1], j.hands[1][0], j.hands[1][1], 7, style.keeper ? '#ffffff' : '#e8b98a');
  // Shorts.
  ctx.fillStyle = style.shorts;
  ctx.beginPath();
  ctx.ellipse(hipX, hipY + 2, 17, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Torso: cel-shaded — a dark edge on the shaded side, a bright rim light.
  seg(ctx, hipX, hipY - 4, shX, shY + 2, 30, style.shirt);
  seg(ctx, hipX - 5, hipY - 4, shX - 5, shY + 2, 12, 'rgba(0, 0, 0, 0.18)');
  seg(ctx, hipX + 11, hipY - 2, shX + 11, shY, 3, 'rgba(255, 255, 255, 0.4)');
  seg(ctx, hipX, hipY, j.knees[0][0], j.knees[0][1], 9, style.socks);
  seg(ctx, j.knees[0][0], j.knees[0][1], j.feet[0][0], j.feet[0][1], 9, style.socks);
  seg(ctx, shX, shY, j.elbows[0][0], j.elbows[0][1], 8, style.shirt);
  seg(ctx, j.elbows[0][0], j.elbows[0][1], j.hands[0][0], j.hands[0][1], 7, style.keeper ? '#ffffff' : '#e8b98a');
  // Boots: dark caps on both feet.
  disc(ctx, j.feet[0][0] + 2, j.feet[0][1] - 2, 5.5, '#20242a');
  disc(ctx, j.feet[1][0] + 2, j.feet[1][1] - 2, 5.5, '#20242a');
  // Head: skin, then a hair cap.
  disc(ctx, headX, headY, 10, '#e8b98a');
  ctx.fillStyle = style.hair;
  ctx.beginPath();
  ctx.arc(headX, headY - 2, 10, Math.PI, 0);
  ctx.fill();
}
