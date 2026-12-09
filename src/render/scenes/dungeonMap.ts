import { FLOOR_COUNT, FLOORS_PER_LAND, type LandId } from '../../domain/dungeon';
import { bump, hash01, hashRange, loopPhase, TAU, wave } from '../core/math';
import {
  addGlow,
  circle,
  dot,
  ellipse,
  fill,
  OUTLINE,
  roundRect,
  sparkle,
  stroke,
  vignette,
  type Ctx,
  type Point,
} from '../core/paint';
import type { Rect, Scene } from '../core/scene';
import type { CreatureLook } from '../creature/creature';
import { drawPufek } from '../creature/paintedPufek';
import { padlock } from '../props/decor';
import { blink, ROOM_HEIGHT, ROOM_WIDTH } from './common';

/*
 * The map of the dungeons: an old parchment on the stone floor of the stairs. From the cellar
 * door at the top a dotted path winds down through the five lands, floor after floor. Done
 * floors are coloured in, the floor Pufek is on glows (he stands next to it), the ones below
 * are faded with a padlock. Chests mark the floors with a treasure,
 * "Zzz" the floors where a guardian sleeps. Each land has its little drawings at the margins:
 * torches, crystals, mushrooms, waves and the dragon's gold.
 */

export type MapFloorStatus = 'locked' | 'open' | 'cleared';

export interface MapFloor {
  readonly status: MapFloorStatus;
  /** Whether the floor hides a treasure, and whether Pufek found it. */
  readonly treasure: 'none' | 'hidden' | 'found';
}

export interface DungeonMapProps {
  readonly creature: CreatureLook;
  /** Every floor, from the top. */
  readonly floors: readonly MapFloor[];
  /** The floor Pufek is on. */
  readonly current: number;
  /** The lands' names, from the top: the picture has no words of its own. */
  readonly landNames: readonly string[];
  /** The floor pointed at, if any. */
  readonly highlight?: number | null;
}

export const dungeonMapScene: Scene<DungeonMapProps> = {
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
  draw: drawDungeonMap,
};

const INK = '#5A3A22';
const PATH_DONE = '#B4532A';
/** The map ends a little above the bottom: on phones the panel covers that part of the picture. */
const PARCHMENT = { x: 30, y: 48, width: 720, height: 800 } as const;
const ENTRANCE: Point = [390, 98];
const BAND_TOP = 150;
const BAND_HEIGHT = 136;
const NODE_RADIUS = 28;
const COLUMNS = [168, 279, 390, 501, 612] as const;
const WAVE = [-12, 10, -8, 12, -10] as const;

interface LandLook {
  readonly id: LandId;
  /** The wash of colour over the land. */
  readonly tint: string;
  /** Done floors are filled with this. */
  readonly ink: string;
}

const LAND_LOOKS: readonly LandLook[] = [
  { id: 'corridors', tint: '#B79F80', ink: '#8A6A4A' },
  { id: 'crystals', tint: '#8FD0EA', ink: '#3E8FB8' },
  { id: 'mushrooms', tint: '#A8D68C', ink: '#4F9A45' },
  { id: 'lake', tint: '#7FC4C8', ink: '#2F8C93' },
  { id: 'dragon', tint: '#EFA17A', ink: '#C2502E' },
];

/** Where a floor's mark is on the map. */
export function floorPoint(floor: number): Point {
  const land = Math.floor((floor - 1) / FLOORS_PER_LAND);
  const step = (floor - 1) % FLOORS_PER_LAND;
  const column = land % 2 === 0 ? step : FLOORS_PER_LAND - 1 - step;
  return [COLUMNS[column]!, BAND_TOP + land * BAND_HEIGHT + 82 + WAVE[column]!];
}

/** The tappable area around a floor's mark. */
export function floorSpot(floor: number): Rect {
  const [x, y] = floorPoint(floor);
  return { x: x - 42, y: y - 42, width: 84, height: 84 };
}

