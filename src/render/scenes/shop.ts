import shopKeeperBodyUrl from '../../assets/rooms/shop-keeper-body.webp';
import shopKeeperHandUrl from '../../assets/rooms/shop-keeper-hand.webp';
import shopKeeperHeadUrl from '../../assets/rooms/shop-keeper-head.webp';
import shopKeeperLanternUrl from '../../assets/rooms/shop-keeper-lantern.webp';
import shopKeeperTipUrl from '../../assets/rooms/shop-keeper-tip.webp';
import shopWindowDayUrl from '../../assets/rooms/shop-window-day.webp';
import shopPaintingUrl from '../../assets/rooms/shop.webp';
import { bump, hash01, hashRange, loopPhase, TAU, wave } from '../core/math';
import { addGlow, dot, sparkle, vignette, type Ctx, type Point } from '../core/paint';
import { picture, type Picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import { drawPufek } from '../creature/paintedPufek';
import { blink, drawStandIn, ROOM_HEIGHT, ROOM_WIDTH, type RoomSceneProps } from './common';
import { drawPaintedWindow, type PaintedWindow } from './paintedWindow';

/*
 * The shop is a painted picture (1 scene unit = 2 px of the 1560 × 1920 image). The shopkeeper
 * stands over it behind the counter, drawn from cut-out pieces: a hooded figure in a carved
 * wooden mask, a lantern with a blue flame in one hand, the other hand resting on the open book.
 * He barely moves: he breathes (his shoulders rise from the counter up), his head drifts with
 * the breath, the tip of his hood and the lantern sway a little; greeted, he nods. Drawn on top,
 * at places measured on the painting: the fire and the wall lanterns, the blue light of his
 * lantern, glints on the jewellery in the glass case and on the coins, dust drifting in the warm
 * air, the window with the sky of the moment (behind him) and Pufek on the rug, looking up at
 * him.
 * The shopkeeper can be tapped; pointed at, he lights up.
 */

export interface ShopSceneProps extends RoomSceneProps {
  /** How light it is outside: 0 night … 1 day. The window shows that sky. */
  readonly daylight: number;
  /** The shopkeeper is lit up, because the player points at him. */
  readonly highlight?: boolean;
  /** Scene time (`t`) when the player last greeted the shopkeeper: he nods. */
  readonly greetedAt?: number;
}

/**
 * The shopkeeper behind his end of the counter, books included, down to the counter's
 * front — the tappable area.
 */
export const SHOPKEEPER: Rect = { x: 395, y: 295, width: 270, height: 345 };
/**
 * The spot's tag hangs on the counter's front under the books (fractions of the spot): in
 * the middle it would sit on Pufek's beret.
 */
export const SHOPKEEPER_TAG: readonly [number, number] = [0.7, 0.93];

export const shopScene: Scene<ShopSceneProps> = {
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
  draw: drawShop,
};

const painting = picture(shopPaintingUrl);

/** A piece of the shopkeeper, and the point it turns around (scene units). */
interface KeeperPart {
  readonly picture: Picture;
  readonly rect: Rect;
  readonly pivot: Point;
}

/**
 * The shopkeeper's pieces, cut so that the counter, the open book and the stacked books stay in
 * front of him. Under the edges of the moving pieces the neighbouring piece goes on a little,
 * so the small moves show no gaps.
 */
const KEEPER = {
  /** Cape, sweater and the fist with the lantern's ring; breathes from the counter up. */
  body: {
    picture: picture(shopKeeperBodyUrl),
    rect: { x: 400.5, y: 392, width: 196.5, height: 152 },
    pivot: [495, 541],
  },
  /** Hood and mask, turning on the neck. */
  head: {
    picture: picture(shopKeeperHeadUrl),
    rect: { x: 437.5, y: 313.5, width: 124, height: 121.5 },
    pivot: [492.5, 430],
  },
  /** The tip of the hood with its tassel, hinged where it bends off the hood. */
  tip: {
    picture: picture(shopKeeperTipUrl),
    rect: { x: 499, y: 313.5, width: 63, height: 84 },
    pivot: [522.5, 340],
  },
  /** The lantern hangs from his fist by its ring. */
  lantern: {
    picture: picture(shopKeeperLanternUrl),
    rect: { x: 409.5, y: 495, width: 34.5, height: 49 },
    pivot: [426, 498.5],
  },
  /**
   * The hand resting on the open book, fingers on the page, and the sleeve lying on the counter:
   * it stays put. Below the counter's edge it holds only the glove and the sleeve, so the page
   * shows around and between the fingers.
   */
  hand: {
    picture: picture(shopKeeperHandUrl),
    rect: { x: 486.5, y: 494, width: 92, height: 70 },
    pivot: [530, 530],
  },
} satisfies Record<string, KeeperPart>;

const KEEPER_PARTS: readonly KeeperPart[] = Object.values(KEEPER);
/** How long the shopkeeper's nod to a greeting takes, in seconds. */
const NOD_SECONDS = 1.1;

/**
 * The window behind the shopkeeper: the painting shows a snowy castle at night, and
 * `shop-window-day.webp` the same view by day (see `paintedWindow.ts`). The window is the
 * kitchen's, smaller, so its day glass comes from the kitchen's day picture. He is drawn after
 * the window, so his hood covers the bottom of the lower panes.
 */
const SHOP_WINDOW: PaintedWindow = {
  day: picture(shopWindowDayUrl),
  dayRect: { x: 463, y: 218, width: 103, height: 132 },
  glass: [
    [
      [465.8, 220.2],
      [465.8, 279.8],
      [512.2, 279.8],
      [512.2, 220.2],
    ],
    [
      [521.2, 220.2],
      [521.2, 279.8],
      [563.8, 279.8],
      [563.8, 220.2],
    ],
    [
      [465.8, 287.8],
      [465.8, 347.8],
      [512.2, 347.8],
      [512.2, 287.8],
    ],
    [
      [521.2, 287.8],
      [521.2, 347.8],
      [563.8, 347.8],
      [563.8, 287.8],
    ],
  ],
  moon: { at: [488, 240], radius: 30 },
  light: { at: [515, 285], radius: 120 },
  snow: { count: 20, seed: 31, size: 1.5 },
};

/** Measured on the painting. */
const FIRE: Point = [333, 488];
/** The opening of the fireplace, where the sparks fly: an arch on two straight sides. */
const HEARTH = { left: 266, right: 402, archY: 452, bottom: 522 } as const;
const WALL_LANTERNS: readonly Point[] = [
  [250, 300],
  [420, 300],
];
/** The glass of the lantern the shopkeeper holds. */
const MAGIC_LANTERN: Point = [426, 525];
/** Jewellery and trinkets in the glass case on the left. */
const CASE_GLINTS: readonly Point[] = [
  [52, 567],
  [117, 583],
  [84, 600],
  [112, 613],
  [48, 645],
  [146, 652],
  [107, 676],
];
/** Coins in the cash box on the counter and two in front of it. */
const COIN_GLINTS: readonly Point[] = [
  [331, 557],
  [343, 555],
  [353, 556],
  [337, 562],
  [377, 577],
  [361, 585],
];
/** Pufek stands on the rug in front of the counter, left of the shopkeeper. */
const PUFEK_FEET: Point = [332, 880];
const PUFEK_SCALE = 1.1;

/** The warm light over the shopkeeper while the player points at him, and its twinkles. */
const KEEPER_LIGHT = {
  center: [482, 450] as Point,
  radius: 210,
  sparkles: [
    [520, 318],
    [566, 420],
    [432, 520],
    [470, 590],
    [405, 398],
  ] as readonly Point[],
};

export function drawShop(ctx: Ctx, t: number, props: ShopSceneProps): void {
  if (!painting.ready || KEEPER_PARTS.some((part) => !part.picture.ready)) {
    drawStandIn(ctx, '#D8B88E', '#6E4A3E', 700);
    return;
  }
  painting.draw(ctx, 0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  drawPaintedWindow(ctx, t, SHOP_WINDOW, props.daylight);
  const pose = keeperPose(t, props.greetedAt);
  drawKeeper(ctx, pose);
  drawFirelight(ctx, t);
  drawWallLanterns(ctx, t);
  drawMagicLantern(ctx, t, lanternGlass(pose), props.highlight === true);
  drawGlints(ctx, t);
  drawDust(ctx, t);
  if (props.highlight) drawKeeperLight(ctx, t);
  if (props.showCreature !== false) drawCustomer(ctx, t, props);
  vignette(ctx, ROOM_WIDTH, ROOM_HEIGHT, 0.3, 390, 560);
}

/** The painted fire flickers: its light breathes and sparks fly up from the logs. */
function drawFirelight(ctx: Ctx, t: number): void {
  const flicker = 0.5 + 0.3 * wave(t, 3) + 0.2 * wave(t, 7, 1.3);
  const [x, y] = FIRE;
  addGlow(ctx, x, y, 150, '#FF9A3C', 0.12 + 0.14 * flicker);
  addGlow(ctx, x, 620, 250, '#FF8A2A', 0.05 + 0.07 * flicker);

  const { left, right, archY, bottom } = HEARTH;
  const radius = (right - left) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(left, archY);
  ctx.arc(left + radius, archY, radius, Math.PI, 0);
  ctx.lineTo(right, bottom);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    const k = loopPhase(t, 0.7, hash01(i + 1200));
    const sx = x + hashRange(i + 1210, -40, 40) + Math.sin(TAU * k * 2 + i) * 8;
    dot(ctx, sx, 512 - k * 120, 2.4 * (1 - k) + 0.8, `rgba(255,${190 + 50 * k},110,${1 - k})`);
  }
  ctx.restore();
}

function drawWallLanterns(ctx: Ctx, t: number): void {
  WALL_LANTERNS.forEach(([x, y], i) => {
    const flicker = 0.6 + 0.25 * wave(t, 3, i * 2.1) + 0.15 * wave(t, 8, i);
    addGlow(ctx, x, y, 66 + 10 * flicker, '#FFC46B', 0.22 + 0.16 * flicker);
  });
}

/** How the shopkeeper stands at a moment: all small. Angles in radians, `dip` in scene units. */
interface KeeperPose {
  /** Breath, −1 (out) … 1 (in): the body grows that much taller from the counter up. */
  readonly breath: number;
  readonly headTilt: number;
  readonly headDip: number;
  readonly tipSwing: number;
  readonly lanternSwing: number;
}

/** How much taller he gets on a full breath in (just under a percent). */
const BREATH_STRETCH = 0.009;

/**
 * The shopkeeper at scene time `t`: a slow breath (4.2 s), his head drifting a hair with it,
 * the tip of his hood and the lantern swaying a little behind. Greeted, he nods once towards
 * Pufek, and the tip of his hood swings after the nod.
 */
function keeperPose(t: number, greetedAt: number | undefined): KeeperPose {
  const breath = Math.sin((TAU * t) / 4.2);
  let headTilt = 0.012 * Math.sin((TAU * t) / 6.4) + 0.004 * breath;
  let headDip = -0.6 * breath;
  let tipSwing = 0.045 * Math.sin((TAU * t) / 3.1 - 0.8) + 0.015 * breath;
  if (greetedAt !== undefined) {
    const k = (t - greetedAt) / NOD_SECONDS;
    if (k >= 0 && k <= 1) {
      const nod = Math.sin(Math.PI * k) ** 2;
      headTilt -= 0.03 * nod;
      headDip += 1.6 * nod;
    }
    // the tassel swings on a moment after his head
    const after = (t - greetedAt - 0.25) / NOD_SECONDS;
    if (after >= 0 && after <= 1.6)
      tipSwing += 0.09 * Math.sin(Math.PI * 1.5 * after) * (1 - after / 1.6);
  }
  return { breath, headTilt, headDip, tipSwing, lanternSwing: 0.04 * Math.sin((TAU * t) / 3.4) };
}

function drawPart(ctx: Ctx, part: KeeperPart): void {
  const { x, y, width, height } = part.rect;
  part.picture.draw(ctx, x, y, width, height);
}

/** Turns the canvas `angle` around `pivot` (moved by `dy`). */
function turnAround(ctx: Ctx, [px, py]: Point, angle: number, dy = 0): void {
  ctx.translate(px, py + dy);
  ctx.rotate(angle);
  ctx.translate(-px, -py);
}

/** The body breathes from the counter up; the head, the tip and the lantern ride on it. */
function drawKeeper(ctx: Ctx, pose: KeeperPose): void {
  const [bx, by] = KEEPER.body.pivot;
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(1 - 0.3 * BREATH_STRETCH * pose.breath, 1 + BREATH_STRETCH * pose.breath);
  ctx.translate(-bx, -by);
  drawPart(ctx, KEEPER.body);
  ctx.save();
  turnAround(ctx, KEEPER.head.pivot, pose.headTilt, pose.headDip);
  ctx.save();
  turnAround(ctx, KEEPER.tip.pivot, pose.tipSwing);
  drawPart(ctx, KEEPER.tip);
  ctx.restore();
  drawPart(ctx, KEEPER.head);
  ctx.restore();
  ctx.save();
  turnAround(ctx, KEEPER.lantern.pivot, pose.lanternSwing);
  drawPart(ctx, KEEPER.lantern);
  ctx.restore();
  ctx.restore();
  // the hand on the book stays where it is
  drawPart(ctx, KEEPER.hand);
}

/** Where the glass of his lantern is now: it breathes with him and swings on its ring. */
function lanternGlass(pose: KeeperPose): Point {
  const [bx, by] = KEEPER.body.pivot;
  const stretch = 1 + BREATH_STRETCH * pose.breath;
  const squeeze = 1 - 0.3 * BREATH_STRETCH * pose.breath;
  const [px, py] = KEEPER.lantern.pivot;
  const [gx, gy] = MAGIC_LANTERN;
  const c = Math.cos(pose.lanternSwing);
  const s = Math.sin(pose.lanternSwing);
  const x = px + (gx - px) * c - (gy - py) * s;
  const y = py + (gx - px) * s + (gy - py) * c;
  return [bx + (x - bx) * squeeze, by + (y - by) * stretch];
}

/** The shopkeeper's lantern burns with a blue flame; specks of its light float up. */
function drawMagicLantern(ctx: Ctx, t: number, [x, y]: Point, lit: boolean): void {
  const pulse = 0.5 + 0.5 * wave(t, 1);
  addGlow(ctx, x, y, 72 + 10 * pulse, '#6FE0FF', 0.2 + 0.12 * pulse + (lit ? 0.14 : 0));
  addGlow(ctx, x, y, 22, '#E8FCFF', 0.2 + 0.12 * pulse);
  for (let i = 0; i < 6; i++) {
    const k = loopPhase(t, 0.45, i / 6);
    const angle = TAU * (k + i / 6);
    const alpha = Math.sin(Math.PI * k);
    const sx = x + Math.cos(angle) * (16 + 10 * k);
    const sy = y - 8 - 48 * k + Math.sin(angle) * 5;
    dot(ctx, sx, sy, 1.2 + 1.1 * alpha, `rgba(196,246,255,${0.9 * alpha})`);
  }
}

/** Now and then the jewellery in the case and the coins on the counter catch the light. */
function drawGlints(ctx: Ctx, t: number): void {
  CASE_GLINTS.forEach(([x, y], i) => {
    const k = loopPhase(t, 0.3, hash01(i + 1300));
    addGlow(ctx, x, y, 18, '#BDEBFF', 0.12 + 0.08 * wave(t, 1, i * 1.9));
    sparkle(ctx, x + 4, y - 4, 10, k, '#FFFFFF', bump(k, 0, 0.25));
  });
  addGlow(ctx, 345, 560, 42, '#FFD27A', 0.12 + 0.05 * wave(t, 1, 0.8));
  COIN_GLINTS.forEach(([x, y], i) => {
    const k = loopPhase(t, 0.5, i / COIN_GLINTS.length);
    const alpha = bump(k, 0, 0.35);
    sparkle(ctx, x, y, 7 + 4 * alpha, 0.4 * k, '#FFF6D8', alpha);
  });
}

/** Golden specks of dust drift up through the warm air, like the ones in the painting. */
function drawDust(ctx: Ctx, t: number): void {
  for (let i = 0; i < 18; i++) {
    const k = loopPhase(t, 0.1 + 0.05 * hash01(i + 1400), hash01(i + 1401));
    const x = hashRange(i + 1402, 30, 750) + Math.sin(TAU * k * 1.5 + i) * 16;
    const y = hashRange(i + 1403, 430, 760) - k * 300;
    const alpha = Math.sin(Math.PI * k) * (0.55 + 0.45 * wave(t, 2, i));
    if (alpha <= 0) continue;
    addGlow(ctx, x, y, 7, '#FFD98A', 0.3 * alpha);
    dot(ctx, x, y, 1.6, `rgba(255,236,170,${0.85 * alpha})`);
  }
}

/** A warm glow over the shopkeeper, with twinkles coming and going. */
function drawKeeperLight(ctx: Ctx, t: number): void {
  addGlow(ctx, ...KEEPER_LIGHT.center, KEEPER_LIGHT.radius, '#FFE3A0', 0.3 + 0.08 * wave(t, 1));
  KEEPER_LIGHT.sparkles.forEach(([x, y], i) => {
    const k = loopPhase(t, 1, i / KEEPER_LIGHT.sparkles.length);
    const alpha = bump(k, 0, 1);
    addGlow(ctx, x, y, 28, '#FFF1B0', 0.5 * alpha);
    sparkle(ctx, x, y, 13 + 9 * k, 0.6 * k, '#FFF6C8', alpha);
  });
}

/** Pufek on the rug looks up at the shopkeeper. */
function drawCustomer(ctx: Ctx, t: number, props: ShopSceneProps): void {
  const [x, y] = PUFEK_FEET;
  drawPufek(ctx, x, y, PUFEK_SCALE, props.creature, {
    t,
    look: [0.35, -0.3],
    blink: blink(t, 1.7),
  });
}
