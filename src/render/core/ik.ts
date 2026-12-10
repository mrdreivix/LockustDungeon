import type { Point } from './paint';

/**
 * Where the elbow goes when a two-part limb (`upper` from the shoulder to the elbow, `lower`
 * from the elbow to the wrist) reaches from `shoulder` to `wrist`. Of the two elbows that fit,
 * the one on the side of `pole` (a direction, e.g. "down and outwards"). A wrist out of reach
 * leaves the limb straight towards it; one too close folds the limb as far as it goes.
 */
export function elbowFor(
  shoulder: Point,
  wrist: Point,
  upper: number,
  lower: number,
  pole: Point,
): Point {
  const [sx, sy] = shoulder;
  let dx = wrist[0] - sx;
  let dy = wrist[1] - sy;
  let d = Math.hypot(dx, dy);
  if (d < 1e-6) {
    // wrist on the shoulder: any direction will do, the pole decides
    dx = -pole[1];
    dy = pole[0];
    d = 1e-6;
  }
  const ux = dx / Math.hypot(dx, dy);
  const uy = dy / Math.hypot(dx, dy);
  const reach = Math.min(Math.max(d, Math.abs(upper - lower) + 1e-9), upper + lower - 1e-9);
  // distance from the shoulder along the reach, and how far the elbow stands off it
  const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const off = Math.sqrt(Math.max(0, upper * upper - along * along));
  // the side of the pole, measured square to the reach
  let px = pole[0] - (pole[0] * ux + pole[1] * uy) * ux;
  let py = pole[1] - (pole[0] * ux + pole[1] * uy) * uy;
  const pl = Math.hypot(px, py);
  if (pl < 1e-6) {
    px = -uy;
    py = ux;
  } else {
    px /= pl;
    py /= pl;
  }
  return [sx + ux * along + px * off, sy + uy * along + py * off];
}
