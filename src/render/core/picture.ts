import type { Ctx } from './paint';

/**
 * A painted image used inside a scene (a room background, a prop). It starts downloading as
 * soon as it is created; until it is `ready` the scene paints a stand-in.
 */
export interface Picture {
  readonly ready: boolean;
  /**
   * Draws the image over the rectangle; does nothing while it is still loading. With `bleed`
   * the edge pixels are stretched that far outwards, so a letterboxed picture has no empty bars.
   */
  draw(ctx: Ctx, x: number, y: number, width: number, height: number, bleed?: number): void;
  /**
   * Draws one band of the image, from `top` to `bottom` (fractions of its height), over the
   * rectangle: drawn band by band with small shifts, a picture bends.
   */
  drawBand(
    ctx: Ctx,
    top: number,
    bottom: number,
    x: number,
    y: number,
    width: number,
    height: number,
  ): void;
}

const loadListeners = new Set<() => void>();

/** Calls `listener` whenever a picture finishes loading, so still frames can repaint. */
export function onPictureLoad(listener: () => void): () => void {
  loadListeners.add(listener);
  return () => {
    loadListeners.delete(listener);
  };
}

export function picture(url: string): Picture {
  // Outside the browser (e.g. in tests) there is nothing to load and nothing to draw.
  const image = typeof Image === 'undefined' ? null : new Image();
  if (image) {
    image.decoding = 'async';
    image.addEventListener('load', () => loadListeners.forEach((listener) => listener()));
    image.src = url;
  }
  const isReady = () => image !== null && image.complete && image.naturalWidth > 0;
  return {
    get ready() {
      return isReady();
    },
    draw(ctx, x, y, width, height, bleed = 0) {
      if (!image || !isReady()) return;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, x, y, width, height);
      if (bleed > 0) drawBleed(ctx, image, x, y, width, height, bleed);
    },
    drawBand(ctx, top, bottom, x, y, width, height) {
      if (!image || !isReady()) return;
      const h = image.naturalHeight;
      const sy = top * h;
      const sh = (bottom - top) * h;
      if (sh <= 0) return;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, 0, sy, image.naturalWidth, sh, x, y, width, height);
    },
  };
}

/** Smears the outermost row or column of pixels outwards on every side, corners included. */
function drawBleed(
  ctx: Ctx,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  bleed: number,
): void {
  const w = image.naturalWidth;
  const h = image.naturalHeight;
  const columns = [
    [0, x - bleed, bleed],
    [0, x, width],
    [w - 1, x + width, bleed],
  ] as const;
  const rows = [
    [0, y - bleed, bleed],
    [0, y, height],
    [h - 1, y + height, bleed],
  ] as const;
  for (const [row, [sy, dy, dh]] of rows.entries()) {
    for (const [column, [sx, dx, dw]] of columns.entries()) {
      if (row === 1 && column === 1) continue; // the picture itself
      const sw = column === 1 ? w : 1;
      const sh = row === 1 ? h : 1;
      ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
    }
  }
}