export function drawDungeonMap(ctx: Ctx, t: number, props: DungeonMapProps): void {
  drawStoneFloor(ctx);
  drawParchment(ctx);
  ctx.save();
  parchmentPath(ctx);
  ctx.clip();
  LAND_LOOKS.forEach((look, index) => drawLand(ctx, t, look, index, props.landNames[index] ?? ''));
  drawEntrance(ctx, t);
  drawPath(ctx, props.current);
  for (let floor = 1; floor <= FLOOR_COUNT; floor++) {
    drawFloorMark(ctx, t, floor, props.floors[floor - 1], floor === props.current);
  }
  if (props.highlight) drawPointedAt(ctx, t, props.highlight);
  drawExplorer(ctx, t, props);
  ctx.restore();
  vignette(ctx, ROOM_WIDTH, ROOM_HEIGHT, 0.28, 390, 470, '20,10,40');
}

// ----- the parchment -----

function drawStoneFloor(ctx: Ctx): void {
  ctx.fillStyle = '#2A2140';
  ctx.fillRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  for (let i = 0; i < 70; i++) {
    const x = hashRange(i + 400, 0, ROOM_WIDTH);
    const y = hashRange(i + 401, 0, ROOM_HEIGHT);
    roundRect(ctx, x - 40, y - 18, 80, 36, 12);
    fill(ctx, `rgba(255,255,255,${0.02 + 0.03 * hash01(i + 402)})`);
  }
}

/** The parchment's edge is a little ragged. */
function parchmentPath(ctx: Ctx): void {
  const { x, y, width, height } = PARCHMENT;
  const edge = (i: number) => 5 * Math.sin(i * 1.7) + 3 * Math.sin(i * 4.3);
  ctx.beginPath();
  const steps = 24;
  for (let i = 0; i <= steps; i++) ctx.lineTo(x + (width * i) / steps, y + edge(i));
  for (let i = 0; i <= steps; i++) ctx.lineTo(x + width + edge(i + 30), y + (height * i) / steps);
  for (let i = steps; i >= 0; i--) ctx.lineTo(x + (width * i) / steps, y + height + edge(i + 60));
  for (let i = steps; i >= 0; i--) ctx.lineTo(x + edge(i + 90), y + (height * i) / steps);
  ctx.closePath();
}

function drawParchment(ctx: Ctx): void {
  ctx.save();
  ctx.translate(6, 10);
  parchmentPath(ctx);
  fill(ctx, 'rgba(8,4,20,0.45)');
  ctx.restore();
  parchmentPath(ctx);
  const paper = ctx.createLinearGradient(0, PARCHMENT.y, 0, PARCHMENT.y + PARCHMENT.height);
  paper.addColorStop(0, '#F6E6C6');
  paper.addColorStop(0.5, '#F1DDB7');
  paper.addColorStop(1, '#E8CFA2');
  fill(ctx, paper);
  stroke(ctx, '#B98C55', 4);
  // a double ink border inside the edge
  const inset = 16;
  roundRect(
    ctx,
    PARCHMENT.x + inset,
    PARCHMENT.y + inset,
    PARCHMENT.width - 2 * inset,
    PARCHMENT.height - 2 * inset,
    10,
  );
  stroke(ctx, 'rgba(90,58,34,0.35)', 2);
}

// ----- the lands -----

function drawLand(ctx: Ctx, t: number, look: LandLook, index: number, name: string): void {
  const top = BAND_TOP + index * BAND_HEIGHT;
  const wash = ctx.createLinearGradient(0, top - 10, 0, top + BAND_HEIGHT + 10);
  wash.addColorStop(0, `${look.tint}00`);
  wash.addColorStop(0.12, `${look.tint}40`);
  wash.addColorStop(0.88, `${look.tint}40`);
  wash.addColorStop(1, `${look.tint}00`);
  ctx.fillStyle = wash;
  ctx.fillRect(PARCHMENT.x, top - 10, PARCHMENT.width, BAND_HEIGHT + 20);

  // the land's name on a small banner
  ctx.font = '700 23px Poppins, system-ui, sans-serif';
  const label = `${index + 1} · ${name}`;
  const width = ctx.measureText(label).width + 34;
  roundRect(ctx, 390 - width / 2, top + 2, width, 34, 17);
  fill(ctx, 'rgba(255,248,232,0.94)');
  stroke(ctx, look.ink, 2.4);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 390, top + 20);

  const left = index % 2 === 0 ? 80 : 700;
  const right = index % 2 === 0 ? 700 : 80;
  const middle = top + 84;
  switch (look.id) {
    case 'corridors':
      drawTorch(ctx, t, right, middle - 8);
      drawBricks(ctx, left, middle);
      break;
    case 'crystals':
      drawCrystals(ctx, t, right, middle + 14, 1);
      drawCrystals(ctx, t, left, middle + 18, 0.75);
      break;
    case 'mushrooms':
      drawMushroom(ctx, t, right - 10, middle + 26, 1.1, 0);
      drawMushroom(ctx, t, right + 22, middle + 34, 0.7, 1);
      drawMushroom(ctx, t, left, middle + 26, 0.85, 2);
      break;
    case 'lake':
      drawWaves(ctx, t, right, middle);
      drawWaves(ctx, t, left, middle + 10);
      break;
    case 'dragon':
      drawGold(ctx, t, right, middle + 24);
      drawFlame(ctx, t, left, middle + 26);
      break;
  }
}

