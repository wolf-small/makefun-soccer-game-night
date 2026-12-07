// input.js — keyboard + mouse, one job: tell the match what the player did.
// The match polls this each frame; presses are consumed once.

import { KEYS } from './config.js';

/** A fresh input state bound to a canvas. */
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let anyGesture = false;

  function codeOf(event) {
    return event.code;
  }

  function onKeyDown(event) {
    const code = codeOf(event);
    if (Object.values(KEYS).flat().includes(code)) event.preventDefault();
    if (!event.repeat) pressed.add(code);
    held.add(code);
    anyGesture = true;
  }

  function onKeyUp(event) {
    held.delete(codeOf(event));
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function onMouseMove(event) {
    const point = canvasPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
  }

  function onMouseDown(event) {
    const point = canvasPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.clicked = true;
    mouse.clickX = point.x;
    mouse.clickY = point.y;
    anyGesture = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    /** True while any of the given codes is held down. */
    isHeld(codes) {
      return codes.some((code) => held.has(code));
    },

    /** True once for the frame after the key went down, then cleared. */
    wasPressed(codes) {
      return codes.some((code) => pressed.has(code));
    },

    /** -1 / 0 / 1 movement on one axis from the held keys. */
    axis(negativeCodes, positiveCodes) {
      const negative = negativeCodes.some((code) => held.has(code)) ? 1 : 0;
      const positive = positiveCodes.some((code) => held.has(code)) ? 1 : 0;
      return positive - negative;
    },

    /** The mouse position in canvas pixels. */
    mousePosition() {
      return { x: mouse.x, y: mouse.y };
    },

    /** The last click point, once, then cleared. Null when no click happened. */
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },

    /** True once any key or click has happened (audio may start after this). */
    hasGesture() {
      return anyGesture;
    },

    /** Drop this frame's one-shot presses; call at the end of each frame. */
    endFrame() {
      pressed.clear();
    },
  };
}
