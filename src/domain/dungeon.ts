import { GEAR, type GearId } from './armory';
import type { Millis } from './time';
import { COSMETICS, type CosmeticId } from './wardrobe';

/*
 * The dungeons under the cellar — a first sketch, without monsters yet.
 *
 * Five lands lie one under another, five floors each. A floor is a handful of rooms joined
 * by corridors. Pufek arrives at the foot of the stairs and explores one room for each key
 * (the keys come with study: one for every 30 minutes). Any room next to an explored one can
 * be explored next. Rooms give experience, experience gives Pufek his explorer level. The
 * stairs room opens the floor below. The fifth floor of every land holds the land's
 * guardian (asleep for now), the very last floor the dragon's hoard, and some floors a
 * treasure: the clothes and gear marked "from the dungeons" in the wardrobe and armory.
 *
 * Nothing is random at play time: every floor's plan grows from a fixed seed, so it is the
 * same for everyone and after every reload. Only the list of explored rooms is saved;
 * experience, levels, open floors and found treasures are read from it.
 */

// ----- lands and floors -----

export type LandId = 'corridors' | 'crystals' | 'mushrooms' | 'lake' | 'dragon';

export interface Land {
  readonly id: LandId;
  readonly firstFloor: number;
  readonly lastFloor: number;
  /** How hard the land will be once monsters live there: 1 … 5. */
  readonly difficulty: number;
  /** Gear strength (attack + defence + magic) that will make those monsters easy. */
  readonly recommendedPower: number;
}

export const FLOORS_PER_LAND = 5;

const LAND_IDS: readonly LandId[] = ['corridors', 'crystals', 'mushrooms', 'lake', 'dragon'];

/** From the top down. */
export const LANDS: readonly Land[] = LAND_IDS.map((id, index) => ({
  id,
  firstFloor: index * FLOORS_PER_LAND + 1,
  lastFloor: (index + 1) * FLOORS_PER_LAND,
  difficulty: index + 1,
  recommendedPower: 2 + 3 * index,
}));

/** Floors are numbered from 1 (right under the cellar) to the dragon's hoard. */
export const FLOOR_COUNT = LANDS.length * FLOORS_PER_LAND;

export function isFloor(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= FLOOR_COUNT;
}

export function landOf(floor: number): Land {
  const land = LANDS[Math.floor((floor - 1) / FLOORS_PER_LAND)];
  if (!land) throw new Error(`No such floor: ${floor}`);
  return land;
}

/** The last floor of every land is the guardian's. */
export function isGuardianFloor(floor: number): boolean {
  return floor % FLOORS_PER_LAND === 0;
}

/** Rooms on a floor, the entrance included: 4 at first, one more every 3 floors, 12 at the end. */
export function roomCount(floor: number): number {
  return 4 + Math.floor((floor - 1) / 3);
}

// ----- treasures -----

/** A treasure is a thing of the wardrobe or armory that lies in the dungeons. */
export type Treasure =
  | { readonly kind: 'cosmetic'; readonly id: CosmeticId }
  | { readonly kind: 'gear'; readonly id: GearId };

/** The treasure waiting on a floor (its place is written by the item itself), if any. */
export function treasureOn(floor: number): Treasure | null {
  for (const item of COSMETICS) {
    if (item.source.kind === 'dungeon' && item.source.floor === floor) {
      return { kind: 'cosmetic', id: item.id };
    }
  }
  for (const item of GEAR) {
    if (item.source.kind === 'dungeon' && item.source.floor === floor) {
      return { kind: 'gear', id: item.id };
    }
  }
  return null;
}

// ----- floor plans -----

export type RoomKind =
  /** The foot of the stairs Pufek came down — explored on arrival. */
  | 'entrance'
  | 'chamber'
  /** Holds the floor's treasure. */
  | 'treasure'
  /** The land's guardian sleeps here, in front of the way down. */
  | 'guardian'
  /** The way down to the next floor. */
  | 'stairs'
  /** The end of the dungeons: the dragon's hoard (with the last floor's treasure). */
  | 'hoard';