function drawTorch(ctx: Ctx, t: number, x: number, y: number): void {
  const flicker = 0.6 + 0.25 * wave(t, 3) + 0.15 * wave(t, 7, 1.1);
  addGlow(ctx, x, y - 22, 46 + 6 * flicker, '#FFB547', 0.3 + 0.2 * flicker);
  roundRect(ctx, x - 5, y - 10, 10, 40, 4);
  fill(ctx, '#8A5530');
  stroke(ctx, OUTLINE, 2.4);
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 12);
  ctx.lineTo(x + 10, y - 12);
  ctx.lineTo(x + 7, y - 4);
  ctx.lineTo(x - 7, y - 4);
  ctx.closePath();
  fill(ctx, '#66728A');
  stroke(ctx, OUTLINE, 2.2);
  ctx.beginPath();
  ctx.moveTo(x, y - 40 - 4 * flicker);
  ctx.quadraticCurveTo(x + 11, y - 22, x + 6, y - 13);
  ctx.lineTo(x - 6, y - 13);
  ctx.quadraticCurveTo(x - 11, y - 22, x, y - 40 - 4 * flicker);
  fill(ctx, '#FFB547');
  stroke(ctx, OUTLINE, 2);
  ellipse(ctx, x, y - 20, 3.5, 6);
  fill(ctx, '#FFF1B0');
}

function drawBricks(ctx: Ctx, x: number, y: number): void {
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const bx = x - 34 + col * 34 + (row % 2) * 17;
      roundRect(ctx, bx, y - 22 + row * 18, 30, 15, 4);
      fill(ctx, 'rgba(138,106,74,0.35)');
      stroke(ctx, 'rgba(90,58,34,0.55)', 1.6);
    }
  }
}

function drawCrystals(ctx: Ctx, t: number, x: number, y: number, scale: number): void {
  addGlow(ctx, x, y - 20 * scale, 50 * scale, '#8FE3FF', 0.22 + 0.12 * wave(t, 1, x));
  const spikes: readonly (readonly [number, number, number, string])[] = [
    [-16, 34, -0.35, '#9FD8FF'],
    [0, 48, 0, '#B9A2FF'],
    [16, 30, 0.35, '#8FEFE0'],
  ];
  for (const [dx, height, tilt, color] of spikes) {
    ctx.save();
    ctx.translate(x + dx * scale, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-8, -height + 10);
    ctx.lineTo(0, -height);
    ctx.lineTo(8, -height + 10);
    ctx.lineTo(8, 0);
    ctx.closePath();
    fill(ctx, color);
    stroke(ctx, OUTLINE, 2.4);
    ctx.beginPath();
    ctx.moveTo(-3, -4);
    ctx.lineTo(-3, -height + 12);
    stroke(ctx, 'rgba(255,255,255,0.7)', 2);
    ctx.restore();
  }
  const k = loopPhase(t, 0.5, hash01(x));
  sparkle(ctx, x + 10 * scale, y - 44 * scale, 10, k, '#FFFFFF', bump(k, 0, 0.3));
}

