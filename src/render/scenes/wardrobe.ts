import wardrobePaintingUrl from '../../assets/rooms/wardrobe.webp';
import { bump, hashRange, loopPhase, progress, TAU, wave } from '../core/math';
import {
  addGlow,
  circle,
  ellipse,
  fade,
  fill,
  sparkle,
  vignette,
  type Ctx,
  type Point,
} from '../core/paint';
import { picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import { drawPufek as drawPaintedPufek } from '../creature/paintedPufek';
import { drawStandIn, ROOM_HEIGHT, ROOM_WIDTH, type RoomSceneProps } from './common';

/*
 * The wardrobe is a painted picture (1 scene unit = 2 px of the 1560 × 1920 image).
 * Drawn on top, at places measured on the painting: twinkling string lights, a gleam
 * sliding over the mirror and Pufek in the middle of the room, in the outfit the player
 * chose (a puff of smoke goes up whenever he changes). The wardrobe itself can be tapped;
 * pointed at, it lights up.
 */

export interface WardrobeSceneProps extends RoomSceneProps {
  /** Scene time (`t`) when the outfit last changed. */
  readonly dressedAt?: number;
  /** The wardrobe lit up, because the player points at it. */
  readonly highlight?: boolean;
}

/** The open wardrobe on the left: the tappable spot over the picture. */
export const CLOSET_RECT: Rect = { x: 8, y: 140, width: 305, height: 560 };

export const wardrobeScene: Scene<WardrobeSceneProps> = {
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
  draw: drawWardrobe,
};

const painting = picture(wardrobePaintingUrl);

/** How long the puff of smoke of a change lasts, in seconds. */
const PUFF_SECONDS = 0.45;
/** Twinkles over the clothes when the wardrobe is pointed at. */
const CLOSET_SPARKLES: readonly Point[] = [
  [62, 300],
  [122, 276],
  [178, 300],
  [232, 292],
  [88, 560],
  [240, 545],
];

const BULBS: readonly Point[] = [
  [17, 88],
  [69, 102],
  [142, 96],
  [188, 80],
  [226, 63],
  [289, 88],
  [343, 106],
  [425, 104],
  [494, 93],
  [558, 71],
  [589, 87],
  [629, 99],
  [691, 106],
  [758, 91],
];
/** The mirror glass: an upright ellipse. */
const MIRROR = { x: 678, y: 437, rx: 59, ry: 178 } as const;
const PUFEK_FEET: Point = [445, 845];

export function drawWardrobe(ctx: Ctx, t: number, props: WardrobeSceneProps): void {
  if (!painting.ready) {
    drawStandIn(ctx, '#E3C2CF', '#B9805C', 680);
    return;
  }
  painting.draw(ctx, 0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  drawStringLights(ctx, t);
  drawMirrorGleam(ctx, t);
  if (props.highlight) drawClosetLight(ctx, t);
  if (props.showCreature !== false) drawPufek(ctx, t, props);
  vignette(ctx, ROOM_WIDTH, ROOM_HEIGHT, 0.28, 440, 520);
}

function drawStringLights(ctx: Ctx, t: number): void {
  BULBS.forEach(([x, y], i) => {
    const glow = 0.5 + 0.5 * wave(t, 1 + (i % 3) * 0.5, i * 1.9);
    addGlow(ctx, x, y, 26 + 6 * glow, '#FFD98A', 0.18 + 0.22 * glow);
  });
}

/** Every few seconds a band of light slides down across the mirror. */
function drawMirrorGleam(ctx: Ctx, t: number): void {
  const k = loopPhase(t, 0.3);
  if (k > 0.45) return;
  const sweep = progress(k, 0, 0.45);
  const { x, y, rx, ry } = MIRROR;
  ctx.save();
  ellipse(ctx, x, y, rx, ry);
  ctx.clip();
  ctx.translate(x, y - ry - 60 + sweep * (2 * ry + 120));
  ctx.rotate(-0.5);
  fade(ctx, Math.sin(Math.PI * sweep) * 0.55);
  const band = ctx.createLinearGradient(0, -26, 0, 26);
  band.addColorStop(0, 'rgba(255,255,255,0)');
  band.addColorStop(0.5, 'rgba(255,255,255,0.9)');
  band.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = band;
  ctx.fillRect(-120, -26, 240, 52);
  ctx.restore();
}

/** A warm glow over the wardrobe, with twinkles coming and going on the clothes. */
function drawClosetLight(ctx: Ctx, t: number): void {
  addGlow(ctx, 160, 410, 230, '#FFE3A0', 0.3 + 0.08 * wave(t, 1));
  CLOSET_SPARKLES.forEach(([x, y], i) => {
    const k = loopPhase(t, 1, i / CLOSET_SPARKLES.length);
    const alpha = bump(k, 0, 1);
    addGlow(ctx, x, y, 26, '#FFF1B0', 0.5 * alpha);
    sparkle(ctx, x, y, 12 + 9 * k, 0.6 * k, '#FFF6C8', alpha);
  });
}

/** Pufek shows off his outfit in front of the mirror. */
function drawPufek(ctx: Ctx, t: number, props: WardrobeSceneProps): void {
  const [x, y] = PUFEK_FEET;
  drawPaintedPufek(ctx, x, y, 1.25, props.creature, { t, look: [0.35, 0], eyes: 'happy' });
  for (let i = 0; i < 7; i++) {
    const angle = hashRange(i + 500, 0, TAU);
    const radius = hashRange(i + 501, 130, 175);
    const k = 0.5 + 0.5 * wave(t, 1 + (i % 2), i);
    const sx = x + Math.cos(angle) * radius;
    const sy = y - 170 + Math.sin(angle) * radius;
    sparkle(ctx, sx, sy, 12 * k, angle, '#FFF6D8', k);
  }
  drawChangePuff(ctx, x, y - 150, t, props.dressedAt, 1);
}

/** A puff of smoke around a creature that has just changed clothes. */
export function drawChangePuff(
  ctx: Ctx,
  x: number,
  y: number,
  t: number,
  dressedAt: number | undefined,
  scale: number,
): void {
  if (dressedAt === undefined) return;
  const since = t - dressedAt;
  if (since < 0 || since > PUFF_SECONDS) return;
  const k = since / PUFF_SECONDS;
  ctx.save();
  fade(ctx, 1 - k);
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * TAU;
    const px = x + Math.cos(angle) * (45 + 70 * k) * scale;
    const py = y + Math.sin(angle) * (55 + 80 * k) * scale;
    circle(ctx, px, py, 20 * (1 - 0.5 * k) * scale);
    fill(ctx, '#FFFFFF');
  }
  ctx.restore();
}
