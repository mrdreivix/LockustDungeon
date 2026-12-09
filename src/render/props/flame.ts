import { clamp } from '../core/math';
import type { Ctx } from '../core/paint';

/**
 * A tongue of flame from its base up to a pointed tip: pale yellow at the root, orange higher
 * up, gone at the top. It is added as light, so over a painted fire it reads as the fire
 * growing rather than as a sticker on top of it.
 */
export function flameTongue(
  ctx: Ctx,
  x: number,
  baseY: number,
  width: number,
  height: number,
  lean: number,
  alpha: number,
): void {
  if (alpha <= 0 || height <= 0 || width <= 0) return;
  const half = width / 2;
  const tipX = x + lean;
  const tipY = baseY - height;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha *= clamp(alpha);
  ctx.beginPath();
  ctx.moveTo(x - half, baseY);
  ctx.bezierCurveTo(
    x - half * 1.15,
    baseY - height * 0.45,
    tipX - half * 0.35,
    tipY + height * 0.3,
    tipX,
    tipY,
  );
  ctx.bezierCurveTo(
    tipX + half * 0.35,
    tipY + height * 0.3,
    x + half * 1.15,
    baseY - height * 0.45,
    x + half,
    baseY,
  );
  ctx.quadraticCurveTo(x, baseY + half * 0.7, x - half, baseY);
  const gradient = ctx.createLinearGradient(0, baseY, 0, tipY);
  // soft at the root too, so the tongue grows out of the fire instead of standing on a line
  gradient.addColorStop(0, 'rgba(255,238,160,0.3)');
  gradient.addColorStop(0.2, 'rgba(255,236,150,0.9)');
  gradient.addColorStop(0.5, 'rgba(255,168,72,0.65)');
  gradient.addColorStop(1, 'rgba(255,96,40,0)');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.restore();
}
