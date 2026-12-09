import clockHourUrl from '../../assets/rooms/salon-clock-hour.webp';
import clockMinuteUrl from '../../assets/rooms/salon-clock-minute.webp';
import clockPendulumUrl from '../../assets/rooms/salon-clock-pendulum.webp';
import salonPufekEyesClosedUrl from '../../assets/rooms/salon-pufek-eyes-closed.webp';
import salonPufekEyesHappyUrl from '../../assets/rooms/salon-pufek-eyes-happy.webp';
import salonPufekHeadUrl from '../../assets/rooms/salon-pufek-head.webp';
import salonPufekKeyUrl from '../../assets/rooms/salon-pufek-key.webp';
import salonPufekLeavesUrl from '../../assets/rooms/salon-pufek-leaves.webp';
import salonDeskAuraUrl from '../../assets/rooms/salon-desk-aura.webp';
import salonDeskChairUrl from '../../assets/rooms/salon-desk-chair.webp';
import salonDeskEmptyChairUrl from '../../assets/rooms/salon-desk-empty-chair.webp';
import salonDeskKeyUrl from '../../assets/rooms/salon-desk-key.webp';
import salonDeskPawUrl from '../../assets/rooms/salon-desk-paw.webp';
import salonDeskPufekUrl from '../../assets/rooms/salon-desk-pufek.webp';
import salonPufekScarfUrl from '../../assets/rooms/salon-pufek-scarf.webp';
import salonPaintingUrl from '../../assets/rooms/salon.webp';
import type { ClockFace } from '../../domain/time';
import { bump, clamp, hash01, hashRange, loopPhase, TAU, wave } from '../core/math';
import {
  addGlow,
  dot,
  sparkle,
  ellipse,
  fill,
  stroke,
  vignette,
  type Ctx,
  type Point,
} from '../core/paint';
import { picture, type Picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import type { CreatureLook } from '../creature/creature';
import { drawPufek as drawStandingPufek } from '../creature/paintedPufek';
import { lyingBook } from '../props/decor';
import { flameTongue } from '../props/flame';
import { blink, drawStandIn, ROOM_HEIGHT, ROOM_WIDTH } from './common';
import { drawSalonCalendar } from './salonCalendar';
import {
  drawBookLetters,
  drawClockNotes,
  drawFireflies,
  drawLampBeam,
  drawMapTrail,
  drawPeekingMouse,
  drawPlantButterfly,
  drawPortraitLove,
  drawPotSprout,
  drawPufekHearts,
  drawTrophyShine,
  spinTurn,
  switchOn,
} from './salonFun';
import {
  showOnce,
  showPhase,
  SPOT_GAZE,
  spotReaction,
  lookedAtSpot,
  type SalonSpot,
  type SpotFocus,
  type SpotReaction,
} from './salonSpots';
import { drawWindow } from './salonWindow';

/*
 * The salon is a painted picture (1 scene unit = 2 px of the 1560 × 1920 image). Drawn on top,
 * at places measured on the painting: the fire (its strength shows the study streak), candles,
 * the string lights, the lantern, the desk calendar on the mantel (`salonCalendar.ts`), the
 * window with the sky of the moment (`salonWindow.ts`),
 * the carved wall clock (its hands show the real time and its pendulum swings — cut out of a
 * separate painting), the desk lamp while studying. Pufek is painted in, in his armchair under
 * the blanket with a mug of cocoa; the pieces of him that move are cut out of the same
 * painting (his head with the whole beret, the leaves on it, the key): he breathes, blinks,
 * smiles with his eyes, and the key and the leaves sway; steam rises from his cocoa. Things
 * the player points at react (`salonSpots.ts`, `salonFun.ts`), and Pufek glances at them.
 */

export const SALON_WIDTH = ROOM_WIDTH;
export const SALON_HEIGHT = ROOM_HEIGHT;

/** What Pufek is doing: lounging with cocoa, studying a book, or on a cocoa break. */
export type SalonActivity = 'resting' | 'studying' | 'onBreak';

export interface SalonSceneProps {
  readonly activity: SalonActivity;
  /** Flame strength: ~0.5 glowing embers … 1.3 roaring fire. */
  readonly fire: number;
  /** The local time the wall clock shows. */
  readonly clock: ClockFace;
  /** How light it is outside: 0 night … 1 day. The window shows that sky. */
  readonly daylight: number;
  readonly creature: CreatureLook;
  /** Things the player points at or taps (none on the house map); they react. */
  readonly focuses?: readonly SpotFocus[];
  /** Something planned for today is not ticked off yet: a pin sticks in the calendar's page. */
  readonly calendarReminder?: boolean;
}

export const salonScene: Scene<SalonSceneProps> = {
  width: SALON_WIDTH,
  height: SALON_HEIGHT,
  draw: drawSalon,
};

const painting = picture(salonPaintingUrl);

/** A piece of the painted Pufek and the rectangle it covers. */
interface PufekPiece {
  readonly picture: Picture;
  readonly rect: Rect;
}
const pufekPiece = (url: string, rect: Rect): PufekPiece => ({ picture: picture(url), rect });

/**
 * The pieces of Pufek that move, cut out of the painting (scene units): his head with the
 * beret and the ears, the leaves on the beret, the key on its hook, and his eyes shut or
 * smiling, painted over the open ones. The scarf is drawn again over the head's lower edge,
 * so the head can drift under it (the painting has a band inside every moving outline painted
 * over with what is around it). His paws go over the book he reads.
 */
const PUFEK = {
  head: pufekPiece(salonPufekHeadUrl, { x: 304, y: 444, width: 222, height: 154 }),
  leaves: pufekPiece(salonPufekLeavesUrl, { x: 414, y: 419, width: 71, height: 43 }),
  key: pufekPiece(salonPufekKeyUrl, { x: 486, y: 502, width: 35, height: 49 }),
  scarf: pufekPiece(salonPufekScarfUrl, { x: 345, y: 551, width: 134, height: 72 }),
  eyesClosed: pufekPiece(salonPufekEyesClosedUrl, { x: 353, y: 522, width: 86, height: 36 }),
  eyesHappy: pufekPiece(salonPufekEyesHappyUrl, { x: 353, y: 522, width: 86, height: 36 }),
} as const;
/**
 * While he studies, Pufek sits at the desk instead, seen from behind, reading: the armchair,
 * empty now (a patch blended into the painting), and Pufek on his chair with the book — a
 * cut-out set in front of the salon's own desk, with a soft shadow under the chair — plus the
 * pieces of him that move: the key on his beret and the paw on the book (the hand alone), and
 * the soft golden light of his focus, drawn behind him so that only its rim shows. When he is
 * in his armchair, his chair stands empty at the desk, just where he sits on it to study.
 */
const DESK = {
  emptyChair: pufekPiece(salonDeskEmptyChairUrl, { x: 559, y: 513, width: 119, height: 226 }),
  chair: pufekPiece(salonDeskChairUrl, { x: 296, y: 413, width: 246, height: 292 }),
  aura: pufekPiece(salonDeskAuraUrl, { x: 542, y: 381, width: 224, height: 192 }),
  pufek: pufekPiece(salonDeskPufekUrl, { x: 550, y: 396, width: 202, height: 351 }),
  key: pufekPiece(salonDeskKeyUrl, { x: 556, y: 435, width: 27, height: 45 }),
  paw: pufekPiece(salonDeskPawUrl, { x: 670, y: 519, width: 26, height: 27 }),
} as const;
const PUFEK_PIECES: readonly PufekPiece[] = [...Object.values(PUFEK), ...Object.values(DESK)];
/** At the desk: the key's hook on the beret, the paw's wrist, the star on the beret. */
const DESK_KEY_HOOK: Point = [573.65, 438.89];
const DESK_WRIST: Point = [679.95, 539.34];
const DESK_STAR: Point = [651, 441];
/** Where hearts rise from when he is at the desk. */
const DESK_HEAD_TOP: Point = [622, 402];
/** The head turns on his neck, the leaves on their stems, the key on its hook. */
const NECK: Point = [407.5, 580];
const LEAF_STEM: Point = [437.5, 452.5];
const KEY_HOOK: Point = [502, 511];
/** On a cocoa break, his book waits on the armrest. */
/** The middle of the cocoa in his mug: the steam rises from here. */
const COCOA: Point = [380, 596];
/** The wisps of steam: where each starts (across the cocoa), how high it climbs, how it curls. */
const STEAM_WISPS: readonly {
  readonly x: number;
  readonly height: number;
  readonly sway: number;
  readonly curls: number;
  readonly speed: number;
  readonly phase: number;
}[] = [
  { x: -6, height: 48, sway: 3.2, curls: 1.1, speed: 0.33, phase: 0 },
  { x: 4, height: 40, sway: 2.7, curls: 1.3, speed: 0.41, phase: 2.1 },
  { x: -1, height: 31, sway: 2.2, curls: 1.5, speed: 0.5, phase: 4.2 },
];
const BOOK_ON_ARMREST: Point = [468, 641];

const FIRE: Point = [128, 585];
const CANDLE_FLAMES: readonly Point[] = [
  [13, 266],
  [32, 240],
  [296, 257],
];
const BULBS: readonly Point[] = [
  [18, 41],
  [56, 54],
  [100, 64],
  [146, 68],
  [190, 68],
  [239, 61],
  [284, 47],
  [318, 39],
  [340, 56],
  [385, 66],
  [433, 66],
  [481, 60],
  [521, 49],
  [564, 51],
  [611, 62],
  [659, 66],
  [707, 62],
  [753, 53],
];
/** Where the painted candle flames start, and how tall they are. */
const CANDLE_WICKS: readonly (readonly [x: number, y: number, height: number])[] = [
  [13, 274, 15],
  [32, 251, 19],
  [296, 262, 17],
];
/** Pointed at, the string lights throw a party: a wave of light runs along them in colours. */
const PARTY_COLORS: readonly string[] = ['#FFD98A', '#FF9EC4', '#9EF5D2', '#B9A8FF'];
const LANTERN: Point = [104, 770];
const DESK_LAMP_LIGHT: Point = [688, 428];
/** Extra tongues of flame when the fire is pointed at: they stand on the logs. */
interface Tongue {
  readonly x: number;
  readonly height: number;
  readonly width: number;
}
const FIRE_BASE_Y = 612;
const FIRE_TONGUES: readonly Tongue[] = [
  { x: 92, height: 46, width: 22 },
  { x: 110, height: 70, width: 26 },
  { x: 128, height: 92, width: 30 },
  { x: 147, height: 74, width: 26 },
  { x: 165, height: 50, width: 22 },
];
/** Centre of Pufek's face: he glances from here at whatever is pointed at. */
const PUFEK_HEAD: Point = [395, 540];
/**
 * The wall clock is painted into the salon without its hands and pendulum; these are sprites
 * cut out of the same painting. Hands point at twelve, `pivot` is the clock's centre in them.
 */
const CLOCK: Point = [387.5, 145.5];
const clockHour = picture(clockHourUrl);
const clockMinute = picture(clockMinuteUrl);
const clockPendulum = picture(clockPendulumUrl);
interface Sprite {
  readonly width: number;
  readonly height: number;
  readonly pivotX: number;
  readonly pivotY: number;
}
const HOUR_HAND: Sprite = { width: 9.75, height: 21.6, pivotX: 4.88, pivotY: 21.04 };
const MINUTE_HAND: Sprite = { width: 6.45, height: 32.02, pivotX: 3.23, pivotY: 31.47 };
const PENDULUM: Sprite = { width: 25.65, height: 57.6, pivotX: 12.83, pivotY: 0 };
const PENDULUM_PIVOT: Point = [387.5, 198.9];
/** Centre of the bob below the pivot, and its radius. */
const BOB_DROP = 45;
const BOB_RADIUS = 12.6;
const HAND_DARK = '#2B1B16';

export function drawSalon(ctx: Ctx, t: number, props: SalonSceneProps): void {
  if (!painting.ready || PUFEK_PIECES.some((piece) => !piece.picture.ready)) {
    drawStandIn(ctx, '#C98F7A', '#7A4A35', 680);
    return;
  }
  const react = (spot: SalonSpot): SpotReaction => spotReaction(props.focuses, spot, t);
  painting.draw(ctx, 0, 0, SALON_WIDTH, SALON_HEIGHT);
  if (props.activity === 'studying') drawDeskPufek(ctx, t);
  else drawPiece(ctx, DESK.emptyChair);
  drawSalonCalendar(ctx, t, react('calendar'), props.calendarReminder ?? false);
  drawWindow(ctx, t, props.daylight, react('window'));
  drawPotSprout(ctx, t, react('sprout'));
  drawFire(ctx, t, props.fire, react('fire'));
  const lantern = react('lantern');
  drawLights(ctx, t, react('garland'), react('candles'), lantern);
  drawFireflies(ctx, t, lantern);
  const clock = react('clock');
  drawClock(ctx, t, props.clock, clock);
  drawClockNotes(ctx, clock);
  drawMapTrail(ctx, t, react('map'));
  drawPortrait(ctx, props.creature);
  drawPortraitLove(ctx, react('portrait'));
  drawTrophyShine(ctx, t, react('trophy'));
  drawDeskLamp(ctx, t, props.activity, react('deskLamp'));
  drawBookLetters(ctx, react('books'));
  drawPlantButterfly(ctx, t, react('plant'));
  drawPufek(ctx, t, props, react('pufek'));
  drawPeekingMouse(ctx, t, react('armchair'));
  vignette(ctx, SALON_WIDTH, SALON_HEIGHT, 0.32 + 0.12 * (1 - Math.min(1, props.fire)), 300, 600);
}

/**
 * The painted fire is dimmed for a weak streak and glows brighter, with more sparks,
 * for a strong one. Pointed at, it flares up: taller flames, a flash, sparks flying higher.
 */
function drawFire(ctx: Ctx, t: number, fire: number, reaction: SpotReaction): void {
  const [x, y] = FIRE;
  const boost = reaction.level;
  const strength = clamp(fire + 0.5 * boost, 0.4, 1.8);
  const embers = clamp((1 - strength) * 1.1, 0, 0.55);
  if (embers > 0) {
    const shade = ctx.createRadialGradient(x, y + 10, 10, x, y + 10, 90);
    shade.addColorStop(0, `rgba(40,14,8,${embers})`);
    shade.addColorStop(1, 'rgba(40,14,8,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(x - 100, y - 90, 200, 190);
  }
  const whoosh = boost * bump(showOnce(reaction.age, 0.9), 0, 1);
  const flicker = 0.5 + 0.3 * wave(t, 4) + 0.2 * wave(t, 9, 1.3);
  const glow = (0.12 + 0.1 * flicker) * strength + 0.3 * whoosh;
  addGlow(ctx, x, y, 120 + 50 * strength, '#FF9A3C', glow);
  addGlow(ctx, x + 20, 700, 240, '#FF9A3C', 0.12 * strength);
  if (boost > 0) {
    FIRE_TONGUES.forEach(({ x: fx, height, width }, i) => {
      const lick = 0.75 + 0.25 * wave(t, 5, i * 1.9) + 0.1 * wave(t, 11, i);
      const tall = height * (boost * lick + 0.35 * whoosh);
      flameTongue(ctx, fx, FIRE_BASE_Y, width, tall, 5 * wave(t, 3, i * 2.2), 0.65 * boost);
    });
  }
  drawSparks(ctx, t, Math.round(4 + 8 * (clamp(fire, 0.4, 1.3) - 0.4)), 0.6, 110, 1, 400);
  // flaring up, it throws more sparks, faster and higher (their speed never changes, so
  // they don't jump as the flare builds up — they fade in instead)
  if (boost > 0) drawSparks(ctx, t, 10, 1.1, 150, boost, 500);
}

function drawSparks(
  ctx: Ctx,
  t: number,
  count: number,
  speed: number,
  rise: number,
  alpha: number,
  seed: number,
): void {
  const [x, y] = FIRE;
  for (let i = 0; i < count; i++) {
    const k = loopPhase(t, speed, hash01(i + seed));
    const sx = x + hashRange(i + seed + 1, -45, 45) + Math.sin(TAU * k * 2 + i) * 8;
    const color = `rgba(255,${190 + 50 * k},110,${(1 - k) * alpha})`;
    dot(ctx, sx, y + 30 - k * rise, 2.4 * (1 - k) + 0.8, color);
  }
}

function drawLights(
  ctx: Ctx,
  t: number,
  garland: SpotReaction,
  candles: SpotReaction,
  lantern: SpotReaction,
): void {
  // a wave of colours runs along the string lights while they are pointed at
  const chase = showPhase(garland.age, 1.5, 0.5) * 1.5 - 0.25;
  const step = Number.isFinite(garland.age) ? Math.floor(garland.age * 2.5) : 0;
  BULBS.forEach(([x, y], i) => {
    const glow = 0.5 + 0.5 * wave(t, 1 + (i % 3) * 0.5, i * 1.9);
    addGlow(ctx, x, y, 20 + 6 * glow, '#FFD98A', 0.16 + 0.2 * glow);
    if (garland.level > 0) {
      const lit = clamp(1 - Math.abs(i / (BULBS.length - 1) - chase) * 5);
      const color = PARTY_COLORS[(i + step) % PARTY_COLORS.length] ?? '#FFD98A';
      addGlow(ctx, x, y, 18 + 16 * lit, color, garland.level * (0.3 + 0.5 * lit));
    }
  });
  CANDLE_FLAMES.forEach(([x, y], i) => {
    const flicker = 0.5 + 0.3 * wave(t, 5, i * 1.3) + 0.2 * wave(t, 11, i * 2.1);
    const r = 24 + 8 * flicker + 14 * candles.level;
    addGlow(ctx, x, y, r, '#FFC46B', 0.2 + 0.18 * flicker + 0.25 * candles.level);
  });
  if (candles.level > 0) {
    // the flames dance: taller, leaning this way and that
    CANDLE_WICKS.forEach(([x, y, height], i) => {
      const stretch = 1 + 0.7 * candles.level * (0.7 + 0.3 * wave(t, 6, i * 1.7));
      const lean = 3.5 * candles.level * wave(t, 3.5, i * 1.3);
      flameTongue(ctx, x, y, 7, height * stretch, lean, 0.8 * candles.level);
    });
  }
  const flicker = 0.5 + 0.3 * wave(t, 3) + 0.2 * wave(t, 7, 0.7);
  const glow = 0.18 + 0.12 * flicker + 0.3 * lantern.level;
  addGlow(ctx, ...LANTERN, 60 + 10 * flicker + 40 * lantern.level, '#FFC46B', glow);
}

/**
 * The hands show the real time (the second hand ticks); the pendulum swings once a second.
 * Pointed at, the hands whirl once round the dial (and land on the right time again) and the
 * pendulum swings wider.
 */
function drawClock(ctx: Ctx, t: number, time: ClockFace, reaction: SpotReaction): void {
  drawPendulum(ctx, t, 0.13 + 0.15 * reaction.level);
  const hours = (time.hours % 12) + time.minutes / 60 + time.seconds / 3600;
  const minutes = time.minutes + time.seconds / 60;
  const whirl = reaction.level > 0 ? spinTurn(reaction.age) : 0;
  drawHand(ctx, clockHour, HOUR_HAND, (hours / 12) * TAU + whirl / 12);
  drawHand(ctx, clockMinute, MINUTE_HAND, (minutes / 60) * TAU + whirl);
  const [cx, cy] = CLOCK;
  const second = (time.seconds / 60) * TAU;
  const [dx, dy] = [Math.sin(second), -Math.cos(second)];
  ctx.beginPath();
  ctx.moveTo(cx - dx * 6, cy - dy * 6);
  ctx.lineTo(cx + dx * 32, cy + dy * 32);
  ctx.lineCap = 'round';
  stroke(ctx, '#6E2A22', 0.9);
  dot(ctx, cx - dx * 5, cy - dy * 5, 1.3, '#6E2A22');
  // the cap over the hands
  dot(ctx, cx, cy, 2.9, HAND_DARK);
  dot(ctx, cx, cy, 1.9, '#7A5A3C');
  dot(ctx, cx - 0.6, cy - 0.7, 0.7, 'rgba(255,236,200,0.8)');
}

/** A hand sprite turned to `angle` (0 = twelve o'clock), with a soft shadow on the face. */
function drawHand(ctx: Ctx, sprite: Picture, hand: Sprite, angle: number): void {
  ctx.save();
  ctx.translate(...CLOCK);
  ctx.shadowColor = 'rgba(40,20,20,0.35)';
  ctx.shadowBlur = 2;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 1.5;
  ctx.rotate(angle);
  sprite.draw(ctx, -hand.pivotX, -hand.pivotY, hand.width, hand.height);
  ctx.restore();
}

function drawPendulum(ctx: Ctx, t: number, amplitude: number): void {
  const [px, py] = PENDULUM_PIVOT;
  const swing = amplitude * Math.sin(Math.PI * t);
  // the bob's soft shadow on the wall follows it
  const bobX = px - Math.sin(swing) * BOB_DROP;
  ellipse(ctx, bobX + 3, py + BOB_DROP + 4, BOB_RADIUS, BOB_RADIUS * 0.9);
  fill(ctx, 'rgba(40,18,40,0.18)');
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(swing);
  clockPendulum.draw(ctx, -PENDULUM.pivotX, -PENDULUM.pivotY, PENDULUM.width, PENDULUM.height);
  ctx.restore();
}

/** The desk lamp shines while studying; pointed at, it clicks on (flickering) and lights the desk. */
function drawDeskLamp(
  ctx: Ctx,
  t: number,
  activity: SalonActivity,
  reaction: SpotReaction,
): void {
  const studying = activity === 'studying';
  if (studying) addGlow(ctx, ...DESK_LAMP_LIGHT, 120, '#FFD27A', 0.3 + 0.05 * wave(t, 2));
  if (reaction.level > 0) {
    drawLampBeam(ctx, t, reaction.level * (studying ? 1 : switchOn(reaction.age)));
  }
}

/** The canvas inside the portrait's frame above the fireplace. */
const PORTRAIT_CANVAS: Rect = { x: 83.5, y: 226.5, width: 59, height: 61.5 };

/**
 * The portrait on the wall shows Pufek as he looks now: painted over the old picture inside
 * the frame, smiling with his eyes shut, a little dimmed to the salon's light.
 */
function drawPortrait(ctx: Ctx, creature: CreatureLook): void {
  const { x, y, width, height } = PORTRAIT_CANVAS;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  const backdrop = ctx.createLinearGradient(x, y, x + width, y + height);
  backdrop.addColorStop(0, '#9A8CA6');
  backdrop.addColorStop(1, '#7F7190');
  ctx.fillStyle = backdrop;
  ctx.fillRect(x, y, width, height);
  drawStandingPufek(ctx, x + width / 2, y + 74, 0.32, creature, { shadow: false, eyes: 'happy' });
  ctx.fillStyle = 'rgba(60,36,52,0.2)';
  ctx.fillRect(x, y, width, height);
  ctx.restore();
}

/** How the seated Pufek looks: where (−1…1 on both axes), with what eyes, bobbing how much. */
interface SeatedPose {
  readonly look: Point;
  readonly eyes: 'open' | 'happy';
  /** 0 = eyes open … 1 = closed (a blink). */
  readonly blink: number;
  /** A giggle bobs his head (scene units). */
  readonly bob: number;
}

/**
 * Pufek in his armchair, under the blanket, with cocoa (the painted mug); on a cocoa break his
 * book waits on the armrest. (Studying, he sits at the desk instead: `drawDeskPufek`.) He
 * breathes — his head rises and sinks a hair — and it turns a little towards what he looks
 * at; the leaves on his beret and the key sway on their own.
 */
function drawPufek(ctx: Ctx, t: number, props: SalonSceneProps, reaction: SpotReaction): void {
  if (props.activity === 'studying') {
    drawFocusSparks(ctx, t);
    drawPufekHearts(ctx, reaction, DESK_HEAD_TOP);
    return;
  }
  const pose = reactingPose(activityPose(props.activity, t), t, props, reaction);
  const breath = Math.sin((TAU * t) / 4.2);
  const drift = Math.sin((TAU * t) / 6.1 + 0.4);
  ctx.save();
  ctx.translate(1.2 * pose.look[0], -0.6 * breath + 0.9 * pose.look[1] + pose.bob);
  aroundPoint(ctx, NECK, 0.006 * drift + 0.003 * breath + 0.01 * pose.look[0]);
  drawPiece(ctx, PUFEK.head);
  if (pose.eyes === 'happy') drawPiece(ctx, PUFEK.eyesHappy);
  else drawPiece(ctx, PUFEK.eyesClosed, clamp(pose.blink * 2.5 - 0.5, 0, 1));
  ctx.save();
  aroundPoint(ctx, LEAF_STEM, 0.04 * Math.sin((TAU * t) / 2.7 + 0.9));
  drawPiece(ctx, PUFEK.leaves);
  ctx.restore();
  aroundPoint(ctx, KEY_HOOK, 0.06 * Math.sin((TAU * t) / 3.1) + 0.02 * drift);
  drawPiece(ctx, PUFEK.key);
  ctx.restore();
  drawPiece(ctx, PUFEK.scarf);
  drawSteam(ctx, t);
  if (props.activity === 'onBreak') lyingBook(ctx, ...BOOK_ON_ARMREST, 46, 9, '#C94F4F');
  drawPufekHearts(ctx, reaction);
}

/**
 * Pufek studying at the desk, from behind: the armchair stands empty, he reads on the chair.
 * The key on his beret swings on its hook, his paw on the book rocks from side to side as he
 * follows the lines (slowly along a line, quicker back to the next), and the star on his
 * beret glimmers. He is focused, and it shows: a soft golden light breathes round his head,
 * shoulders and book, and brightens a little each time a line's star reaches his beret
 * (`drawFocusSparks`).
 */
function drawDeskPufek(ctx: Ctx, t: number): void {
  drawPiece(ctx, DESK.chair);
  const { flare } = readLine(t);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawPiece(ctx, DESK.aura, 0.36 + 0.09 * Math.sin((TAU * t) / 4.8) + 0.2 * flare);
  ctx.restore();
  drawPiece(ctx, DESK.pufek);
  ctx.save();
  const swing = 0.07 * Math.sin((TAU * t) / 2.9) + 0.02 * Math.sin((TAU * t) / 7.3);
  aroundPoint(ctx, DESK_KEY_HOOK, swing);
  drawPiece(ctx, DESK.key);
  ctx.restore();
  ctx.save();
  aroundPoint(ctx, DESK_WRIST, readingRock(t));
  drawPiece(ctx, DESK.paw);
  ctx.restore();
  drawStarGlimmer(ctx, t, flare);
}

/** Lines of the book take this long each: the paw follows one, then goes back for the next. */
const LINE_SECONDS = 3.2;
/** Where in a line's time the paw reaches its end (the rest is the way back). */
const LINE_END = 0.78;

/** The paw's tilt while reading: from left to right along a line, then back, softly. */
function readingRock(t: number): number {
  const phase = (t / LINE_SECONDS) % 1;
  const along =
    phase < LINE_END
      ? smoothstep(phase / LINE_END)
      : 1 - smoothstep((phase - LINE_END) / (1 - LINE_END));
  return 0.1 * (2 * along - 1) + 0.015 * Math.sin((TAU * t) / 0.9);
}

function smoothstep(x: number): number {
  const k = clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
}

/** A read line's star flies from the page to his beret in this long. */
const STAR_FLIGHT = 1.5;

interface ReadLine {
  /** The line read last (its number picks where on the page its star starts). */
  readonly line: number;
  /** How far that line's star has flown, 0…1; null once it has reached the beret. */
  readonly flight: number | null;
  /** The beret's flash as a star arrives: 1 right then, gone within a second. */
  readonly flare: number;
  /** Seconds since the last star reached the beret. */
  readonly sinceArrival: number;
}

/** Where the reading is: each line ends as the paw gets to its right side. */
function readLine(t: number): ReadLine {
  const since = t - LINE_END * LINE_SECONDS;
  const line = Math.floor(since / LINE_SECONDS);
  const sinceEnd = since - line * LINE_SECONDS;
  const flying = sinceEnd < STAR_FLIGHT;
  const sinceArrival = flying ? sinceEnd + LINE_SECONDS - STAR_FLIGHT : sinceEnd - STAR_FLIGHT;
  return {
    line,
    flight: flying ? sinceEnd / STAR_FLIGHT : null,
    flare: clamp(1 - sinceArrival / 1.1) ** 2,
    sinceArrival,
  };
}

/** The little star on his beret: a soft glow that swells and fades, now and then a twinkle. */
function drawStarGlimmer(ctx: Ctx, t: number, flare: number): void {
  const [x, y] = DESK_STAR;
  const pulse = 0.5 + 0.5 * Math.sin((TAU * t) / 2.4);
  addGlow(ctx, x, y, 13 + 4 * pulse + 9 * flare, '#FFE89A', 0.35 + 0.35 * pulse + 0.45 * flare);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.2);
  ctx.scale(1 + 0.18 * flare, 1 + 0.18 * flare);
  starPath(ctx, 6.4, 2.9);
  ctx.lineJoin = 'round';
  // flashing, it goes paler (nearly white) and fully opaque
  const warm = (from: number, to: number): number => Math.round(from + (to - from) * flare);
  const opacity = 0.85 + 0.15 * Math.max(pulse, flare);
  ctx.fillStyle = `rgba(255,${warm(236, 252)},${warm(140, 230)},${opacity})`;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(120,80,30,0.8)';
  ctx.stroke();
  ctx.restore();
  const twinkle = Math.max(Math.max(0, Math.sin((TAU * t) / 3.7)) ** 12, flare);
  if (twinkle > 0.02) {
    const color = `rgba(255,250,220,${twinkle})`;
    sparkle(ctx, x + 4, y - 4, 7 * twinkle + 3 * flare, 0.3 + 0.6 * flare, color);
  }
}

/** A five-pointed star round the origin (a path, to be filled). */
function starPath(ctx: Ctx, outer: number, inner: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  ctx.closePath();
}

/** Tiny twinkles that rise off the pages now and then while he reads. */
const BOOK_GLINTS: readonly {
  readonly x: number;
  readonly y: number;
  readonly period: number;
  readonly phase: number;
}[] = [
  { x: 699, y: 517, period: 3.1, phase: 0.05 },
  { x: 715, y: 511, period: 3.7, phase: 0.45 },
  { x: 729, y: 518, period: 2.9, phase: 0.7 },
  { x: 707, y: 523, period: 4.3, phase: 0.25 },
  { x: 722, y: 514, period: 3.4, phase: 0.9 },
];

/**
 * His focus, as light: tiny twinkles rise off the pages, and at the end of every line a little
 * star pops up from the page, flies in an arc over his shoulder and lands on the star of his
 * beret, which flashes (the light round him brightens with it: `drawDeskPufek`).
 */
function drawFocusSparks(ctx: Ctx, t: number): void {
  BOOK_GLINTS.forEach((glint, i) => {
    const cycle = t / glint.period + glint.phase;
    const k = Math.floor(cycle);
    const p = cycle - k;
    const x = glint.x + hashRange(k * 13 + i, -6, 6) + 2.5 * Math.sin(p * 5 + i);
    const y = glint.y - 34 * p;
    const alpha = 0.9 * bump(p, 0, 1) ** 1.4;
    const size = (3.4 + 2 * hash01(k * 5 + i)) * (0.5 + 0.5 * Math.sin(Math.PI * p));
    addGlow(ctx, x, y, 3 * size, '#FFE7A0', 0.35 * alpha);
    twinkle(ctx, x, y, size, 0.6 * Math.sin(1.3 * p + i), alpha);
  });
  const { line, flight, sinceArrival } = readLine(t);
  if (flight !== null) drawLineStar(ctx, line, flight);
  // the star lands with a tiny burst of sparks round the beret's star
  if (sinceArrival < 0.6) {
    const e = sinceArrival / 0.6;
    for (let i = 0; i < 5; i++) {
      const angle = (i * TAU) / 5 + line * 0.7;
      const reach = 7 + 13 * (1 - (1 - e) ** 2);
      const [x, y] = DESK_STAR;
      const [sx, sy] = [x + reach * Math.cos(angle), y + reach * Math.sin(angle)];
      twinkle(ctx, sx, sy, 3 * (1 - e) + 0.8, angle, (1 - e) ** 1.5);
    }
  }
}

/**
 * A little four-pointed star, pale gold with a thin warm outline, so that it shows on the light
 * page and the lamp-lit wall as well as on the dark.
 */
function twinkle(ctx: Ctx, x: number, y: number, r: number, rotation: number, alpha: number): void {
  if (alpha <= 0.01 || r <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha *= clamp(alpha);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    ctx.quadraticCurveTo(0, 0, r * Math.cos(a + Math.PI / 2), r * Math.sin(a + Math.PI / 2));
  }
  ctx.closePath();
  ctx.fillStyle = '#FFF3C4';
  ctx.fill();
  ctx.lineWidth = Math.min(0.8, 0.18 * r);
  ctx.strokeStyle = 'rgba(176,118,40,0.75)';
  ctx.stroke();
  ctx.restore();
}

/**
 * Where a line's star is along its flight (0…1): up from the end of the line, over his shoulder
 * and down onto the beret's star.
 */
function lineStarAt(line: number, s: number): Point {
  const from: Point = [hashRange(line * 7.1 + 1, 722, 737), hashRange(line * 7.1 + 2, 509, 519)];
  const [tx, ty] = DESK_STAR;
  const control: Point = [Math.max(from[0], tx) + 4, Math.min(from[1], ty) - 30];
  const u = 1 - s;
  return [
    u * u * from[0] + 2 * u * s * control[0] + s * s * tx,
    u * u * from[1] + 2 * u * s * control[1] + s * s * ty,
  ];
}

function drawLineStar(ctx: Ctx, line: number, flight: number): void {
  const along = (f: number): number => smoothstep(clamp(f));
  // it pops up (a little past full size), flies, and shrinks into the beret's star at the end
  const pop = clamp(flight / 0.14);
  const grow = pop < 1 ? pop * (1 + 0.35 * Math.sin(Math.PI * pop)) : 1;
  const scale = grow * (1 - 0.55 * smoothstep((flight - 0.82) / 0.18));
  const [px, py] = lineStarAt(line, 0);
  addGlow(ctx, px, py, 16, '#FFE7A0', 0.45 * clamp(1 - flight / 0.3));
  for (let k = 6; k >= 1; k--) {
    const [x, y] = lineStarAt(line, along(flight - 0.028 * k));
    const fade = (1 - k / 7) * clamp((flight - 0.028 * k) / 0.1);
    addGlow(ctx, x, y, 5 - 0.45 * k, '#FFE39A', 0.5 * fade);
  }
  const [x, y] = lineStarAt(line, along(flight));
  addGlow(ctx, x, y, 16 * scale, '#FFE39A', 0.65);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(2.4 * flight - 0.3);
  ctx.scale(scale, scale);
  starPath(ctx, 6.2, 2.7);
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(255,246,200,0.95)';
  ctx.fill();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = 'rgba(190,130,40,0.7)';
  ctx.stroke();
  ctx.restore();
  if (pop < 1) sparkle(ctx, px, py, 9 * Math.sin(Math.PI * pop), 0.4, '#FFF8DC', 0.9);
}

/**
 * Steam rising from the cocoa all the time: thin wisps that curl as they climb (their curls
 * travel upwards), sway in the warm air and fade out at the top; each one thickens and thins
 * on its own, so the steam never looks the same twice.
 */
function drawSteam(ctx: Ctx, t: number): void {
  const segments = 18;
  ctx.save();
  ctx.lineCap = 'round';
  STEAM_WISPS.forEach((wisp, i) => {
    const strength = 0.72 + 0.28 * Math.sin((TAU * t) / (3.3 + 0.7 * i) + 1.7 * i);
    const height = wisp.height * (0.88 + 0.12 * Math.sin((TAU * t) / 4.6 + i));
    const point = (s: number): Point => [
      COCOA[0] +
        wisp.x +
        wisp.sway * (0.35 + s) * Math.sin(TAU * (wisp.curls * s - wisp.speed * t) + wisp.phase) +
        1.4 * s * Math.sin((TAU * t) / 4.1),
      COCOA[1] - height * s,
    ];
    for (const [width, alpha] of [
      [4.8, 0.16],
      [1.9, 0.82],
    ] as const) {
      ctx.lineWidth = width;
      for (let j = 0; j < segments; j++) {
        const s0 = j / segments;
        const s1 = (j + 1) / segments;
        const mid = (s0 + s1) / 2;
        // fading in just above the cocoa, out towards the top
        const fade = clamp(mid / 0.18) * (1 - mid) ** 1.4;
        ctx.strokeStyle = `rgba(255,251,242,${alpha * strength * fade})`;
        ctx.beginPath();
        ctx.moveTo(...point(s0));
        ctx.lineTo(...point(s1));
        ctx.stroke();
      }
    }
  });
  ctx.restore();
}

/** Turns the canvas by `angle` around `point` (the point stays put). */
function aroundPoint(ctx: Ctx, [x, y]: Point, angle: number): void {
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.translate(-x, -y);
}

function drawPiece(ctx: Ctx, { picture: piece, rect }: PufekPiece, alpha = 1): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  piece.draw(ctx, rect.x, rect.y, rect.width, rect.height);
  ctx.restore();
}

