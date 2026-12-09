import { clamp } from '../core/math';
import { ellipse, fill, OUTLINE, stroke, type Ctx } from '../core/paint';

/*
 * Little floating things the salon puffs out when something is pointed at: hearts, music
 * notes and letters. All are stickers in the game's style — a fill with the dark outline.
 */

/** A heart centred on (x, y), `size` wide. */
export function heart(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  alpha: number,
  color = '#FF7FA8',
): void {
  if (alpha <= 0 || size <= 0) return;
  const s = size / 2;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.95);
  ctx.bezierCurveTo(-s * 0.15, s * 0.75, -s * 1.05, s * 0.25, -s, -s * 0.25);
  ctx.bezierCurveTo(-s * 0.95, -s * 0.85, -s * 0.2, -s, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.2, -s, s * 0.95, -s * 0.85, s, -s * 0.25);
  ctx.bezierCurveTo(s * 1.05, s * 0.25, s * 0.15, s * 0.75, 0, s * 0.95);
  ctx.closePath();
  fill(ctx, color);
  ctx.lineJoin = 'round';
  stroke(ctx, OUTLINE, Math.max(0.8, size * 0.1));
  ellipse(ctx, -s * 0.48, -s * 0.38, s * 0.22, s * 0.13, -0.7);
  fill(ctx, 'rgba(255,255,255,0.75)');
  ctx.restore();
}

/** An eighth note standing on (x, y), `size` tall: dark with a cream halo, so it shows anywhere. */
export function musicNote(
  ctx: Ctx,
  x: number,
  y: number,
  size: number,
  rotation: number,
  alpha: number,
): void {
  if (alpha <= 0 || size <= 0) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.translate(x, y);
  ctx.rotate(rotation);
  const path = () => {
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.3, size * 0.22, -0.35, 0, Math.PI * 2);
    ctx.moveTo(size * 0.26, -size * 0.06);
    ctx.lineTo(size * 0.26, -size);
    ctx.quadraticCurveTo(size * 0.32, -size * 0.7, size * 0.62, -size * 0.55);
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  path();
  stroke(ctx, 'rgba(255,243,214,0.95)', size * 0.34);
  path();
  stroke(ctx, OUTLINE, size * 0.12);
  ellipse(ctx, 0, 0, size * 0.3, size * 0.22, -0.35);
  fill(ctx, OUTLINE);
  ctx.restore();
}

/** A letter or sign, cream with the dark outline, centred on (x, y). */
export function glyph(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  rotation: number,
  alpha: number,
  color = '#FFE7A8',
): void {
  if (alpha <= 0 || size <= 0) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha);
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.font = `700 ${size}px Poppins, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.24;
  ctx.strokeStyle = OUTLINE;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
