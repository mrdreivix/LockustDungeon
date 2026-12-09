import { ellipse, fill, OUTLINE, stroke, type Ctx } from '../core/paint';

/** The sprout's leaves: light at the tips, deeper green at the stem. */
const LEAF = ['#9EFF8A', '#45C45E'] as const;

/** The two-leaf sprout that grows in the salon's flower pot, standing on (x, y). */
export function drawSproutAt(ctx: Ctx, x: number, y: number, scale: number, sway = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(sway * 0.7);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.bezierCurveTo(0, -13.4, -1.7, -21.8, 0, -28.6);
  stroke(ctx, OUTLINE, 4.6);
  ctx.translate(0, -28.6);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 0.84, 2.5);
    ctx.bezierCurveTo(side * 13.4, -9.2, side * 31.9, -6.7, side * 33.6, 3.4);
    ctx.bezierCurveTo(side * 35.3, 13.4, side * 15.1, 15.1, side * 0.84, 4.2);
    ctx.closePath();
    const leaf = ctx.createLinearGradient(side * 34, -8, side * 2, 15);
    leaf.addColorStop(0, LEAF[0]);
    leaf.addColorStop(1, LEAF[1]);
    fill(ctx, leaf);
    stroke(ctx, OUTLINE, 3.5);
    ellipse(ctx, side * 20.2, 0, 5, 2.1, side * -0.26);
    fill(ctx, 'rgba(255,255,255,0.6)');
  }
  ctx.restore();
}
