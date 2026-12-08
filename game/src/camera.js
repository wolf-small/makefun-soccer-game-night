// camera.js — the one camera matrix, one job: frame the whole match.
// Every frame — cover, press, shot, full time — shares this single matrix, so
// the background, the crowd and the pitch always zoom together and the two
// goals can never be cropped out of a shot. No per-shot zoom, no perspective
// break: the shots differ by game state and crowd state, never by camera.

/** The camera for a frame: scale 1, no pan — the whole pitch always fits. */
export function cameraFor(shotName) {
  void shotName;
  return { scale: 1, tx: 0, ty: 0 };
}

/** Apply the camera to a context before drawing the world. */
export function applyCamera(ctx, camera) {
  ctx.setTransform(camera.scale, 0, 0, camera.scale, camera.tx, camera.ty);
}

/** Back to plain screen space, for the scoreboard and the HUD. */
export function resetCamera(ctx) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