/**
 * Pointed at himself, Pufek giggles (or, reading, looks up from the book). Otherwise he glances
 * at whatever else is pointed at — unless he is busy with his book.
 */
function reactingPose(
  pose: SeatedPose,
  t: number,
  props: SalonSceneProps,
  reaction: SpotReaction,
): SeatedPose {
  const studying = props.activity === 'studying';
  if (reaction.level > 0.05) {
    if (studying) return { ...pose, look: [0, -0.3], eyes: 'open' };
    return { ...pose, eyes: 'happy', bob: pose.bob + 1.3 * reaction.level * wave(t, 3) };
  }
  const looked = lookedAtSpot(props.focuses, t);
  if (studying || !looked || looked.spot === 'pufek') return pose;
  const [tx, ty] = SPOT_GAZE[looked.spot];
  const dx = tx - PUFEK_HEAD[0];
  const dy = ty - PUFEK_HEAD[1];
  const length = Math.hypot(dx, dy) || 1;
  const k = looked.level;
  const [lookX, lookY] = pose.look;
  return {
    ...pose,
    look: [lookX + (0.95 * (dx / length) - lookX) * k, lookY + (0.95 * (dy / length) - lookY) * k],
    eyes: k > 0.3 ? 'open' : pose.eyes,
  };
}

/**
 * Resting, he smiles with his eyes shut most of the time and now and then opens them; reading,
 * he looks down at the book; on a break he smiles.
 */
function activityPose(activity: SalonActivity, t: number): SeatedPose {
  if (activity === 'onBreak') return { look: [0.2, 0.2], eyes: 'happy', blink: 0, bob: 0 };
  return {
    look: [0.1, 0.3],
    eyes: t % 7 < 4.6 ? 'happy' : 'open',
    blink: blink(t, 5.6, 7),
    bob: 0,
  };
}