export interface DungeonRoom {
  /** Its number in the floor's plan; 0 is the entrance. */
  readonly index: number;
  /** Place on the plan's grid. */
  readonly column: number;
  readonly row: number;
  readonly kind: RoomKind;
  /** The room whose corridor leads here (`null` for the entrance). */
  readonly from: number | null;
}

export interface FloorPlan {
  readonly floor: number;
  readonly rooms: readonly DungeonRoom[];
}

/** A floor plan fits on a grid this big; the entrance is in the middle of the top row. */
export const PLAN_COLUMNS = 5;
export const PLAN_ROWS = 6;

const plans = new Map<number, FloorPlan>();

/** The plan of a floor: always the same for the same floor. */
export function floorPlan(floor: number): FloorPlan {
  if (!isFloor(floor)) throw new Error(`No such floor: ${floor}`);
  let plan = plans.get(floor);
  if (!plan) {
    plan = drawPlan(floor);
    plans.set(floor, plan);
  }
  return plan;
}

interface Cell {
  readonly column: number;
  readonly row: number;
  readonly from: number | null;
}

/**
 * A winding main corridor from the entrance down to the stairs, with a few side rooms. Tries
 * seeds one after another until the corridor fits on the grid.
 */
function drawPlan(floor: number): FloorPlan {
  for (let attempt = 0; attempt < 500; attempt++) {
    const cells = tryPlan(floor, seededRandom(floor * 7919 + attempt * 104_729));
    if (cells) return { floor, rooms: withKinds(floor, cells) };
  }
  throw new Error(`No plan for floor ${floor}`);
}

/** Side rooms: none on small floors, then one, then two. */
function sideRooms(count: number): number {
  return Math.floor((count - 1) / 4);
}

function tryPlan(floor: number, random: () => number): Cell[] | null {
  const count = roomCount(floor);
  const corridor = count - sideRooms(count);
  const cells: Cell[] = [{ column: Math.floor(PLAN_COLUMNS / 2), row: 0, from: null }];
  const taken = (column: number, row: number) =>
    column < 0 ||
    column >= PLAN_COLUMNS ||
    row < 0 ||
    row >= PLAN_ROWS ||
    cells.some((cell) => cell.column === column && cell.row === row);

  // the main corridor goes down, now and then sideways
  while (cells.length < corridor) {
    const last = cells[cells.length - 1]!;
    const steps = (
      [
        [0, 1, 3],
        [-1, 0, 2],
        [1, 0, 2],
      ] as const
    ).filter(([dx, dy]) => !taken(last.column + dx, last.row + dy));
    const step = pick(steps, random, ([, , weight]) => weight);
    if (!step) return null;
    cells.push({ column: last.column + step[0], row: last.row + step[1], from: cells.length - 1 });
  }

  // side rooms hang off the corridor, never off its last two rooms (guardian, stairs)
  const lastParent = Math.max(1, corridor - 3);
  while (cells.length < count) {
    const options = cells.slice(1, lastParent + 1).flatMap((cell, offset) =>
      (
        [
          [0, 1],
          [0, -1],
          [-1, 0],
          [1, 0],
        ] as const
      )
        .filter(([dx, dy]) => !taken(cell.column + dx, cell.row + dy))
        .map(([dx, dy]) => ({ column: cell.column + dx, row: cell.row + dy, from: offset + 1 })),
    );
    const side = pick(options, random, () => 1);
    if (!side) return null;
    cells.push(side);
  }
  return cells;
}

