import cauldronUrl from '../../assets/rooms/kitchen-cauldron.webp';
import kitchenWindowDayUrl from '../../assets/rooms/kitchen-window-day.webp';
import kitchenPaintingUrl from '../../assets/rooms/kitchen.webp';
import type { CraftingStation } from '../../domain/crafting';
import { bump, hash01, hashRange, loopPhase, TAU, wave } from '../core/math';
import {
  addGlow,
  circle,
  ellipse,
  fade,
  fill,
  sparkle,
  stroke,
  vignette,
  type Ctx,
  type Point,
} from '../core/paint';
import { picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import { drawHearthFire, type Hearth } from '../props/hearth';
import { drawSpotLight, type SpotLight } from '../props/spotLight';
import { drawStandIn, ROOM_HEIGHT, ROOM_WIDTH, type RoomSceneProps } from './common';
import { drawStirringPufek, drawStirringSpoon } from './kitchenPufek';
import { drawPaintedWindow, type PaintedWindow } from './paintedWindow';

/*
 * The kitchen is a painted picture covering the whole scene (1 scene unit = 2 px of the
 * 1560 × 1920 image) with a painted cauldron in front of it. Everything that moves is drawn
 * on top, at places measured on the pictures: Pufek behind the cauldron stirring the potion
 * (`kitchenPufek.ts`), bubbles, firelight, steam, the window with the sky of the moment and
 * glowing glass. To swap a picture, re-measure the positions below.
 */

export interface KitchenSceneProps extends RoomSceneProps {
  /** How light it is outside: 0 night … 1 day. The window shows that sky. */
  readonly daylight: number;
  /** The crafting station lit up because the player points at it. */
  readonly highlight?: CraftingStation | null;
}

export const kitchenScene: Scene<KitchenSceneProps> = {
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
  draw: drawKitchen,
};

const painting = picture(kitchenPaintingUrl);
const cauldron = picture(cauldronUrl);

/** Bottom centre of the cauldron's legs: it stands on the floor in front of the hearth. */
const CAULDRON: Point = [388, 800];
const [CX, CY] = CAULDRON;

/*
 * The cauldron picture is 303 × 342 px with its axis at x = 150.5 px. It is drawn 196 units
 * wide; the positions below are relative to the bottom centre of its legs.
 */
const PX = 196 / 303;
const CAULDRON_RECT: Rect = { x: -150.5 * PX, y: -342 * PX, width: 303 * PX, height: 342 * PX };
/** The potion's surface inside the rim (an ellipse). */
const POTION = { x: 1.5 * PX, y: -283 * PX, rx: 117 * PX, ry: 29 * PX } as const;

/** The two crafting stations in the picture — also the tappable areas on top of it. */
export const KITCHEN_STATIONS: Readonly<Record<CraftingStation, Rect>> = {
  cauldron: { x: CX - 112, y: CY - 360, width: 224, height: 360 },
  stove: { x: 530, y: 404, width: 246, height: 344 },
};

const STATION_LIGHT: Readonly<Record<CraftingStation, SpotLight>> = {
  cauldron: {
    center: [CX, CY - 120],
    radius: 200,
    large: true,
    sparkles: [
      [CX - 106, CY - 196],
      [CX + 108, CY - 208],
      [CX - 112, CY - 66],
      [CX + 112, CY - 54],
    ],
  },
  stove: {
    center: [650, 590],
    radius: 200,
    large: true,
    sparkles: [
      [540, 488],
      [752, 428],
      [534, 700],
      [752, 714],
    ],
  },
};

/** Measured on the painting. */
const HEARTH: Hearth = {
  fire: [392, 570],
  glow: { radius: 150, alpha: 0.1, flicker: 0.14 },
  floorGlow: { y: 700, radius: 230, alpha: 0.06, flicker: 0.08 },
  opening: { left: 320, right: 456, archY: 514, bottom: 628 },
  sparks: { fromY: 606, rise: 160, spread: 42, size: 2.6, seed: 300 },
};
const OVEN_WINDOW: Point = [628, 610];
const KETTLE_SPOUT: Point = [669, 446];
const PANCAKES: Point = [609, 450];
/**
 * The window over the stove: the painting shows a snowy castle at night, and
 * `kitchen-window-day.webp` the same view by day (see `paintedWindow.ts`). The two lower panes
 * meet in the snow drift over the foot of the mullion.
 */
const KITCHEN_WINDOW: PaintedWindow = {
  day: picture(kitchenWindowDayUrl),
  dayRect: { x: 499, y: 171, width: 122, height: 157 },
  glass: [
    [
      [502.2, 174.2],
      [501.2, 181.8],
      [501.2, 242.8],
      [554.8, 243.2],
      [555.8, 242.2],
      [556.2, 212.8],
      [555.8, 174.8],
      [529.8, 173.8],
    ],
    [
      [568.2, 174.2],
      [568.2, 242.8],
      [617.8, 243.2],
      [618.8, 242.2],
      [618.2, 174.8],
      [609.2, 173.8],
    ],
    [
      [501.2, 254.8],
      [501.8, 324.8],
      [617.2, 325.2],
      [618.8, 324.2],
      [618.8, 260.2],
      [617.8, 254.2],
      [568.2, 254.8],
      [567.8, 321.8],
      [557.2, 320.2],
      [556.2, 319.2],
      [556.2, 255.2],
      [555.2, 254.2],
    ],
  ],
  moon: { at: [522, 197], radius: 34 },
  light: { at: [560, 250], radius: 150 },
  snow: { count: 26, seed: 17, size: 1.7 },
};
/** Potions on the shelves and mushrooms in the basket: x, y, glow radius, colour. */
const GLOWING_GLASS: readonly (readonly [number, number, number, string])[] = [
  [65, 262, 46, '#FF5C9A'],
  [128, 262, 46, '#4FB0FF'],
  [183, 262, 42, '#4DE39A'],
  [72, 372, 44, '#46D6E8'],
  [128, 370, 44, '#43D17A'],
  [180, 372, 42, '#B07CFF'],
  [65, 482, 44, '#C08CFF'],
  [125, 484, 42, '#FFAA3C'],
  [180, 482, 44, '#FFD23F'],
  [82, 790, 90, '#6FD3FF'],
  [36, 830, 60, '#B48CFF'],
  [140, 832, 60, '#6FD3FF'],
];
/** Bottles that twinkle now and then. */
const TWINKLES: readonly Point[] = [
  [78, 244],
  [141, 352],
  [193, 464],
];

export function drawKitchen(ctx: Ctx, t: number, props: KitchenSceneProps): void {
  if (!painting.ready || !cauldron.ready) {
    drawStandIn(ctx, '#F3E2C8', '#C47A4E', 660);
    return;
  }
  drawKitchenBackdrop(ctx, t, props.daylight);
  drawCauldronStation(ctx, t, props);
  if (props.highlight) drawSpotLight(ctx, t, STATION_LIGHT[props.highlight]);
  vignette(ctx, ROOM_WIDTH, ROOM_HEIGHT, 0.3, CX, 600);
}

/** The painted room and its living details, without Pufek and the cauldron. */
function drawKitchenBackdrop(ctx: Ctx, t: number, daylight: number): void {
  painting.draw(ctx, 0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  drawHearthFire(ctx, t, HEARTH);
  drawPaintedWindow(ctx, t, KITCHEN_WINDOW, daylight);
  drawGlowingGlass(ctx, t);
  addGlow(ctx, ...OVEN_WINDOW, 95, '#FFB347', 0.12 + 0.08 * wave(t, 2));
  drawSteam(ctx, t, KETTLE_SPOUT, -30, 90, 0.75);
  drawSteam(ctx, t + 0.9, PANCAKES, 8, 60, 0.35);
}

/** Potions and dungeon mushrooms glow softly, and now and then a bottle twinkles. */
function drawGlowingGlass(ctx: Ctx, t: number): void {
  GLOWING_GLASS.forEach(([x, y, r, color], i) => {
    addGlow(ctx, x, y, r, color, 0.14 + 0.1 * wave(t, 1, i * 1.7));
  });
  TWINKLES.forEach(([x, y], i) => {
    const k = loopPhase(t, 0.5, i / TWINKLES.length);
    sparkle(ctx, x, y, 9, k, '#FFFFFF', bump(k, 0, 0.3));
  });
}

/** Puffs rising from `from`, drifting sideways by `drift` while they rise by `rise`. */
function drawSteam(
  ctx: Ctx,
  t: number,
  from: Point,
  drift: number,
  rise: number,
  alpha: number,
): void {
  const [x, y] = from;
  for (let i = 0; i < 3; i++) {
    const k = loopPhase(t, 0.8, i / 3);
    ctx.save();
    fade(ctx, Math.sin(Math.PI * k) * alpha);
    ellipse(ctx, x + drift * k + Math.sin(TAU * k + i) * 6, y - rise * k, 7 + 13 * k, 5 + 8 * k);
    fill(ctx, '#FFFFFF');
    stroke(ctx, 'rgba(36,26,63,0.12)', 2);
    ctx.restore();
  }
}

/**
 * The potion station: Pufek behind the cauldron stirring the bubbling potion with a wooden
 * spoon. The cauldron and the potion are drawn around the bottom centre of the cauldron's legs,
 * so they can be moved with `CAULDRON`; Pufek and his spoon are placed in the scene itself
 * (`kitchenPufek.ts`, measured on the pictures he was cut from) and go with them only if
 * re-measured.
 */
function drawCauldronStation(ctx: Ctx, t: number, props: KitchenSceneProps): void {
  const stirring = props.showCreature !== false;
  ctx.save();
  ctx.translate(CX, CY);
  // steam rising off the potion: soft puffs, behind Pufek
  for (let i = 0; i < 4; i++) {
    const k = loopPhase(t, 1, i / 4);
    const sx = (i % 2 ? 1 : -1) * (60 + 26 * k) + Math.sin(TAU * k + i) * 14;
    const rx = 22 + 24 * k;
    ctx.save();
    fade(ctx, Math.sin(Math.PI * k) * 0.7);
    ctx.translate(sx, POTION.y - 20 - k * 190);
    ctx.scale(1, (14 + 11 * k) / rx);
    const puff = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    puff.addColorStop(0, 'rgba(232,255,240,0.75)');
    puff.addColorStop(0.55, 'rgba(232,255,240,0.4)');
    puff.addColorStop(1, 'rgba(232,255,240,0)');
    circle(ctx, 0, 0, rx);
    fill(ctx, puff);
    ctx.restore();
  }
  ctx.restore();

  if (stirring) drawStirringPufek(ctx, t);

  ctx.save();
  ctx.translate(CX, CY);
  ellipse(ctx, 0, -4, 104, 13);
  fill(ctx, 'rgba(40,16,8,0.32)');
  cauldron.draw(ctx, CAULDRON_RECT.x, CAULDRON_RECT.y, CAULDRON_RECT.width, CAULDRON_RECT.height);
  addGlow(ctx, POTION.x, POTION.y - 8, 150, '#5BE38A', 0.35);
  // stirred, the bubbles go round with the potion
  const swirl = stirring ? -t * 0.9 : 0;
  for (let i = 0; i < 7; i++) {
    const k = loopPhase(t, 2, hash01(i + 70));
    const a = hashRange(i + 71, 0, TAU) + swirl;
    const d = hashRange(i + 72, 0.25, 0.8);
    const bx = POTION.x + Math.cos(a) * d * POTION.rx;
    const by = POTION.y + Math.sin(a) * d * POTION.ry * 0.9 - k * 8;
    circle(ctx, bx, by, 3 + 5 * k);
    fill(ctx, `rgba(190,255,200,${0.75 * (1 - k)})`);
    stroke(ctx, `rgba(30,110,60,${0.55 * (1 - k)})`, 1.8);
  }
  ctx.restore();

  if (stirring) {
    drawStirringSpoon(ctx, t, {
      x: CX + POTION.x,
      y: CY + POTION.y,
      rx: POTION.rx,
      ry: POTION.ry,
    });
  }
}
