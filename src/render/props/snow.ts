import { hash01, hashRange, loopPhase, TAU } from '../core/math';
import { circle, fill, type Ctx } from '../core/paint';

/** Gently falling snow that fades in and out, so the loop never pops. */
export function snow(
  ctx: Ctx,
  x0: number,
  y0: number,
  w: number,
  h: number,
  t: number,
  count: number,
  seed: number,
  size = 3,
  alpha = 0.95,
): void {
  for (let i = 0; i < count; i++) {
    const s = seed * 1000 + i;
    const k = loopPhase(t, 1, hash01(s));
    const x = x0 + hash01(s + 1) * w + Math.sin(TAU * (k + hash01(s + 2))) * 7;
    const y = y0 + hash01(s + 3) * h * 0.72 + k * h * 0.3;
    circle(ctx, x, y, size * hashRange(s + 4, 0.55, 1.05));
    fill(ctx, `rgba(255,255,255,${alpha * Math.sin(Math.PI * k)})`);
  }
}
