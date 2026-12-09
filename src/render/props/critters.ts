import { clamp, TAU } from '../core/math';
import { addGlow, dot, ellipse, fill, OUTLINE, stroke, type Ctx } from '../core/paint';

/*
 * Small visitors of the salon: a mouse that peeks out from under the armchair, a butterfly
 * that lives in the big plant, birds in the winter sky and fireflies around the lantern.
 */

export interface MousePose {
  /** 0 open … 1 shut. */
  readonly blink: number;
  /** −1 … 1: the nose twitching up and down. */
  readonly sniff: number;
  /** −1 … 1: the ears flicking. */
  readonly ears: number;
  /** −1 … 1: the face turned left or right. */
  readonly turn: number;
}

/** A mouse looking at the player, its chin at (x, y); only the head and the front paws show. */
export function mouse(ctx: Ctx, x: number, y: number, scale: number, pose: MousePose): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const face = pose.turn * 2.2;
  ctx.lineJoin = 'round';
  for (const side of [-1, 1]) {
    const tilt = side * (0.25 + 0.12 * pose.ears);
    ctx.save();
    ctx.translate(side * 8.2 + face * 0.4, -15.5);
    ctx.rotate(tilt);
    ellipse(ctx, 0, 0, 6.6, 6.2);
    fill(ctx, '#B7B0C7');
    stroke(ctx, OUTLINE, 1.5);
    ellipse(ctx, 0, 0.4, 4, 3.8);
    fill(ctx, '#F6B3C8');
    ctx.restore();
  }
  ellipse(ctx, face * 0.3, -8.5, 10.4, 8.8);
  fill(ctx, '#C9C3D8');
  stroke(ctx, OUTLINE, 1.6);
  ellipse(ctx, face, -4.6, 5.2, 3.8);
  fill(ctx, '#E6E1EE');
  for (const side of [-1, 1]) {
    const ex = side * 4 + face;
    if (pose.blink > 0.5) {
      ctx.beginPath();
      ctx.moveTo(ex - 1.6, -10.4);
      ctx.quadraticCurveTo(ex, -9.4, ex + 1.6, -10.4);
      ctx.lineCap = 'round';
      stroke(ctx, OUTLINE, 1);
    } else {
      dot(ctx, ex, -10.4, 1.7, OUTLINE);
      dot(ctx, ex - 0.5, -11, 0.55, '#FFFFFF');
    }
    // whiskers
    for (const k of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(face + side * 3.2, -4.8);
      ctx.lineTo(face + side * 11, -5.8 + k * 2.2 + pose.sniff * 0.4);
      stroke(ctx, 'rgba(36,26,63,0.55)', 0.5);
    }
    ellipse(ctx, side * 4.6, -0.4, 2.8, 1.9);
    fill(ctx, '#C9C3D8');
    stroke(ctx, OUTLINE, 1.1);
  }
  dot(ctx, face * 1.15, -5.6 - pose.sniff * 0.5, 1.6, '#FF8FB0');
  ctx.restore();
}

/** A butterfly centred on (x, y); `flap` is the wing beat's angle, `tilt` its heading. */
export function butterfly(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  flap: number,
  tilt: number,
  alpha: number,
): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const open = 0.2 + 0.8 * Math.abs(Math.cos(flap));
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * open, 1);
    ellipse(ctx, size * 0.52, -size * 0.32, size * 0.52, size * 0.4, -0.5);
    fill(ctx, '#FF9EC4');
    stroke(ctx, OUTLINE, size * 0.09);
    ellipse(ctx, size * 0.4, size * 0.3, size * 0.34, size * 0.28, 0.5);
    fill(ctx, '#FFC6DC');
    stroke(ctx, OUTLINE, size * 0.09);
    dot(ctx, size * 0.6, -size * 0.38, size * 0.13, '#FFF2F7');
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.42);
  ctx.lineTo(0, size * 0.45);
  ctx.lineCap = 'round';
  stroke(ctx, OUTLINE, size * 0.2);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.42);
    ctx.quadraticCurveTo(side * size * 0.15, -size * 0.85, side * size * 0.34, -size * 0.92);
    stroke(ctx, OUTLINE, size * 0.06);
  }
  ctx.restore();
}

/** A far-away bird: two curved wings, flapping with `flap` (an angle). */
export function bird(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  flap: number,
  alpha: number,
): void {
  if (alpha <= 0) return;
  const lift = size * 0.55 * Math.sin(flap);
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.beginPath();
  ctx.moveTo(x - size, y - lift);
  ctx.quadraticCurveTo(x - size * 0.45, y - size * 0.5 - lift * 0.3, x, y);
  ctx.quadraticCurveTo(x + size * 0.45, y - size * 0.5 - lift * 0.3, x + size, y - lift);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  stroke(ctx, '#4B5068', Math.max(1, size * 0.22));
  ctx.restore();
}

/** A firefly: a dark little bug with a glowing tail, so it shows even next to a lamp. */
export function firefly(ctx: Ctx, x: number, y: number, alpha: number): void {
  if (alpha <= 0) return;
  addGlow(ctx, x, y + 1.5, 16, '#D8FF6A', 0.8 * alpha);
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ellipse(ctx, x, y - 1.6, 1.9, 1.5);
  fill(ctx, OUTLINE);
  ellipse(ctx, x, y + 1.4, 2.3, 2.6);
  fill(ctx, '#F2FF9C');
  stroke(ctx, 'rgba(36,26,63,0.6)', 0.7);
  ctx.restore();
}

/** Where a firefly is on its loop around (cx, cy): a wobbly ellipse, different for each `seed`. */
export function fireflyPath(
  cx: number,
  cy: number,
  radius: number,
  t: number,
  seed: number,
): readonly [number, number] {
  const a = (t * (0.55 + 0.15 * seed)) % 1;
  const angle = TAU * a + seed * 2.1;
  return [
    cx + Math.cos(angle) * radius * (0.8 + 0.2 * Math.sin(3 * angle + seed)),
    cy + Math.sin(angle) * radius * 0.55 + Math.sin(2 * angle + seed) * 6,
  ];
}
