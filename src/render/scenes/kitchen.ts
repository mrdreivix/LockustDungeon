import cauldronUrl from '../../assets/rooms/kitchen-cauldron.webp';
import kitchenWindowDayUrl from '../../assets/rooms/kitchen-window-day.webp';
import kitchenPaintingUrl from '../../assets/rooms/kitchen.webp';
import type { CraftingStation } from '../../domain/crafting';
import { bump, hash01, hashRange, loopPhase, LOOP, TAU, wave } from '../core/math';
import {
  addGlow,
  circle,
  dot,
  ellipse,
  fade,
  fill,
  OUTLINE,
  sparkle,
  stroke,
  vignette,
  type Ctx,
  type Point,
} from '../core/paint';
import { picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import { drawPufek } from '../creature/paintedPufek';
import { blink, drawStandIn, ROOM_HEIGHT, ROOM_WIDTH, type RoomSceneProps } from './common';
import { drawPaintedWindow, type PaintedWindow } from './paintedWindow';

/*
 * The kitchen is a painted picture covering the whole scene (1 scene unit = 2 px of the
 * 1560 × 1920 image) with a painted cauldron in front of it. Everything that moves is drawn
 * on top, at places measured on the pictures: Pufek behind the cauldron, bubbles, firelight,
 * steam, the window with the sky of the moment and glowing glass. To swap a picture,
 * re-measure the positions below.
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
/** Pufek stands behind the cauldron: only his head and shoulders show above the rim. */
const PUFEK = { feetY: -138, scale: 1.0 } as const;

/** The two crafting stations in the picture — also the tappable areas on top of it. */
export const KITCHEN_STATIONS: Readonly<Record<CraftingStation, Rect>> = {
  cauldron: { x: CX - 112, y: CY - 360, width: 224, height: 360 },
  stove: { x: 530, y: 404, width: 246, height: 344 },
};

interface StationLight {
  readonly center: Point;
  readonly radius: number;
  /** Where the twinkles of a highlighted station appear. */
  readonly sparkles: readonly Point[];
}

const STATION_LIGHT: Readonly<Record<CraftingStation, StationLight>> = {
  cauldron: {
    center: [CX, CY - 120],
    radius: 200,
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
    sparkles: [
      [540, 488],
      [752, 428],
      [534, 700],
      [752, 714],
    ],
  },
};

/** Measured on the painting. */
const FIRE: Point = [392, 570];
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
  if (props.highlight) drawStationHighlight(ctx, t, STATION_LIGHT[props.highlight]);
  vignette(ctx, ROOM_WIDTH, ROOM_HEIGHT, 0.3, CX, 600);
}

