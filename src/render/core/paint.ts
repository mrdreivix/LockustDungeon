import { rgba } from './color';
import { clamp, TAU } from './math';

export type Ctx = CanvasRenderingContext2D;
export type Paint = string | CanvasGradient | CanvasPattern;
export type Point = readonly [x: number, y: number];

/** Ink used for every outline — the cosy, sticker-like look of the game. */
export const OUTLINE = '#241A3F';

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.01, r), 0, TAU);
}

export function ellipse(
  ctx: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rotation = 0,
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rotation, 0, TAU);
}

export function fill(ctx: Ctx, paint: Paint): void {
  ctx.fillStyle = paint;
  ctx.fill();
}

export function stroke(ctx: Ctx, paint: Paint, width: number): void {
  ctx.strokeStyle = paint;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function dot(ctx: Ctx, x: number, y: number, r: number, paint: Paint): void {
  circle(ctx, x, y, r);
  fill(ctx, paint);
}

/** Applies `transform` (a turn, a stretch…) around `point`: the point itself stays put. */
export function aroundPoint(ctx: Ctx, [x, y]: Point, transform: () => void): void {
  ctx.translate(x, y);
  transform();
  ctx.translate(-x, -y);
}

/** Turns the canvas by `angle` around `point`. */
export function rotateAround(ctx: Ctx, point: Point, angle: number): void {
  aroundPoint(ctx, point, () => ctx.rotate(angle));
}

/** Multiplies the current opacity, so nested fades combine naturally. */
export function fade(ctx: Ctx, alpha: number): void {
  ctx.globalAlpha *= clamp(alpha);
}

/** Traces a path with `path`, fills it and gives it the standard outline. */
export function shape(
  ctx: Ctx,
  path: () => void,
  paint: Paint | null,
  lineWidth = 4,
  outline: Paint = OUTLINE,
): void {
  ctx.beginPath();
  path();
  if (paint) fill(ctx, paint);
  if (lineWidth > 0) {
    ctx.lineJoin = 'round';
    stroke(ctx, outline, lineWidth);
  }
}

/** Outlined rounded rectangle — the basic building block of furniture. */
export function box(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  paint: Paint | null,
  lineWidth = 4,
): void {
  roundRect(ctx, x, y, w, h, r);
  if (paint) fill(ctx, paint);
  if (lineWidth > 0) {
    ctx.lineJoin = 'round';
    stroke(ctx, OUTLINE, lineWidth);
  }
}

/** A thick line with round ends — limbs, handles, stems. */
export function capsule(
  ctx: Ctx,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  radius: number,
  paint: Paint,
): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineCap = 'round';
  stroke(ctx, paint, 2 * Math.max(0.5, radius));
}

/** Soft radial light. */
export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha = 1): void {
  if (alpha <= 0 || r <= 0) return;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, rgba(color, alpha));
  gradient.addColorStop(0.45, rgba(color, alpha * 0.35));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** Additive light: brightens whatever is underneath (lamps, fire, candles). */
export function addGlow(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, x, y, r, color, alpha);
  ctx.restore();
}

/** Darkens the edges of the picture to pull the eye towards the middle. */
export function vignette(
  ctx: Ctx,
  width: number,
  height: number,
  alpha: number,
  cx = width / 2,
  cy = height / 2,
  rgb = '30,12,40',
): void {
  const gradient = ctx.createRadialGradient(
    cx,
    cy,
    Math.min(width, height) * 0.25,
    cx,
    cy,
    Math.max(width, height) * 0.85,
  );
  gradient.addColorStop(0, `rgba(${rgb},0)`);
  gradient.addColorStop(1, `rgba(${rgb},${alpha})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

/** Four-pointed twinkle. */
export function sparkle(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  rotation: number,
  color: string,
  alpha = 1,
): void {
  if (alpha <= 0 || r <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  fade(ctx, alpha);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    ctx.lineTo(Math.cos(angle + Math.PI / 4) * r * 0.22, Math.sin(angle + Math.PI / 4) * r * 0.22);
  }
  ctx.closePath();
  fill(ctx, color);
  ctx.restore();
}
