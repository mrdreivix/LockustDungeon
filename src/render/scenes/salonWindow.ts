import salonWindowDayUrl from '../../assets/rooms/salon-window-day.webp';
import { clamp, hash01, TAU, wave } from '../core/math';
import { addGlow, sparkle, type Ctx, type Point } from '../core/paint';
import { picture } from '../core/picture';
import { bird } from '../props/critters';
import { snow } from '../props/snow';
import { drawPaintedWindow, type PaintedWindow } from './paintedWindow';
import { showPhase, type SpotReaction } from './salonSpots';

/*
 * The salon's window follows the sky outside (`paintedWindow.ts`): by day the glass of
 * `salon-window-day.webp` is laid over the painted night. When the window is pointed at,
 * snow swirls, a shooting star flies by at night and birds by day.
 */

/**
 * The four panes of glass, measured on the painting: where the curtains, the pot on the sill
 * and the desk lamp cover the glass, they are cut out.
 */
const GLASS: readonly (readonly Point[])[] = [
  [
    [524.8, 124.8],
    [507.8, 238.2],
    [508.2, 244.8],
    [525.2, 245.8],
    [621.2, 245.2],
    [621.2, 125.2],
  ],
  [
    [639.2, 124.8],
    [638.2, 126.2],
    [638.2, 245.2],
    [742.2, 245.2],
    [730.8, 124.8],
  ],
  [
    [508.2, 259.8],
    [507.8, 351.2],
    [512.2, 391.2],
    [524.2, 391.8],
    [525.2, 390.8],
    [524.2, 381.2],
    [522.2, 375.2],
    [526.2, 370.8],
    [530.2, 372.2],
    [536.2, 372.2],
    [538.8, 370.8],
    [540.8, 372.8],
    [547.2, 374.2],
    [547.8, 379.2],
    [546.2, 380.2],
    [545.2, 391.2],
    [546.2, 391.8],
    [621.2, 391.2],
    [622.2, 356.2],
    [621.8, 259.8],
  ],
  [
    [638.2, 259.2],
    [637.8, 387.2],
    [638.8, 391.2],
    [676.2, 391.2],
    [684.2, 388.2],
    [696.2, 387.2],
    [704.2, 380.8],
    [709.2, 379.8],
    [709.8, 375.2],
    [714.2, 371.2],
    [719.2, 371.2],
    [721.8, 372.8],
    [723.8, 376.2],
    [723.8, 383.2],
    [731.2, 391.2],
    [734.8, 391.2],
    [736.2, 389.8],
    [744.2, 287.8],
    [743.8, 259.8],
  ],
];

const SALON_WINDOW: PaintedWindow = {
  day: picture(salonWindowDayUrl),
  dayRect: { x: 505, y: 122, width: 242, height: 272 },
  glass: GLASS,
  moon: { at: [700, 170], radius: 70 },
  light: { at: [626, 258], radius: 240 },
  snow: { count: 34, seed: 5, size: 1.8 },
};

/** A shooting star crosses both upper panes (hidden behind the frame in between). */
const STAR_FROM: Point = [728, 134];
const STAR_TO: Point = [540, 228];
/** Night: stars that twinkle when the window is pointed at. Day: glints on the snow. */
const TWINKLES: readonly Point[] = [
  [538, 168],
  [571, 141],
  [603, 196],
  [556, 224],
  [652, 143],
  [676, 214],
  [721, 222],
  [532, 282],
  [600, 300],
  [664, 288],
  [724, 302],
];
const GLINTS: readonly Point[] = [
  [527, 366],
  [561, 352],
  [598, 373],
  [612, 346],
  [651, 361],
  [690, 351],
  [727, 362],
  [585, 240],
  [700, 236],
];
/** A little flock in a V: offsets from the leader. */
const FLOCK: readonly Point[] = [
  [0, 0],
  [-15, 6],
  [-27, -3],
];

/** The window for the sky of the moment (`daylight` 0 night … 1 day) and its reaction. */
export function drawWindow(ctx: Ctx, t: number, daylight: number, reaction: SpotReaction): void {
  drawPaintedWindow(ctx, t, SALON_WINDOW, daylight, (day) => {
    if (reaction.level <= 0) return;
    // pointing at the window: a flurry, and a shooting star at night or birds by day
    snow(ctx, 505, 118, 242, 276, t * 1.6, 26, 9, 2.2, 0.9 * reaction.level);
    if (day < 1) drawNightWonder(ctx, t, reaction, 1 - day);
    if (day > 0) drawDayWonder(ctx, t, reaction, day);
  });
}

function drawNightWonder(ctx: Ctx, t: number, reaction: SpotReaction, night: number): void {
  const strength = reaction.level * night;
  TWINKLES.forEach(([x, y], i) => {
    const glitter = 0.5 + 0.5 * wave(t, 1.5, i * 2.3);
    sparkle(ctx, x, y, 4 + 3 * glitter, 0.3 * i, '#FFF8D8', strength * (0.35 + 0.65 * glitter));
  });
  // one shooting star every couple of seconds while the window is pointed at
  const phase = showPhase(reaction.age, 2.4, 0.3);
  const flight = clamp(phase / 0.32);
  if (flight <= 0 || flight >= 1) return;
  const [x0, y0] = STAR_FROM;
  const [x1, y1] = STAR_TO;
  const head: Point = [x0 + (x1 - x0) * flight, y0 + (y1 - y0) * flight];
  const tail: Point = [head[0] - (x1 - x0) * 0.28, head[1] - (y1 - y0) * 0.28];
  const fadeIn = Math.min(1, flight * 6) * Math.min(1, (1 - flight) * 4);
  const trail = ctx.createLinearGradient(...tail, ...head);
  trail.addColorStop(0, 'rgba(255,250,225,0)');
  trail.addColorStop(1, `rgba(255,250,225,${0.95 * strength * fadeIn})`);
  ctx.beginPath();
  ctx.moveTo(...tail);
  ctx.lineTo(...head);
  ctx.lineCap = 'round';
  ctx.strokeStyle = trail;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  addGlow(ctx, ...head, 14, '#FFF6D0', 0.8 * strength * fadeIn);
  sparkle(ctx, ...head, 6, flight * 4, '#FFFFFF', strength * fadeIn);
}

function drawDayWonder(ctx: Ctx, t: number, reaction: SpotReaction, day: number): void {
  const strength = reaction.level * day;
  GLINTS.forEach(([x, y], i) => {
    const glint = Math.max(0, wave(t, 1.2, i * 1.7 + hash01(i) * 3));
    sparkle(ctx, x, y, 3 + 4 * glint, 0.4 * i, '#FFFFFF', strength * glint);
  });
  // a little flock crosses the sky
  const flight = showPhase(reaction.age, 3.4, 0.45) / 0.85;
  if (flight >= 1) return;
  const fade = Math.min(1, flight * 8) * Math.min(1, (1 - flight) * 8);
  const leaderX = 500 + 270 * flight;
  const leaderY = 172 - 26 * flight + 5 * Math.sin(flight * TAU * 1.5);
  FLOCK.forEach(([dx, dy], i) => {
    const flap = (Number.isFinite(reaction.age) ? reaction.age : 0.2) * TAU * 2.4 + i * 1.3;
    bird(ctx, leaderX + dx, leaderY + dy, 7.5 - i * 0.8, flap, strength * fade);
  });
}
