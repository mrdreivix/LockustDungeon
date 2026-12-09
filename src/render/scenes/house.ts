import houseDayUrl from '../../assets/house/day.webp';
import houseNightUrl from '../../assets/house/night.webp';
import type { RoomId, RoomStatus } from '../../domain/house';
import { hash01, loopPhase, TAU, wave } from '../core/math';
import { mix } from '../core/color';
import {
  addGlow,
  circle,
  ellipse,
  fade,
  fill,
  sparkle,
  stroke,
  type Ctx,
  type Point,
} from '../core/paint';
import { picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import { padlock } from '../props/decor';
import { snow } from '../props/snow';
import { drawArmory } from './armory';
import { drawCellar } from './cellar';
import { drawChronicle, type ChronicleSceneProps } from './chronicle';
import { ROOM_WIDTH, type RoomSceneProps } from './common';
import { drawKitchen } from './kitchen';
import { drawSalon, type SalonSceneProps } from './salon';
import { drawShop } from './shop';
import { drawWardrobe } from './wardrobe';

/*
 * Pufek's house is painted twice — by day and by night (1 scene unit = 2 px of the
 * 1560 × 1936 pictures) — and the two blend as the real sky darkens. Each game room shows
 * through its room of the house as a live miniature of the room's own picture: the salon with
 * Pufek resting or studying, the other rooms waiting for him (the shopkeeper stays in his
 * shop). Closed rooms are greyed out with a padlock, rooms still to be built keep the
 * painting and get a plus. Fires, the street lamp, stars, smoke and snow move on top.
 */

export const HOUSE_WIDTH = 780;
export const HOUSE_HEIGHT = 968;

export interface HouseSceneProps {
  /** 0 at night … 1 in daytime; the two paintings blend in between. */
  readonly daylight: number;
  readonly statuses: Readonly<Record<RoomId, RoomStatus>>;
  /** The live salon: Pufek is at home there, so the house shows what he is doing. */
  readonly salon: SalonSceneProps;
  /** The Chronicle's medals (Pufek himself is shown only in the salon). */
  readonly chronicle: ChronicleSceneProps;
}

export const houseScene: Scene<HouseSceneProps> = {
  width: HOUSE_WIDTH,
  height: HOUSE_HEIGHT,
  draw: drawHouse,
};

const dayPicture = picture(houseDayUrl);
const nightPicture = picture(houseNightUrl);

/** Where each game room is in the painting — also the tappable areas on top of it. */
export const HOUSE_ROOM_RECTS: Readonly<Record<RoomId, Rect>> = {
  attic: { x: 100, y: 255, width: 580, height: 137 },
  shop: { x: 100, y: 403, width: 152, height: 157 },
  salon: { x: 263, y: 403, width: 240, height: 157 },
  wardrobe: { x: 520, y: 403, width: 160, height: 157 },
  chronicle: { x: 100, y: 580, width: 190, height: 133 },
  kitchen: { x: 303, y: 580, width: 167, height: 133 },
  armory: { x: 487, y: 580, width: 200, height: 133 },
  greenhouse: { x: 700, y: 585, width: 80, height: 128 },
  cellar: { x: 180, y: 737, width: 427, height: 168 },
};

/** Rooms that show a miniature of their own picture (the others keep the painting). */
type MiniatureRoom = Exclude<RoomId, 'attic' | 'greenhouse'>;

/**
 * Each miniature is its room's picture scaled to the width of the room in the house; this is
 * the top of the band that shows (in the room picture's units), chosen to frame its best part.
 */
const MINIATURE_TOP: Readonly<Record<MiniatureRoom, number>> = {
  salon: 250,
  kitchen: 210,
  chronicle: 60,
  wardrobe: 40,
  cellar: 360,
  armory: 300,
  shop: 0,
};

/** The attic is the whole space under the roof, gable included. */
const ATTIC_OUTLINE: readonly Point[] = [
  [100, 392],
  [100, 330],
  [388, 108],
  [680, 330],
  [680, 392],
];
/** The house's silhouette: snow falls only around it. */
const HOUSE_OUTLINE: readonly Point[] = [
  [95, 760],
  [95, 345],
  [18, 345],
  [388, 58],
  [765, 335],
  [690, 345],
  [690, 760],
];

/** The attic's fireplace; the miniatures bring their own lights. */
const LIGHTS: readonly (readonly [number, number, number, string])[] = [[190, 360, 60, '#FF9A3C']];
const STARS: readonly Point[] = [
  [65, 68],
  [245, 66],
  [293, 91],
  [140, 152],
  [94, 196],
  [56, 199],
  [39, 248],
  [431, 34],
  [509, 32],
  [519, 107],
  [662, 192],
  [742, 31],
  [720, 167],
  [746, 186],
  [727, 225],
];
const MOON: Point = [695, 82];
const STREET_LAMP: Point = [31, 490];
const CHIMNEY: Point = [590, 128];

/** Far enough to fill any letterbox around the picture. */
const BLEED = 1500;
/** Average colours along the top (sky) and bottom (soil) edges of the two paintings. */
const EDGE_COLORS = {
  day: { sky: '#CDE7F9', soil: '#44283A' },
  night: { sky: '#252350', soil: '#412436' },
} as const;

export function drawHouse(ctx: Ctx, t: number, props: HouseSceneProps): void {
  const night = 1 - props.daylight;
  if (!dayPicture.ready || !nightPicture.ready) {
    ctx.fillStyle = night > 0.5 ? '#1D1B4A' : '#BFD9EE';
    ctx.fillRect(-BLEED, -BLEED, HOUSE_WIDTH + 2 * BLEED, HOUSE_HEIGHT + 2 * BLEED);
    return;
  }
  if (night > 0) nightPicture.draw(ctx, 0, 0, HOUSE_WIDTH, HOUSE_HEIGHT, BLEED);
  if (props.daylight > 0) {
    ctx.save();
    ctx.globalAlpha = props.daylight;
    dayPicture.draw(ctx, 0, 0, HOUSE_WIDTH, HOUSE_HEIGHT, BLEED);
    ctx.restore();
  }

  drawLetterbox(ctx, props.daylight);
  drawLights(ctx, t, night);
  drawSmoke(ctx, t, night);
  if (night > 0) drawNightSky(ctx, t, night);
  drawMiniatures(ctx, t, props, night);
  drawRoomStatuses(ctx, props.statuses);
  drawSnowAround(ctx, t);
}

/** Pufek is at home in the salon; the other rooms are shown waiting for him. */
function drawMiniatures(ctx: Ctx, t: number, props: HouseSceneProps, night: number): void {
  const empty: RoomSceneProps = { creature: props.salon.creature, showCreature: false };
  const rooms: readonly (readonly [MiniatureRoom, (ctx: Ctx) => void])[] = [
    ['salon', (c) => drawSalon(c, t, props.salon)],
    ['kitchen', (c) => drawKitchen(c, t, { ...empty, daylight: props.daylight })],
    ['chronicle', (c) => drawChronicle(c, t, { ...props.chronicle, showCreature: false })],
    ['wardrobe', (c) => drawWardrobe(c, t, empty)],
    ['cellar', (c) => drawCellar(c, t, empty)],
    ['armory', (c) => drawArmory(c, t, { ...empty, daylight: props.daylight })],
    ['shop', (c) => drawShop(c, t, { ...empty, daylight: props.daylight })],
  ];
  for (const [room, paint] of rooms) {
    const rect = HOUSE_ROOM_RECTS[room];
    const scale = rect.width / ROOM_WIDTH;
    ctx.save();
    roomPath(ctx, room, rect);
    ctx.clip();
    ctx.save();
    ctx.translate(rect.x, rect.y);
    ctx.scale(scale, scale);
    ctx.translate(0, -MINIATURE_TOP[room]);
    paint(ctx);
    ctx.restore();
    // the floor above casts a soft shadow; at night the rooms dim a little, like the painting
    const shadow = ctx.createLinearGradient(0, rect.y, 0, rect.y + 22);
    shadow.addColorStop(0, 'rgba(24,10,24,0.5)');
    shadow.addColorStop(1, 'rgba(24,10,24,0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(rect.x, rect.y, rect.width, 22);
    if (night > 0) {
      ctx.fillStyle = `rgba(28,22,70,${0.2 * night})`;
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    }
    ctx.restore();
  }
}

/**
 * Above and below the picture (on tall screens) the sky and the soil simply go on: plain
 * colours fading in, instead of the stretched edge pixels.
 */
function drawLetterbox(ctx: Ctx, daylight: number): void {
  const sky = mix(EDGE_COLORS.night.sky, EDGE_COLORS.day.sky, daylight);
  const soil = mix(EDGE_COLORS.night.soil, EDGE_COLORS.day.soil, daylight);
  const fadeIn = 24;
  const top = ctx.createLinearGradient(0, -fadeIn, 0, 0);
  top.addColorStop(0, sky);
  top.addColorStop(1, `${sky}00`);
  ctx.fillStyle = sky;
  ctx.fillRect(-BLEED, -BLEED, HOUSE_WIDTH + 2 * BLEED, BLEED - fadeIn);
  ctx.fillStyle = top;
  ctx.fillRect(-BLEED, -fadeIn, HOUSE_WIDTH + 2 * BLEED, fadeIn);
  const bottom = ctx.createLinearGradient(0, HOUSE_HEIGHT, 0, HOUSE_HEIGHT + fadeIn);
  bottom.addColorStop(0, `${soil}00`);
  bottom.addColorStop(1, soil);
  ctx.fillStyle = bottom;
  ctx.fillRect(-BLEED, HOUSE_HEIGHT, HOUSE_WIDTH + 2 * BLEED, fadeIn);
  ctx.fillStyle = soil;
  ctx.fillRect(-BLEED, HOUSE_HEIGHT + fadeIn, HOUSE_WIDTH + 2 * BLEED, BLEED);
}

/** Fires flicker and the portal breathes — brighter when it is dark outside. */
function drawLights(ctx: Ctx, t: number, night: number): void {
  LIGHTS.forEach(([x, y, radius, color], i) => {
    const flicker = 0.5 + 0.3 * wave(t, 4, i * 1.7) + 0.2 * wave(t, 9, i * 2.3);
    const strength = (0.12 + 0.18 * night) * (0.6 + 0.4 * flicker);
    addGlow(ctx, x, y, radius * (0.9 + 0.2 * flicker), color, strength);
  });
}

function drawSmoke(ctx: Ctx, t: number, night: number): void {
  const [x, y] = CHIMNEY;
  for (let i = 0; i < 4; i++) {
    const k = loopPhase(t, 0.35, i / 4);
    ctx.save();
    fade(ctx, Math.sin(Math.PI * k) * (0.18 + 0.12 * night));
    ellipse(ctx, x - 40 * k + Math.sin(TAU * k + i) * 8, y - 120 * k, 9 + 16 * k, 7 + 11 * k);
    fill(ctx, night > 0.5 ? '#C9C3E0' : '#FFFFFF');
    ctx.restore();
  }
}

function drawNightSky(ctx: Ctx, t: number, night: number): void {
  addGlow(ctx, ...MOON, 90, '#FFF2C4', 0.18 * night);
  STARS.forEach(([x, y], i) => {
    const k = 0.5 + 0.5 * wave(t, 0.5 + hash01(i + 40), i * 2.1);
    sparkle(ctx, x, y, 5 + 4 * k, 0.3, '#FFF6D8', night * k);
  });
  const [lx, ly] = STREET_LAMP;
  const flicker = 0.85 + 0.15 * wave(t, 6);
  addGlow(ctx, lx, ly, 80, '#FFC46B', 0.4 * night * flicker);
}

/** Locked rooms turn grey with a padlock; rooms still to be built get a plus. */
function drawRoomStatuses(ctx: Ctx, statuses: Readonly<Record<RoomId, RoomStatus>>): void {
  for (const [room, rect] of Object.entries(HOUSE_ROOM_RECTS) as [RoomId, Rect][]) {
    const status = statuses[room];
    if (status === 'available') continue;
    ctx.save();
    roomPath(ctx, room, rect);
    ctx.clip();
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(rect.x, 0, rect.width, HOUSE_HEIGHT);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(26,18,46,0.48)';
    ctx.fillRect(rect.x, 0, rect.width, HOUSE_HEIGHT);
    ctx.restore();

    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2 + 6;
    if (status === 'locked') padlock(ctx, cx, cy, 0.9);
    else buildBadge(ctx, cx, cy);
  }
}

function roomPath(ctx: Ctx, room: RoomId, rect: Rect): void {
  ctx.beginPath();
  if (room === 'attic') {
    ATTIC_OUTLINE.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
  } else if (room === 'cellar') {
    ctx.roundRect(rect.x, rect.y, rect.width, rect.height, [0, 0, 40, 40]);
  } else {
    ctx.rect(rect.x, rect.y, rect.width, rect.height);
  }
}

/** A dashed circle with a plus: room for an extension. */
function buildBadge(ctx: Ctx, x: number, y: number): void {
  circle(ctx, x, y, 20);
  fill(ctx, 'rgba(22,12,44,0.72)');
  ctx.save();
  ctx.setLineDash([5, 4]);
  circle(ctx, x, y, 20);
  stroke(ctx, 'rgba(255,255,255,0.85)', 2.5);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(x - 8, y);
  ctx.lineTo(x + 8, y);
  ctx.moveTo(x, y - 8);
  ctx.lineTo(x, y + 8);
  ctx.lineCap = 'round';
  stroke(ctx, '#FFFFFF', 3.5);
}

function drawSnowAround(ctx: Ctx, t: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(-BLEED, -BLEED, HOUSE_WIDTH + 2 * BLEED, 760 + BLEED);
  HOUSE_OUTLINE.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.clip('evenodd');
  snow(ctx, 0, 0, HOUSE_WIDTH, 760, t, 60, 41, 2.4, 0.85);
  ctx.restore();
}
