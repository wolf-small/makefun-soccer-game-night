// physics.js — the ball, one job: move it like a ball.
// Rolling friction, touchline bounces, goal-mouth detection, and the arc of a
// shot that rises off the turf and falls back (z is height above the pitch).

import { BALL_PHYSICS, GOAL_MOUTH_HALF, PITCH, PITCH_CENTER_Y } from './config.js';

/** A ball at rest on the centre spot. */
export function createBall() {
  return {
    x: (PITCH.left + PITCH.right) / 2,
    y: PITCH_CENTER_Y,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    curve: 0, // lateral acceleration left on a curled shot, decays to zero
    owner: null, // the player dribbling it, or null when loose
    lastTouch: null,
    trail: [], // recent positions, for the motion streak the render draws
  };
}

/** Put the ball back on the centre spot, still. */
export function resetBall(ball) {
  const fresh = createBall();
  Object.assign(ball, fresh);
  ball.trail.length = 0;
}

function recordTrail(ball) {
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();
}

/**
 * Step the ball one frame. Returns 'goal-home' | 'goal-away' when it crossed
 * a goal line inside the mouth, else null. A ball its owner dribbles is glued
 * to the owner's feet by players.js, not stepped here.
 */
export function stepBall(ball, dt) {
  if (ball.owner) return null;

  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 0) {
    const keep = Math.pow(BALL_PHYSICS.friction, dt);
    ball.vx *= keep;
    ball.vy *= keep;
    if (speed < 12) {
      ball.vx = 0;
      ball.vy = 0;
    }
  }

  // A curled shot bends while it flies, then straightens out.
  if (ball.curve !== 0 && ball.z > 0) {
    const sideX = 0;
    const sideY = ball.curve * dt;
    ball.vy += sideY;
    ball.vx += sideX;
    ball.curve *= Math.pow(0.25, dt);
    if (Math.abs(ball.curve) < 4) ball.curve = 0;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Height: a shot rises, gravity brings it back, it bounces softly once.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= BALL_PHYSICS.gravity * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = ball.vz < -260 ? -ball.vz * 0.35 : 0;
    }
  }

  recordTrail(ball);

  // Touchlines: the ball bounces back into play.
  if (ball.y < PITCH.top + 6) {
    ball.y = PITCH.top + 6;
    ball.vy = Math.abs(ball.vy) * BALL_PHYSICS.wallBounce;
  }
  if (ball.y > PITCH.bottom - 6) {
    ball.y = PITCH.bottom - 6;
    ball.vy = -Math.abs(ball.vy) * BALL_PHYSICS.wallBounce;
  }

  // Goal lines: inside the mouth the ball flies on into the net and it is a
  // goal once it is a few pixels past the line; outside the mouth the end
  // wall bounces it back. (Never clamp a ball inside the mouth back to the
  // line, or it could never reach the net; and never wait for the full net
  // depth, or a slow ball could stop inside the net with no goal.)
  const inMouth = Math.abs(ball.y - PITCH_CENTER_Y) < GOAL_MOUTH_HALF;
  if (ball.x < PITCH.left) {
    if (inMouth) {
      if (ball.x < PITCH.left - 4) return 'goal-away';
    } else {
      ball.x = PITCH.left;
      ball.vx = Math.abs(ball.vx) * BALL_PHYSICS.wallBounce;
    }
  }
  if (ball.x > PITCH.right) {
    if (inMouth) {
      if (ball.x > PITCH.right + 4) return 'goal-home';
    } else {
      ball.x = PITCH.right;
      ball.vx = -Math.abs(ball.vx) * BALL_PHYSICS.wallBounce;
    }
  }
  return null;
}

/** Distance between two pitch points. */
export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Kick the ball from (x, y) toward (tx, ty) at a speed, with optional lift and curve. */
export function kickBall(ball, fromX, fromY, toX, toY, speed, lift = 0, curve = 0) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = lift;
  ball.curve = curve;
  ball.trail.length = 0;
}