function drawMushroom(
  ctx: Ctx,
  t: number,
  x: number,
  y: number,
  scale: number,
  seed: number,
): void {
  addGlow(ctx, x, y - 26 * scale, 40 * scale, '#FFE08A', 0.12 + 0.08 * wave(t, 1, seed));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  roundRect(ctx, -7, -26, 14, 26, 6);
  fill(ctx, '#FFF4D6');
  stroke(ctx, OUTLINE, 2.4);
  ctx.beginPath();
  ctx.moveTo(-26, -24);
  ctx.quadraticCurveTo(-24, -52, 0, -54);
  ctx.quadraticCurveTo(24, -52, 26, -24);
  ctx.quadraticCurveTo(0, -18, -26, -24);
  fill(ctx, '#E2474F');
  stroke(ctx, OUTLINE, 2.6);
  dot(ctx, -10, -38, 4, '#FFF4D6');
  dot(ctx, 8, -42, 3, '#FFF4D6');
  dot(ctx, 15, -30, 2.5, '#FFF4D6');
  ctx.restore();
}

function drawWaves(ctx: Ctx, t: number, x: number, y: number): void {
  for (let row = 0; row < 3; row++) {
    const shift = 6 * wave(t, 1, row * 0.8);
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const wx = x - 40 + i * 20 + shift;
      const wy = y - 14 + row * 16;
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.quadraticCurveTo(wx - 10, wy - (i % 2 === 0 ? 8 : -8), wx, wy);
    }
    ctx.lineCap = 'round';
    stroke(ctx, row === 1 ? '#2F8C93' : 'rgba(47,140,147,0.6)', 3);
  }
  const k = loopPhase(t, 0.4, hash01(x + 3));
  sparkle(ctx, x + 14, y - 22, 9, k, '#FFFFFF', bump(k, 0, 0.3));
}

function drawGold(ctx: Ctx, t: number, x: number, y: number): void {
  addGlow(ctx, x, y - 14, 52, '#FFD36B', 0.24 + 0.1 * wave(t, 1));
  ctx.beginPath();
  ctx.moveTo(x - 38, y);
  ctx.quadraticCurveTo(x - 30, y - 26, x - 8, y - 30);
  ctx.quadraticCurveTo(x + 12, y - 34, x + 26, y - 18);
  ctx.quadraticCurveTo(x + 36, y - 8, x + 38, y);
  ctx.closePath();
  fill(ctx, '#FFC93C');
  stroke(ctx, OUTLINE, 2.6);
  for (const [dx, dy] of [
    [-22, -10],
    [-6, -20],
    [10, -12],
    [24, -6],
    [0, -6],
  ] as const) {
    circle(ctx, x + dx, y + dy, 5);
    fill(ctx, '#FFE07A');
    stroke(ctx, 'rgba(90,58,34,0.7)', 1.4);
  }
  const k = loopPhase(t, 0.6, 0.3);
  sparkle(ctx, x - 6, y - 34, 12, k, '#FFFFFF', bump(k, 0, 0.35));
}

function drawFlame(ctx: Ctx, t: number, x: number, y: number): void {
  const flicker = 0.6 + 0.25 * wave(t, 3, 0.4) + 0.15 * wave(t, 9);
  addGlow(ctx, x, y - 24, 54, '#FF7A2E', 0.26 + 0.16 * flicker);
  ctx.beginPath();
  ctx.moveTo(x, y - 54 - 6 * flicker);
  ctx.bezierCurveTo(x + 26, y - 30, x + 22, y, x, y);
  ctx.bezierCurveTo(x - 22, y, x - 26, y - 30, x - 8, y - 40);
  ctx.quadraticCurveTo(x - 6, y - 26, x, y - 54 - 6 * flicker);
  fill(ctx, '#FF8A3C');
  stroke(ctx, OUTLINE, 2.6);
  ctx.beginPath();
  ctx.moveTo(x, y - 30 - 4 * flicker);
  ctx.quadraticCurveTo(x + 12, y - 12, x, y - 4);
  ctx.quadraticCurveTo(x - 12, y - 12, x, y - 30 - 4 * flicker);
  fill(ctx, '#FFE07A');
}

// ----- the way down -----

