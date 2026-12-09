import armoryWindowDayUrl from '../../assets/rooms/armory-window-day.webp';
import armoryPaintingUrl from '../../assets/rooms/armory.webp';
import { bump, hash01, hashRange, loopPhase, progress, TAU, wave } from '../core/math';
import {
  addGlow,
  dot,
  ellipse,
  fade,
  sparkle,
  vignette,
  type Ctx,
  type Point,
} from '../core/paint';
import { picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import type { ArmorKind, CharmKind, CreatureLook } from '../creature/creature';
import { drawPufek } from '../creature/paintedPufek';
import { padlock } from '../props/decor';
import { drawShield, drawWeapon, type ShieldKind, type WeaponKind } from '../props/gear';
import { blink, drawStandIn, ROOM_HEIGHT, ROOM_WIDTH, type RoomSceneProps } from './common';
import { drawPaintedWindow, type PaintedWindow } from './paintedWindow';
import { drawChangePuff } from './wardrobe';

/*
 * The armory is a painted picture (1 scene unit = 2 px of the 1560 × 1920 image). Drawn on
 * top, at places measured on the painting: the fire and the lanterns, glinting jewels, a gleam
 * sliding over the suit of armour, the window with the sky of the moment and Pufek on the
 * rug with the gear the player chose. The weapon rack and the treasure chest can be tapped;
 * pointed at, they light up. While the chest is still shut, a padlock hangs on it.
 */

/** What Pufek carries, as the drawing knows it. */
export interface GearPose {
  readonly weapon?: WeaponKind;
  readonly shield?: ShieldKind;
  readonly armor?: ArmorKind;
  readonly charm?: CharmKind;
}

export type ArmorySpot = 'rack' | 'chest';

export interface ArmorySceneProps extends RoomSceneProps {
  /** How light it is outside: 0 night … 1 day. The window shows that sky. */
  readonly daylight: number;
  readonly gear?: GearPose;
  /** Scene time (`t`) when Pufek last changed his gear: a puff of smoke goes up. */
  readonly changedAt?: number;
  /** The thing lit up, because the player points at it. */
  readonly highlight?: ArmorySpot | null;
  /** The chest does not open yet. */
  readonly chestLocked?: boolean;
}

/** The weapon rack and the chest — also the tappable areas on top of the picture. */
export const ARMORY_SPOTS: Readonly<Record<ArmorySpot, Rect>> = {
  rack: { x: 0, y: 545, width: 215, height: 320 },
  chest: { x: 585, y: 600, width: 195, height: 205 },
};

export const armoryScene: Scene<ArmorySceneProps> = {
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
  draw: drawArmory,
};

const painting = picture(armoryPaintingUrl);

/**
 * The window over the fireplace: the painting shows a snowy castle at night, and
 * `armory-window-day.webp` the same view by day (see `paintedWindow.ts`). The two lower panes
 * meet in the snow drift over the foot of the mullion.
 */
const ARMORY_WINDOW: PaintedWindow = {
  day: picture(armoryWindowDayUrl),
  dayRect: { x: 331, y: 227, width: 119, height: 156 },
  glass: [
    [
      [333.2, 229.8],
      [333.2, 299.2],
      [386.2, 299.2],
      [386.2, 229.8],
    ],
    [
      [399.2, 229.8],
      [399.2, 299.2],
      [447.2, 299.2],
      [447.8, 230.2],
      [440.2, 229.2],
    ],
    [
      [333.2, 311.8],
      [333.8, 380.8],
      [447.2, 380.2],
      [447.2, 311.8],
      [399.2, 311.8],
      [398.8, 376.8],
      [397.8, 377.8],
      [386.2, 377.2],
      [386.2, 311.8],
    ],
  ],
  moon: { at: [352, 252], radius: 34 },
  light: { at: [390, 305], radius: 150 },
  snow: { count: 26, seed: 23, size: 1.7 },
};

/** Measured on the painting. */
const FIRE: Point = [392, 566];
const LANTERNS: readonly Point[] = [
  [252, 292],
  [527, 292],
];
/** Jewels on the shelves, in the cabinet and in the chest: x, y, colour. */
const JEWELS: readonly (readonly [number, number, string])[] = [
  [79, 206, '#FF6FA8'],
  [147, 243, '#5FE3FF'],
  [72, 350, '#FFD84A'],
  [127, 360, '#4DE3C0'],
  [162, 352, '#8FEFFF'],
  [72, 440, '#9FF0FF'],
  [135, 438, '#FFB3D1'],
  [652, 203, '#B07CFF'],
  [715, 297, '#FF6FA8'],
  [708, 428, '#5FE3FF'],
  [743, 550, '#C08CFF'],
];
/** Glints of the treasure in the chest. */
const TREASURE: readonly Point[] = [
  [612, 663],
  [657, 654],
  [716, 673],
  [654, 706],
  [695, 695],
];
/** The chest's keyhole, where the padlock hangs while it is shut. */
const CHEST_LOCK: Point = [632, 724];
/** The breastplate of the suit of armour: an upright ellipse. */
const BREASTPLATE = { x: 521, y: 472, rx: 36, ry: 56 } as const;
/** Pufek stands on the rug, a little left of the fire. */
const PUFEK_FEET: Point = [318, 884];
const PUFEK_SCALE = 1.12;

interface SpotLight {
  readonly center: Point;
  readonly radius: number;
  readonly sparkles: readonly Point[];
}

const SPOT_LIGHTS: Readonly<Record<ArmorySpot, SpotLight>> = {
  rack: {
    center: [105, 700],
    radius: 190,
    sparkles: [
      [52, 574],
      [118, 712],
      [156, 664],
      [150, 572],
      [42, 822],
    ],
  },
  chest: {
    center: [682, 704],
    radius: 170,
    sparkles: [
      [612, 650],
      [718, 662],
      [664, 636],
      [762, 724],
      [622, 772],
    ],
  },
};

export function drawArmory(ctx: Ctx, t: number, props: ArmorySceneProps): void {
  if (!painting.ready) {
    drawStandIn(ctx, '#C9A27E', '#8A5A3A', 700);
    return;
  }
  painting.draw(ctx, 0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  drawPaintedWindow(ctx, t, ARMORY_WINDOW, props.daylight);
  drawFirelight(ctx, t);
  drawLanterns(ctx, t);
  drawJewels(ctx, t);
  drawArmorGleam(ctx, t);
  if (!props.chestLocked) drawTreasure(ctx, t);
  if (props.highlight) drawSpotLight(ctx, t, SPOT_LIGHTS[props.highlight]);
  if (props.chestLocked) padlock(ctx, ...CHEST_LOCK, 0.95);
  if (props.showCreature !== false) {
    const [x, y] = PUFEK_FEET;
    drawArmedPufek(ctx, x, y, PUFEK_SCALE, props.creature, props.gear ?? {}, t);
    drawChangePuff(ctx, x, y - 150, t, props.changedAt, PUFEK_SCALE * 0.9);
  }
  vignette(ctx, ROOM_WIDTH, ROOM_HEIGHT, 0.3, 390, 600);
}

/**
 * Pufek with his gear: the shield on the paw he holds out, the weapon in the paw on his satchel,
 * pointing up. (Armour and the charm do not show on the painted Pufek yet.) (x, y) is between
 * his feet.
 */
export function drawArmedPufek(
  ctx: Ctx,
  x: number,
  y: number,
  scale: number,
  creature: CreatureLook,
  gear: GearPose,
  t: number,
): void {
  const swing = wave(t, 1);
  const pufek = drawPufek(ctx, x, y, scale, creature, {
    t,
    blink: blink(t, 1.3),
    look: [0.2, -0.05],
  });
  if (gear.weapon) {
    drawWeapon(ctx, gear.weapon, pufek.handRight, 0.28 + 0.03 * swing, scale, t);
  }
  if (gear.shield) {
    const [hx, hy] = pufek.handLeft;
    drawShield(ctx, gear.shield, [hx + 4 * scale, hy - 2 * scale], scale, t);
  }
}

/** The painted fire flickers: its light breathes and sparks fly up from the logs. */
function drawFirelight(ctx: Ctx, t: number): void {
  const flicker = 0.5 + 0.3 * wave(t, 3) + 0.2 * wave(t, 7, 1.3);
  const [x, y] = FIRE;
  addGlow(ctx, x, y, 160, '#FF9A3C', 0.12 + 0.14 * flicker);
  addGlow(ctx, x, 740, 260, '#FF8A2A', 0.06 + 0.08 * flicker);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(330, 630);
  ctx.lineTo(330, 534);
  ctx.arc(393, 534, 63, Math.PI, 0);
  ctx.lineTo(456, 630);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    const k = loopPhase(t, 0.7, hash01(i + 900));
    const sx = x + hashRange(i + 910, -40, 40) + Math.sin(TAU * k * 2 + i) * 8;
    dot(ctx, sx, 604 - k * 140, 2.6 * (1 - k) + 0.8, `rgba(255,${190 + 50 * k},110,${1 - k})`);
  }
  ctx.restore();
}

function drawLanterns(ctx: Ctx, t: number): void {
  LANTERNS.forEach(([x, y], i) => {
    const flicker = 0.6 + 0.25 * wave(t, 3, i * 2.1) + 0.15 * wave(t, 8, i);
    addGlow(ctx, x, y + 4, 70 + 10 * flicker, '#FFC46B', 0.24 + 0.16 * flicker);
  });
}

/** The jewels glow softly; now and then one of them twinkles. */
function drawJewels(ctx: Ctx, t: number): void {
  JEWELS.forEach(([x, y, color], i) => {
    addGlow(ctx, x, y, 26, color, 0.16 + 0.1 * wave(t, 1, i * 1.7));
    const k = loopPhase(t, 0.35, hash01(i + 950));
    sparkle(ctx, x + 6, y - 6, 10, k, '#FFFFFF', bump(k, 0, 0.25));
  });
}

/** Every few seconds a band of light slides down over the breastplate. */
function drawArmorGleam(ctx: Ctx, t: number): void {
  const k = loopPhase(t, 0.25, 0.5);
  if (k > 0.4) return;
  const sweep = progress(k, 0, 0.4);
  const { x, y, rx, ry } = BREASTPLATE;
  ctx.save();
  ellipse(ctx, x, y, rx, ry);
  ctx.clip();
  ctx.translate(x, y - ry - 40 + sweep * (2 * ry + 80));
  ctx.rotate(-0.55);
  fade(ctx, Math.sin(Math.PI * sweep) * 0.6);
  const band = ctx.createLinearGradient(0, -18, 0, 18);
  band.addColorStop(0, 'rgba(255,255,255,0)');
  band.addColorStop(0.5, 'rgba(255,255,255,0.9)');
  band.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = band;
  ctx.fillRect(-90, -18, 180, 36);
  ctx.restore();
}

/** Gold and gems in the open chest catch the firelight. */
function drawTreasure(ctx: Ctx, t: number): void {
  addGlow(ctx, 672, 690, 80, '#FFD98A', 0.14 + 0.06 * wave(t, 1));
  TREASURE.forEach(([x, y], i) => {
    const k = loopPhase(t, 0.6, i / TREASURE.length);
    const alpha = bump(k, 0, 0.5);
    sparkle(ctx, x, y, 9 + 6 * alpha, 0.4 * k, '#FFF6D8', alpha);
  });
}

/** Warm light and twinkles over the thing the player points at. */
function drawSpotLight(ctx: Ctx, t: number, light: SpotLight): void {
  const [x, y] = light.center;
  addGlow(ctx, x, y, light.radius, '#FFE3A0', 0.34 + 0.08 * wave(t, 1));
  light.sparkles.forEach(([sx, sy], i) => {
    const k = loopPhase(t, 1, i / light.sparkles.length);
    const alpha = bump(k, 0, 1);
    addGlow(ctx, sx, sy, 30, '#FFF1B0', 0.5 * alpha);
    sparkle(ctx, sx, sy, 14 + 10 * k, 0.6 * k, '#FFF6C8', alpha);
  });
}
