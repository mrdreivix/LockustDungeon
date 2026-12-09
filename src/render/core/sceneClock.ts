/**
 * The clock every scene animates with: seconds since the page opened. `SceneCanvas` passes it
 * to `draw` as `t`, and a screen that starts a reaction (the player taps the fire) notes the
 * moment with `sceneTime()`, so the scene can tell how long ago that was.
 */
export function sceneTime(): number {
  return sceneTimeAt(performance.now());
}

/** Scene time of a `performance.now()` or animation-frame timestamp (milliseconds). */
export function sceneTimeAt(milliseconds: number): number {
  return milliseconds / 1000;
}
