import clockHourUrl from '../../assets/rooms/salon-clock-hour.webp';
import clockMinuteUrl from '../../assets/rooms/salon-clock-minute.webp';
import clockPendulumUrl from '../../assets/rooms/salon-clock-pendulum.webp';
import salonPaintingUrl from '../../assets/rooms/salon.webp';
import type { ClockFace } from '../../domain/time';
import { bump, clamp, hash01, hashRange, loopPhase, TAU, wave } from '../core/math';
import { addGlow, dot, ellipse, fill, stroke, vignette, type Ctx, type Point } from '../core/paint';
import { picture, type Picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import type { CreatureLook } from '../creature/creature';
import { drawPufek as drawStandingPufek } from '../creature/paintedPufek';
import { flameTongue } from '../props/flame';
import { drawStandIn, ROOM_HEIGHT, ROOM_WIDTH } from './common';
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
  drawTrophyShine,
  spinTurn,
  switchOn,
} from './salonFun';
import { drawSalonDesk, drawSalonPufek, salonPufekReady } from './salonPufek';
import {
  showOnce,
  showPhase,
  spotReaction,
  type SalonSpot,
  type SpotFocus,
  type SpotReaction,
} from './salonSpots';
import { drawWindow } from './salonWindow';

/*
 * The salon is a painted picture (1 scene unit = 2 px of the 1560 × 1920 image). Drawn on top,
 * at places measured on the painting: the fire (its strength shows the study streak), candles,
 * the string lights, the lantern, the desk calendar on the mantel (`salonCalendar.ts`), the
 * window with the sky of the moment (`salonWindow.ts`), the carved wall clock (its hands show
 * the real time and its pendulum swings — cut out of a separate painting), the portrait of
 * Pufek over the fireplace, and the desk lamp, which shines while he studies. Pufek himself —
 * in his armchair, or studying at the desk — is `salonPufek.ts`. Things the player points at
 * react (`salonSpots.ts`, `salonFun.ts`), and Pufek glances at them.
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
  if (!painting.ready || !salonPufekReady()) {
    drawStandIn(ctx, '#C98F7A', '#7A4A35', 680);
    return;
  }
  const react = (spot: SalonSpot): SpotReaction => spotReaction(props.focuses, spot, t);
  painting.draw(ctx, 0, 0, SALON_WIDTH, SALON_HEIGHT);
  drawSalonDesk(ctx, t, props.activity);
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
  drawSalonPufek(ctx, t, props, react('pufek'));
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

/**
 * The desk lamp shines while Pufek studies; pointed at, it clicks on (flickering) and lights
 * the desk.
 */
function drawDeskLamp(ctx: Ctx, t: number, activity: SalonActivity, reaction: SpotReaction): void {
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
