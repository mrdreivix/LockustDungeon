import { clamp, wave } from '../core/math';
import { addGlow, type Ctx, type Point } from '../core/paint';
import type { Picture } from '../core/picture';
import type { Rect } from '../core/scene';
import { snow } from '../props/snow';

/*
 * A window painted into a room's picture follows the sky outside. The room's painting shows
 * the winter night; for the day, a painting of the same window in daylight — only its glass,
 * transparent elsewhere — is laid over it, fading in at dawn and out at dusk, with a pink glow
 * in between. Snow falls behind the glass, and by day light spills into the room.
 */

export interface PaintedWindow {
  /** The glass in daylight, and the part of the scene it covers. */
  readonly day: Picture;
  readonly dayRect: Rect;
  /** The panes of glass, measured on the painting (whatever covers the glass is cut out). */
  readonly glass: readonly (readonly Point[])[];
  /** The painted moon, which glows at night. */
  readonly moon?: { readonly at: Point; readonly radius: number };
  /** Middle of the glass, where daylight spills into the room from, and how far it reaches. */
  readonly light: { readonly at: Point; readonly radius: number };
  /** Snowflakes behind the glass. */
  readonly snow: { readonly count: number; readonly seed: number; readonly size: number };
}

/** A plain winter sky for the moment before the day painting has loaded. */
const DAY_SKY = '#D5E8F6';

/**
 * The window for the sky of the moment: `daylight` 0 is night, 1 is day. `behindGlass` draws
 * more behind the glass (clipped to it), told how light it is.
 */
export function drawPaintedWindow(
  ctx: Ctx,
  t: number,
  painted: PaintedWindow,
  daylight: number,
  behindGlass?: (day: number) => void,
): void {
  const day = clamp(daylight);
  const night = 1 - day;
  const { x, y, width, height } = painted.dayRect;
  if (day > 0) {
    ctx.save();
    ctx.globalAlpha = day;
    if (painted.day.ready) {
      painted.day.draw(ctx, x, y, width, height);
    } else {
      clipToGlass(ctx, painted);
      ctx.fillStyle = DAY_SKY;
      ctx.fillRect(x, y, width, height);
    }
    ctx.restore();
  }
  if (painted.moon && night > 0) {
    const { at, radius } = painted.moon;
    addGlow(ctx, ...at, radius, '#DDE6FF', (0.1 + 0.04 * wave(t, 0.5)) * night);
  }

  ctx.save();
  clipToGlass(ctx, painted);
  drawDawnGlow(ctx, painted.dayRect, day);
  const { count, seed, size } = painted.snow;
  snow(ctx, x, y - 4, width, height + 4, t, count, seed, size, 0.85 - 0.3 * day);
  behindGlass?.(day);
  ctx.restore();

  if (day > 0) addGlow(ctx, ...painted.light.at, painted.light.radius, '#EEF5FF', 0.1 * day);
}

function clipToGlass(ctx: Ctx, painted: PaintedWindow): void {
  ctx.beginPath();
  for (const pane of painted.glass) {
    pane.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
  }
  ctx.clip();
}

/** At dawn and dusk the sky blushes: strongest halfway between night and day. */
function drawDawnGlow(ctx: Ctx, { x, y, width, height }: Rect, day: number): void {
  const glow = clamp(1 - Math.abs(2 * day - 1));
  if (glow <= 0) return;
  const gradient = ctx.createLinearGradient(0, y, 0, y + height);
  gradient.addColorStop(0, `rgba(250,110,120,${0.5 * glow})`);
  gradient.addColorStop(0.5, `rgba(255,160,110,${0.45 * glow})`);
  gradient.addColorStop(1, `rgba(255,206,140,${0.28 * glow})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, width, height);
}