/** The painted room and its living details, without Pufek and the cauldron. */
function drawKitchenBackdrop(ctx: Ctx, t: number, daylight: number): void {
  painting.draw(ctx, 0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  drawFirelight(ctx, t);
  drawPaintedWindow(ctx, t, KITCHEN_WINDOW, daylight);
  drawGlowingGlass(ctx, t);
  addGlow(ctx, ...OVEN_WINDOW, 95, '#FFB347', 0.12 + 0.08 * wave(t, 2));
  drawSteam(ctx, t, KETTLE_SPOUT, -30, 90, 0.75);
  drawSteam(ctx, t + 0.9, PANCAKES, 8, 60, 0.35);
}

/** The painted fire flickers: its light breathes and sparks fly up from the logs. */
function drawFirelight(ctx: Ctx, t: number): void {
  const flicker = 0.5 + 0.3 * wave(t, 3) + 0.2 * wave(t, 7, 1.3);
  const [x, y] = FIRE;
  addGlow(ctx, x, y, 150, '#FF9A3C', 0.1 + 0.14 * flicker);
  addGlow(ctx, x, 700, 230, '#FF8A2A', 0.06 + 0.08 * flicker);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(320, 628);
  ctx.lineTo(320, 514);
  ctx.arc(388, 514, 68, Math.PI, 0);
  ctx.lineTo(456, 628);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    const k = loopPhase(t, 0.7, hash01(i + 300));
    const sx = x + hashRange(i + 310, -42, 42) + Math.sin(TAU * k * 2 + i) * 8;
    dot(ctx, sx, 606 - k * 160, 2.6 * (1 - k) + 0.8, `rgba(255,${190 + 50 * k},110,${1 - k})`);
  }
  ctx.restore();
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
 * A bubbling potion stirred by a magic ladle, Pufek watching it — the potion station. Drawn
 * around the bottom centre of the cauldron's legs, so the whole group can be moved with
 * `CAULDRON`.
 */
function drawCauldronStation(ctx: Ctx, t: number, props: KitchenSceneProps): void {
  ctx.save();
  ctx.translate(CX, CY);

  for (let i = 0; i < 4; i++) {
    const k = loopPhase(t, 1, i / 4);
    const sx = (i % 2 ? 1 : -1) * (60 + 26 * k) + Math.sin(TAU * k + i) * 14;
    ctx.save();
    fade(ctx, Math.sin(Math.PI * k) * 0.5);
    ellipse(ctx, sx, POTION.y - 20 - k * 190, 22 + 24 * k, 14 + 11 * k);
    fill(ctx, '#E8FFF0');
    ctx.restore();
  }

  const spin = (TAU * t) / LOOP;
  const pufek =
    props.showCreature === false
      ? null
      : drawPufek(ctx, 0, PUFEK.feetY, PUFEK.scale, props.creature, {
          t,
          blink: blink(t, 1.2),
          // he watches the ladle go round
          look: [Math.cos(spin) * 0.5, 0.7],
        });

  ellipse(ctx, 0, -4, 104, 13);
  fill(ctx, 'rgba(40,16,8,0.32)');
  cauldron.draw(ctx, CAULDRON_RECT.x, CAULDRON_RECT.y, CAULDRON_RECT.width, CAULDRON_RECT.height);
  addGlow(ctx, POTION.x, POTION.y - 8, 150, '#5BE38A', 0.35);
  for (let i = 0; i < 7; i++) {
    const k = loopPhase(t, 2, hash01(i + 70));
    const bx = POTION.x + hashRange(i + 71, -0.72, 0.72) * POTION.rx;
    const by = POTION.y + hashRange(i + 72, -0.3, 0.45) * POTION.ry - k * 8;
    circle(ctx, bx, by, 3 + 5 * k);
    fill(ctx, `rgba(190,255,200,${0.75 * (1 - k)})`);
    stroke(ctx, `rgba(30,110,60,${0.55 * (1 - k)})`, 1.8);
  }

  if (pufek) {
    // the ladle stirs the potion by itself, slowly: the cauldron is a magic one
    const ladleTip: Point = [POTION.x + 40 * Math.cos(spin), POTION.y + 6 * Math.sin(spin)];
    const ladleTop: Point = [
      POTION.x + 62 + 12 * Math.cos(spin),
      POTION.y - 74 + 5 * Math.sin(spin),
    ];
    ctx.beginPath();
    ctx.moveTo(...ladleTop);
    ctx.lineTo(...ladleTip);
    ctx.lineCap = 'round';
    stroke(ctx, OUTLINE, 13);
    stroke(ctx, '#C98B5B', 8);
  }
  ctx.restore();
}

/** Warm light and twinkles over the station the player points at. */
function drawStationHighlight(ctx: Ctx, t: number, light: StationLight): void {
  const [x, y] = light.center;
  addGlow(ctx, x, y, light.radius, '#FFE3A0', 0.34 + 0.08 * wave(t, 1));
  light.sparkles.forEach(([sx, sy], i) => {
    const k = loopPhase(t, 1, i / light.sparkles.length);
    const alpha = bump(k, 0, 1);
    addGlow(ctx, sx, sy, 30, '#FFF1B0', 0.5 * alpha);
    sparkle(ctx, sx, sy, 14 + 10 * k, 0.6 * k, '#FFF6C8', alpha);
  });
}
