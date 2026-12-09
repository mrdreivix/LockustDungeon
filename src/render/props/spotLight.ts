import { bump, loopPhase, wave } from '../core/math';
import { addGlow, sparkle, type Ctx, type Point } from '../core/paint';

/** A warm light over something in a room the player points at, with twinkles on it. */
export interface SpotLight {
  readonly center: Point;
  readonly radius: number;
  /** Where the twinkles come and go. */
  readonly sparkles: readonly Point[];
  /** Big twinkles and a brighter light (for things that fill a good part of the room). */
  readonly large?: boolean;
}

const SMALL = { light: 0.3, twinkleGlow: 26, twinkle: 12, grow: 9 } as const;
const LARGE = { light: 0.34, twinkleGlow: 30, twinkle: 14, grow: 10 } as const;

/** The light breathes softly; the twinkles take turns, each growing as it fades in and out. */
export function drawSpotLight(ctx: Ctx, t: number, light: SpotLight): void {
  const size = light.large ? LARGE : SMALL;
  const [x, y] = light.center;
  addGlow(ctx, x, y, light.radius, '#FFE3A0', size.light + 0.08 * wave(t, 1));
  light.sparkles.forEach(([sx, sy], i) => {
    const k = loopPhase(t, 1, i / light.sparkles.length);
    const alpha = bump(k, 0, 1);
    addGlow(ctx, sx, sy, size.twinkleGlow, '#FFF1B0', 0.5 * alpha);
    sparkle(ctx, sx, sy, size.twinkle + size.grow * k, 0.6 * k, '#FFF6C8', alpha);
  });
}