/** The cellar door at the top, glowing purple like the real one. */
function drawEntrance(ctx: Ctx, t: number): void {
  const [x, y] = ENTRANCE;
  addGlow(ctx, x, y, 70, '#B48CFF', 0.3 + 0.12 * wave(t, 1));
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 34);
  ctx.lineTo(x - 34, y - 6);
  ctx.arc(x, y - 6, 34, Math.PI, 0);
  ctx.lineTo(x + 34, y + 34);
  ctx.closePath();
  fill(ctx, '#B8AFC4');
  stroke(ctx, OUTLINE, 3);
  ctx.beginPath();
  ctx.moveTo(x - 22, y + 34);
  ctx.lineTo(x - 22, y - 4);
  ctx.arc(x, y - 4, 22, Math.PI, 0);
  ctx.lineTo(x + 22, y + 34);
  ctx.closePath();
  const light = ctx.createLinearGradient(0, y - 26, 0, y + 34);
  light.addColorStop(0, '#E8D9FF');
  light.addColorStop(1, '#8E6BE0');
  fill(ctx, light);
  stroke(ctx, OUTLINE, 2.4);
  for (let step = 0; step < 3; step++) {
    ctx.beginPath();
    ctx.moveTo(x - 16 + step * 3, y + 12 + step * 8);
    ctx.lineTo(x + 16 - step * 3, y + 12 + step * 8);
    stroke(ctx, 'rgba(60,40,110,0.45)', 2);
  }
  for (let i = 0; i < 5; i++) {
    const k = loopPhase(t, 0.5, i / 5);
    dot(ctx, x - 14 + 7 * i, y + 30 - 46 * k, 1.8, `rgba(255,255,255,${Math.sin(Math.PI * k)})`);
  }
}

/** Floor marks from the entrance down, joined by curves that swing gently. */
function pathPoints(): Point[] {
  const points: Point[] = [[ENTRANCE[0], ENTRANCE[1] + 36]];
  for (let floor = 1; floor <= FLOOR_COUNT; floor++) points.push(floorPoint(floor));
  return points;
}

/** The dotted path: red ink as far as Pufek got, faint pencil below. */
function drawPath(ctx: Ctx, current: number): void {
  const points = pathPoints();
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]!;
    const [bx, by] = points[i]!;
    const bend = (i % 2 === 0 ? 1 : -1) * 16;
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy) || 1;
    // out of the door the path first goes sideways, above the first land's name
    const [cx, cy] =
      i === 1
        ? [bx, ay]
        : [(ax + bx) / 2 - (dy / length) * bend, (ay + by) / 2 + (dx / length) * bend];
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(cx, cy, bx, by);
    const reached = i <= current;
    ctx.setLineDash(reached ? [11, 9] : [7, 10]);
    stroke(ctx, reached ? PATH_DONE : 'rgba(120,98,72,0.45)', reached ? 5 : 3.5);
  }
  ctx.restore();
}

