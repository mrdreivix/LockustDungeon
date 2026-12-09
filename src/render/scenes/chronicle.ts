import chroniclePaintingUrl from '../../assets/rooms/chronicle.webp';
import { bump, hash01, hashRange, loopPhase, TAU, wave } from '../core/math';
import { addGlow, dot, sparkle, vignette, type Ctx, type Point } from '../core/paint';
import { picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import { drawPufek as drawPaintedPufek } from '../creature/paintedPufek';
import { blink, drawStandIn, ROOM_HEIGHT, ROOM_WIDTH, type RoomSceneProps } from './common';

/*
 * The Chronicle is a painted picture (1 scene unit = 2 px of the 1560 × 1920 image).
 * Drawn on top, at places measured on the painting: candlelight, drifting dust, the medals
 * the player has not earned yet (as dark silhouettes) and Pufek in front of the lectern.
 * The medal board and the book can be tapped (they open the achievements and the history);
 * pointed at, they light up.
 */

/** The tappable things in the Chronicle. */
export type ChronicleSpot = 'medals' | 'book';

export interface ChronicleSceneProps extends RoomSceneProps {
  /** How many medals on the board shine; the rest wait as dark silhouettes. */
  readonly medalsEarned: number;
  /** The board or the book, lit up because the player points at it. */
  readonly highlight?: ChronicleSpot | null;
}

/**
 * Where the medal board and the book on the lectern are, for the spots over the picture.
 * The board's spot reaches a little to the right of it: its tag sits in the middle, and the
 * board hangs so close to the edge that a phone crops the left of the picture.
 */
export const CHRONICLE_SPOTS: Readonly<Record<ChronicleSpot, Rect>> = {
  medals: { x: 40, y: 152, width: 240, height: 258 },
  book: { x: 286, y: 424, width: 218, height: 108 },
};

export const chronicleScene: Scene<ChronicleSceneProps> = {
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
  draw: drawChronicle,
};

const painting = picture(chroniclePaintingUrl);

const CANDLE_FLAMES: readonly Point[] = [
  [300, 106],
  [345, 88],
  [391, 71],
  [435, 88],
  [480, 107],
];
/** Centres of the medal discs, in the order they are earned; the ribbons hang above them. */
const MEDALS: readonly Point[] = [
  [77, 245],
  [131, 243],
  [184, 244],
  [77, 347],
  [130, 348],
  [183, 347],
];
/** Trophy, star and crystal on the right-hand shelf catch the light now and then. */
const GLINTS: readonly Point[] = [
  [580, 150],
  [662, 172],
  [728, 176],
];
const PUFEK_FEET: Point = [390, 850];

interface SpotLight {
  readonly center: Point;
  readonly radius: number;
  /** Where the twinkles of the lit-up spot appear. */
  readonly sparkles: readonly Point[];
}

const SPOT_LIGHT: Readonly<Record<ChronicleSpot, SpotLight>> = {
  medals: {
    center: [130, 290],
    radius: 170,
    sparkles: MEDALS.map(([x, y]) => [x + 12, y - 12] as const),
  },
  book: {
    center: [395, 472],
    radius: 150,
    sparkles: [
      [326, 456],
      [366, 444],
      [424, 444],
      [464, 456],
      [395, 500],
    ],
  },
};

export function drawChronicle(ctx: Ctx, t: number, props: ChronicleSceneProps): void {
  if (!painting.ready) {
    drawStandIn(ctx, '#3B6658', '#6B3F24', 700);
    return;
  }
  painting.draw(ctx, 0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  drawCandlelight(ctx, t);
  drawMedals(ctx, t, props.medalsEarned);
  drawGlints(ctx, t);
  if (props.highlight) drawSpotLight(ctx, t, SPOT_LIGHT[props.highlight]);
  drawDust(ctx, t);
  if (props.showCreature !== false) drawPufek(ctx, t, props);
  vignette(ctx, ROOM_WIDTH, ROOM_HEIGHT, 0.3, 390, 450);
}

/** Each flame breathes on its own; together they light the wall above the lectern. */
function drawCandlelight(ctx: Ctx, t: number): void {
  let total = 0;
  CANDLE_FLAMES.forEach(([x, y], i) => {
    const flicker = 0.5 + 0.3 * wave(t, 5, i * 1.3) + 0.2 * wave(t, 11, i * 2.1);
    total += flicker;
    addGlow(ctx, x, y, 30 + 8 * flicker, '#FFC46B', 0.22 + 0.18 * flicker);
  });
  addGlow(ctx, 390, 110, 230, '#FFB347', 0.06 + 0.03 * (total / CANDLE_FLAMES.length));
}

/** Medals not earned yet turn into dark silhouettes; earned ones gleam. */
function drawMedals(ctx: Ctx, t: number, earned: number): void {
  MEDALS.forEach(([x, y], i) => {
    if (i < earned) {
      const k = loopPhase(t, 0.45, i * 0.29);
      sparkle(ctx, x - 9, y - 10, 11, k, '#FFFFFF', bump(k, 0, 0.3));
      return;
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, TAU);
    ctx.rect(x - 18, y - 60, 36, 40);
    ctx.clip();
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(x - 26, y - 62, 52, 88);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(28,16,12,0.5)';
    ctx.fillRect(x - 26, y - 62, 52, 88);
    ctx.restore();
  });
}

function drawGlints(ctx: Ctx, t: number): void {
  GLINTS.forEach(([x, y], i) => {
    const k = loopPhase(t, 0.4, i / GLINTS.length);
    sparkle(ctx, x, y, 12, k * 0.8, '#FFFFFF', bump(k, 0, 0.25));
  });
  addGlow(ctx, 722, 186, 40, '#7FC4FF', 0.18 + 0.1 * wave(t, 1));
}

/** A warm glow over the board or the book, with twinkles coming and going. */
function drawSpotLight(ctx: Ctx, t: number, light: SpotLight): void {
  addGlow(ctx, ...light.center, light.radius, '#FFE3A0', 0.3 + 0.08 * wave(t, 1));
  light.sparkles.forEach(([x, y], i) => {
    const k = loopPhase(t, 1, i / light.sparkles.length);
    const alpha = bump(k, 0, 1);
    addGlow(ctx, x, y, 26, '#FFF1B0', 0.5 * alpha);
    sparkle(ctx, x, y, 12 + 9 * k, 0.6 * k, '#FFF6C8', alpha);
  });
}

/** Specks of dust drift up through the candlelight. */
function drawDust(ctx: Ctx, t: number): void {
  for (let i = 0; i < 14; i++) {
    const k = loopPhase(t, 0.12 + 0.05 * hash01(i + 900), hash01(i + 901));
    const x = hashRange(i + 902, 60, 720) + Math.sin(TAU * k * 2 + i) * 14;
    const y = 640 - k * 520;
    const alpha = Math.sin(Math.PI * k) * (0.5 + 0.5 * wave(t, 3, i));
    dot(ctx, x, y, 1.8, `rgba(255,226,150,${0.75 * Math.max(0, alpha)})`);
  }
}

/** Pufek stands in front of the lectern. */
function drawPufek(ctx: Ctx, t: number, props: ChronicleSceneProps): void {
  const [x, y] = PUFEK_FEET;
  drawPaintedPufek(ctx, x, y, 1.05, props.creature, {
    t,
    look: [0.25, -0.15],
    blink: blink(t, 1.1),
  });
}
