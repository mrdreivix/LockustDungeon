import type { Ctx } from './paint';

/**
 * A picture drawn in its own fixed coordinate space (`width` × `height`).
 * `SceneCanvas` scales it to the screen; the scene never knows the real pixel size.
 */
export interface Scene<Props> {
  readonly width: number;
  readonly height: number;
  /** Draws one frame. `t` is the time in seconds, used only for ambient animation. */
  draw(ctx: Ctx, t: number, props: Props): void;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