function drawFloorMark(
  ctx: Ctx,
  t: number,
  floor: number,
  mark: MapFloor | undefined,
  current: boolean,
): void {
  const [x, y] = floorPoint(floor);
  const look = LAND_LOOKS[Math.floor((floor - 1) / FLOORS_PER_LAND)]!;
  const status = mark?.status ?? 'locked';
  const guardian = floor % FLOORS_PER_LAND === 0;
  const r = guardian ? NODE_RADIUS + 3 : NODE_RADIUS;

  if (current) {
    const pulse = 0.5 + 0.5 * wave(t, 1);
    addGlow(ctx, x, y, 70 + 10 * pulse, '#FFD36B', 0.45 + 0.2 * pulse);
    circle(ctx, x, y, r + 8 + 3 * pulse);
    stroke(ctx, `rgba(255,201,60,${0.6 + 0.3 * pulse})`, 4);
  }

  circle(ctx, x, y, r);
  if (status === 'cleared') fill(ctx, look.ink);
  else if (status === 'open') fill(ctx, '#FFF6E2');
  else fill(ctx, '#DDCFB3');
  ctx.save();
  if (status === 'locked') ctx.setLineDash([5, 5]);
  stroke(ctx, status === 'locked' ? 'rgba(90,58,34,0.5)' : OUTLINE, status === 'locked' ? 2.4 : 3);
  ctx.restore();
  if (guardian) {
    circle(ctx, x, y, r - 5);
    stroke(ctx, status === 'cleared' ? 'rgba(255,255,255,0.6)' : 'rgba(90,58,34,0.35)', 1.8);
  }

  ctx.font = `800 ${floor >= 10 ? 24 : 26}px Poppins, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle =
    status === 'cleared' ? '#FFFFFF' : status === 'open' ? INK : 'rgba(90,58,34,0.45)';
  ctx.fillText(String(floor), x, y + 1);

  if (status === 'locked') padlock(ctx, x + r * 0.72, y + r * 0.7, 0.42);
  if (status === 'cleared') drawCheck(ctx, x + r * 0.72, y - r * 0.72);
  if (mark && mark.treasure !== 'none') {
    drawChest(ctx, x - r * 0.95, y + r * 0.62, mark.treasure === 'found');
  }
  if (guardian && status !== 'cleared') drawSnore(ctx, t, x + r * 0.8, y - r * 0.9, floor);
}

function drawCheck(ctx: Ctx, x: number, y: number): void {
  circle(ctx, x, y, 9);
  fill(ctx, '#FFFFFF');
  stroke(ctx, OUTLINE, 2);
  ctx.beginPath();
  ctx.moveTo(x - 4.5, y);
  ctx.lineTo(x - 1, y + 3.5);
  ctx.lineTo(x + 5, y - 4);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  stroke(ctx, '#3FA45B', 2.6);
}

/** A tiny chest by the floors with a treasure: gold once found. */
function drawChest(ctx: Ctx, x: number, y: number, found: boolean): void {
  roundRect(ctx, x - 11, y - 5, 22, 14, 3);
  fill(ctx, found ? '#C9874E' : '#F6EAD2');
  stroke(ctx, OUTLINE, 2);
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 4);
  ctx.quadraticCurveTo(x, y - 15, x + 11, y - 4);
  fill(ctx, found ? '#A8683E' : '#EADBC0');
  stroke(ctx, OUTLINE, 2);
  dot(ctx, x, y + 1, 2.4, found ? '#FFC93C' : 'rgba(90,58,34,0.5)');
}

/** "Zzz" floats up from the floors where a guardian sleeps. */
function drawSnore(ctx: Ctx, t: number, x: number, y: number, floor: number): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i++) {
    const k = loopPhase(t, 0.45, i / 3 + floor * 0.13);
    ctx.font = `800 ${11 + 4 * k}px Poppins, system-ui, sans-serif`;
    ctx.fillStyle = `rgba(90,58,34,${0.75 * Math.sin(Math.PI * k)})`;
    ctx.fillText('z', x + 6 * k + 3 * Math.sin(TAU * k), y - 22 * k);
  }
}

function drawPointedAt(ctx: Ctx, t: number, floor: number): void {
  const [x, y] = floorPoint(floor);
  addGlow(ctx, x, y, 90, '#FFF1B0', 0.4 + 0.1 * wave(t, 1));
  for (let i = 0; i < 4; i++) {
    const k = loopPhase(t, 1, i / 4);
    const angle = (i / 4) * TAU + 0.6;
    const [sx, sy] = [x + Math.cos(angle) * 46, y + Math.sin(angle) * 42];
    sparkle(ctx, sx, sy, 10 + 8 * k, k, '#FFF6C8', bump(k, 0, 1));
  }
}

/**
 * Pufek next to the floor he is on: in the gap towards the floor he came from, or — at the
 * start of a land — towards the next one.
 */
function drawExplorer(ctx: Ctx, t: number, props: DungeonMapProps): void {
  const floor = props.current;
  const [x, y] = floorPoint(floor);
  const [px, py] = floor > 1 ? floorPoint(floor - 1) : ENTRANCE;
  const [nx] = floor < FLOOR_COUNT ? floorPoint(floor + 1) : [x - 1];
  const side = Math.abs(py - y) < 60 ? Math.sign(px - x) : Math.sign(nx - x) || 1;
  drawPufek(ctx, x + side * 56, y + 34, 0.25, props.creature, {
    t,
    blink: blink(t, 0.6),
    look: [-side * 0.4, 0],
  });
}