function withKinds(floor: number, cells: readonly Cell[]): DungeonRoom[] {
  const corridor = cells.length - sideRooms(cells.length);
  const last = corridor - 1;
  const hasTreasure = treasureOn(floor) !== null && floor !== FLOOR_COUNT;
  // the treasure waits in the first side room, or else halfway along the corridor
  const sideRoom = corridor < cells.length ? corridor : Math.floor(last / 2);
  const treasureRoom = hasTreasure ? sideRoom : -1;
  return cells.map((cell, index) => {
    let kind: RoomKind = 'chamber';
    if (index === 0) kind = 'entrance';
    else if (index === last) kind = floor === FLOOR_COUNT ? 'hoard' : 'stairs';
    else if (index === last - 1 && isGuardianFloor(floor)) kind = 'guardian';
    else if (index === treasureRoom) kind = 'treasure';
    return { index, column: cell.column, row: cell.row, kind, from: cell.from };
  });
}

function pick<T>(options: readonly T[], random: () => number, weight: (option: T) => number) {
  const total = options.reduce((sum, option) => sum + weight(option), 0);
  let roll = random() * total;
  for (const option of options) {
    roll -= weight(option);
    if (roll < 0) return option;
  }
  return options[options.length - 1];
}

/** mulberry32: a small, good-enough generator for plans. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ----- experience and explorer levels -----

const XP_FACTOR: Readonly<Record<RoomKind, number>> = {
  entrance: 0,
  chamber: 1,
  treasure: 1,
  stairs: 1,
  guardian: 3,
  hoard: 5,
};

/** Experience for a room: 10 on the first floor, 3 more on every floor below; ×3 by a guardian. */
export function roomXp(floor: number, kind: RoomKind): number {
  return (10 + 3 * (floor - 1)) * XP_FACTOR[kind];
}

/** Experience an explorer level needs: 0, 50, 150, 300, 500… (each step 50 more than the last). */
export function levelXp(level: number): number {
  return 25 * level * (level - 1);
}

export function levelOf(xp: number): number {
  let level = 1;
  while (levelXp(level + 1) <= xp) level++;
  return level;
}

// ----- exploring -----

/** A room Pufek explored. Saved in the order it happened. */
export interface ExploredRoom {
  readonly floor: number;
  readonly room: number;
  readonly at: Millis;
}

/** The saved part of the dungeons. */
export interface DungeonState {
  readonly explored: readonly ExploredRoom[];
  /**
   * Whether Pufek has beaten Klucznik, the troll in the cellar: until then chains keep the door
   * to the dungeons shut, and the key ring on the wall with it.
   */
  readonly keeperBeaten: boolean;
}

export const EMPTY_DUNGEON: DungeonState = { explored: [], keeperBeaten: false };

/** The way down is open once the keeper is beaten (the keys wait for it meanwhile). */
export function isDungeonOpen(state: DungeonState): boolean {
  return state.keeperBeaten;
}

/** Klucznik is beaten: the chains fall off the door and the key ring. */
export function beatKeeper(state: DungeonState): DungeonState {
  return state.keeperBeaten ? state : { ...state, keeperBeaten: true };
}

/** Everything read from the explored rooms. */
export interface DungeonProgress {
  /** Rooms explored on each open floor — entrances included. */
  readonly explored: ReadonlyMap<number, ReadonlySet<number>>;
  /** The deepest floor Pufek can go down to. */
  readonly deepest: number;
  readonly xp: number;
  readonly level: number;
  /** Floors whose treasure has been found. */
  readonly treasures: ReadonlySet<number>;
  /** Rooms explored for keys, in all the dungeons. */
  readonly rooms: number;
  /** The last room explored, if any. */
  readonly last: ExploredRoom | null;
  /** Every room explored for a key that counted, in the order it happened. */
  readonly steps: readonly DungeonStep[];
}

/** One room explored for a key, as it counted. */
export interface DungeonStep {
  readonly at: Millis;
  readonly floor: number;
  readonly kind: RoomKind;
  /** The floor the stairs opened, if they did. */
  readonly opened: number | null;
}

/** Rooms explored for keys when every floor is done (entrances come free). */
export const ALL_ROOMS = Array.from({ length: FLOOR_COUNT }, (_, i) => roomCount(i + 1) - 1).reduce(
  (sum, rooms) => sum + rooms,
);

