import { box, circle, fill, OUTLINE, shape, sparkle, stroke, type Ctx } from '../core/paint';

/*
 * Small props drawn over the painted rooms: books and the padlock that marks closed places.
 */

/**
 * A book held open towards the reader, seen from the front: the two covers fan out from the
 * spine and the pages show above them. (x, y) is the bottom of the spine.
 */
export function heldBook(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  cover: string,
): void {
  const half = width / 2;
  const top = y - height;
  ctx.save();
  shape(
    ctx,
    () => {
      ctx.moveTo(x - half + 4, top);
      ctx.quadraticCurveTo(x - half / 2, top - 9, x, top - 3);
      ctx.quadraticCurveTo(x + half / 2, top - 9, x + half - 4, top);
      ctx.lineTo(x + half - 4, top + 8);
      ctx.lineTo(x - half + 4, top + 8);
      ctx.closePath();
    },
    '#FFF4DC',
    3,
  );
  for (const side of [-1, 1]) {
    shape(
      ctx,
      () => {
        ctx.moveTo(x, top + 3);
        ctx.lineTo(x + side * half, top);
        ctx.lineTo(x + side * half, y - 3);
        ctx.lineTo(x, y);
        ctx.closePath();
      },
      cover,
      4,
    );
  }
  ctx.beginPath();
  ctx.moveTo(x, top + 3);
  ctx.lineTo(x, y);
  stroke(ctx, OUTLINE, 3);
  sparkle(ctx, x + half * 0.5, y - height * 0.5, Math.min(half, height) * 0.3, 0, '#FFD46B');
  ctx.restore();
}

/** A closed book lying flat, its pages towards us; (x, y) is the middle of its bottom edge. */
export function lyingBook(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  thickness: number,
  cover: string,
): void {
  const half = width / 2;
  const top = y - thickness;
  ctx.save();
  shape(
    ctx,
    () => {
      ctx.moveTo(x - half + 7, top - 8);
      ctx.lineTo(x + half + 5, top - 8);
      ctx.lineTo(x + half, top);
      ctx.lineTo(x - half, top);
      ctx.closePath();
    },
    cover,
    3.5,
  );
  box(ctx, x - half, top, width, thickness, 3, cover, 3.5);
  box(ctx, x - half + 6, top + 2, width - 8, thickness - 4, 1.5, '#FFF4DC', 0);
  ctx.beginPath();
  ctx.moveTo(x + half * 0.35, top + thickness - 2);
  ctx.lineTo(x + half * 0.35, y + 9);
  ctx.lineTo(x + half * 0.35 + 3, y + 6);
  ctx.lineTo(x + half * 0.35 + 6, y + 9);
  ctx.lineTo(x + half * 0.35 + 6, top + thickness - 2);
  fill(ctx, '#E5484D');
  ctx.restore();
}

/** Golden padlock centred on (x, y) — marks places that are not open yet. */
export function padlock(ctx: Ctx, x: number, y: number, scale = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.arc(0, -8, 11, Math.PI, 0);
  ctx.lineCap = 'round';
  stroke(ctx, OUTLINE, 8);
  stroke(ctx, '#FFC93C', 4);
  box(ctx, -18, -8, 36, 30, 7, '#FFC93C', 3.5);
  circle(ctx, 0, 3, 4.5);
  fill(ctx, OUTLINE);
  ctx.fillRect(-1.6, 3, 3.2, 10);
  ctx.restore();
}