/**
 * Replays the explored rooms. An entry that does not fit (no such room, not reachable yet,
 * explored twice) is skipped, so a changed plan can never break a save.
 */
export function dungeonProgress(state: DungeonState): DungeonProgress {
  const explored = new Map<number, Set<number>>([[1, new Set([0])]]);
  const treasures = new Set<number>();
  const steps: DungeonStep[] = [];
  let deepest = 1;
  let xp = 0;
  let rooms = 0;
  let last: ExploredRoom | null = null;
  for (const entry of state.explored) {
    const progress = { explored, deepest };
    if (!canExploreRoom(progress, entry.floor, entry.room)) continue;
    const room = floorPlan(entry.floor).rooms[entry.room]!;
    explored.get(entry.floor)!.add(entry.room);
    xp += roomXp(entry.floor, room.kind);
    rooms++;
    last = entry;
    if ((room.kind === 'treasure' || room.kind === 'hoard') && treasureOn(entry.floor)) {
      treasures.add(entry.floor);
    }
    let opened: number | null = null;
    if (room.kind === 'stairs' && entry.floor === deepest) {
      deepest = entry.floor + 1;
      opened = deepest;
      explored.set(deepest, new Set([0]));
    }
    steps.push({ at: entry.at, floor: entry.floor, kind: room.kind, opened });
  }
  return { explored, deepest, xp, level: levelOf(xp), treasures, rooms, last, steps };
}

type Reach = Pick<DungeonProgress, 'explored' | 'deepest'>;

/** A room can be explored when its floor is open and the room its corridor comes from is. */
export function canExploreRoom(progress: Reach, floor: number, room: number): boolean {
  if (!isFloor(floor) || floor > progress.deepest) return false;
  const plan = floorPlan(floor);
  const target = plan.rooms[room];
  const explored = progress.explored.get(floor);
  if (!target || !explored || explored.has(room) || target.from === null) return false;
  return explored.has(target.from);
}

/** Rooms that can be explored next on a floor, in plan order. */
export function frontierOf(progress: Reach, floor: number): DungeonRoom[] {
  if (floor > progress.deepest) return [];
  return floorPlan(floor).rooms.filter((room) => canExploreRoom(progress, floor, room.index));
}

export type FloorStatus = 'locked' | 'open' | 'cleared';

export function floorStatus(progress: Reach, floor: number): FloorStatus {
  if (floor > progress.deepest) return 'locked';
  const explored = progress.explored.get(floor)?.size ?? 0;
  return explored >= roomCount(floor) ? 'cleared' : 'open';
}

/** Rooms explored on a floor for keys (the entrance not counted). */
export function exploredOn(progress: Pick<DungeonProgress, 'explored'>, floor: number): number {
  return Math.max(0, (progress.explored.get(floor)?.size ?? 0) - 1);
}

/** What one exploration brought. */
export interface Exploration {
  readonly floor: number;
  readonly room: DungeonRoom;
  readonly xp: number;
  readonly levelBefore: number;
  readonly level: number;
  /** A treasure found in the room. */
  readonly treasure: Treasure | null;
  /** The floor the stairs opened. */
  readonly opened: number | null;
}

/**
 * Pufek explores a room, or `null` if it cannot be explored now. Paying the key is the
 * caller's business.
 */
export function explore(
  state: DungeonState,
  floor: number,
  room: number,
  at: Millis,
): { readonly state: DungeonState; readonly result: Exploration } | null {
  const before = dungeonProgress(state);
  if (!canExploreRoom(before, floor, room)) return null;
  const next: DungeonState = { ...state, explored: [...state.explored, { floor, room, at }] };
  const after = dungeonProgress(next);
  return {
    state: next,
    result: {
      floor,
      room: floorPlan(floor).rooms[room]!,
      xp: after.xp - before.xp,
      levelBefore: before.level,
      level: after.level,
      treasure:
        after.treasures.has(floor) && !before.treasures.has(floor) ? treasureOn(floor) : null,
      opened: after.deepest > before.deepest ? after.deepest : null,
    },
  };
}
