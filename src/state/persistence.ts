import {
  GEAR_SLOTS,
  getGear,
  isGearId,
  STARTER_ARMORY,
  type ArmoryState,
  type GearId,
  type GearSlot,
} from '../domain/armory';
import {
  EMPTY_DUNGEON,
  isFloor,
  roomCount,
  type DungeonState,
  type ExploredRoom,
} from '../domain/dungeon';
import type { StudyEntry } from '../domain/history';
import {
  EMPTY_PLANNER,
  isPlanKind,
  isPlanTime,
  normalizePlanTitle,
  PLAN_ITEMS_MAX,
  type PlanItem,
  type Planner,
} from '../domain/planner';
import type { ActiveSession } from '../domain/session';
import { isDayKey } from '../domain/time';
import { EMPTY_WALLET, type Wallet } from '../domain/wallet';
import {
  getCosmetic,
  isCosmeticId,
  NO_OUTFIT,
  OUTFIT_SLOTS,
  type Outfit,
} from '../domain/wardrobe';
import { initialGameState, type GameState } from './gameState';
import type { KeyValueStorage } from './storage';

export const SAVE_KEY = 'skupiaki.save';
/** Bump when the saved shape changes, and add a migration from the previous version. */
export const SAVE_VERSION = 1;

/**
 * Upgrades for older saves: `MIGRATIONS[n]` turns a version-n state into version n+1.
 * Example for the future: `1: (state) => ({ ...state, creatures: [] })`.
 */
const MIGRATIONS: Readonly<Record<number, (state: unknown) => unknown>> = {};

export interface Persistence {
  readonly key: string;
  /** Loads the save; a missing or unreadable save starts a fresh game (and is backed up). */
  load(): GameState;
  save(state: GameState): void;
  /** Accepts a save written by another tab; returns `null` if it cannot be read. */
  adopt(raw: string | null): GameState | null;
}

export function createPersistence(storage: KeyValueStorage, key = SAVE_KEY): Persistence {
  let lastWritten: string | null = null;

  return {
    key,

    load() {
      const raw = readSafely(storage, key);
      if (raw === null) return initialGameState;
      const state = deserialize(raw);
      if (!state) {
        writeSafely(storage, `${key}.unreadable`, raw);
        return initialGameState;
      }
      lastWritten = raw;
      return state;
    },

    save(state) {
      const raw = serialize(state);
      if (raw === lastWritten) return;
      if (writeSafely(storage, key, raw)) lastWritten = raw;
    },

    adopt(raw) {
      const state = raw === null ? null : deserialize(raw);
      if (state) lastWritten = raw;
      return state;
    },
  };
}

export function serialize(state: GameState): string {
  return JSON.stringify({ version: SAVE_VERSION, state });
}

export function deserialize(raw: string): GameState | null {
  let file: unknown;
  try {
    file = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(file) || !Number.isInteger(file.version)) return null;

  let version = file.version as number;
  let state: unknown = file.state;
  if (version > SAVE_VERSION) return null; // written by a newer version of the game
  while (version < SAVE_VERSION) {
    const migrate = MIGRATIONS[version];
    if (!migrate) return null;
    state = migrate(state);
    version += 1;
  }
  return parseGameState(state);
}

// ----- validation: never trust what comes back from storage -----

function parseGameState(value: unknown): GameState | null {
  if (!isRecord(value)) return null;
  const history = Array.isArray(value.history)
    ? value.history.map(parseEntry).filter((entry): entry is StudyEntry => entry !== null)
    : [];
  return {
    session: parseSession(value.session),
    history,
    wallet: parseWallet(value.wallet),
    totalStudyMs: isCount(value.totalStudyMs)
      ? value.totalStudyMs
      : history.reduce((sum, entry) => sum + entry.durationMs, 0),
    outfit: parseOutfit(value.outfit),
    armory: parseArmory(value.armory),
    dungeon: parseDungeon(value.dungeon),
    planner: parsePlanner(value.planner),
  };
}

/** Saves from before the calendar get empty pages; broken or repeated entries are dropped. */
function parsePlanner(value: unknown): Planner {
  if (!isRecord(value) || !Array.isArray(value.items)) return EMPTY_PLANNER;
  const seen = new Set<string>();
  const items: PlanItem[] = [];
  for (const entry of value.items) {
    if (items.length >= PLAN_ITEMS_MAX) break;
    if (
      !isRecord(entry) ||
      typeof entry.id !== 'string' ||
      entry.id === '' ||
      seen.has(entry.id) ||
      !isDayKey(entry.day) ||
      !isPlanKind(entry.kind) ||
      typeof entry.title !== 'string' ||
      (entry.time !== null && entry.time !== undefined && !isPlanTime(entry.time)) ||
      typeof entry.done !== 'boolean' ||
      typeof entry.createdAt !== 'number' ||
      !Number.isFinite(entry.createdAt)
    ) {
      continue;
    }
    const title = normalizePlanTitle(entry.title);
    if (title === '') continue;
    seen.add(entry.id);
    items.push({
      id: entry.id,
      day: entry.day,
      kind: entry.kind,
      title,
      time: isPlanTime(entry.time) ? entry.time : null,
      done: entry.done,
      createdAt: entry.createdAt,
    });
  }
  return { items };
}

/** Saves from before the dungeons start with nothing explored; broken entries are dropped. */
function parseDungeon(value: unknown): DungeonState {
  if (!isRecord(value) || !Array.isArray(value.explored)) return EMPTY_DUNGEON;
  const explored = value.explored.filter(
    (entry): entry is ExploredRoom =>
      isRecord(entry) &&
      isFloor(entry.floor) &&
      Number.isInteger(entry.room) &&
      (entry.room as number) >= 0 &&
      (entry.room as number) < roomCount(entry.floor) &&
      typeof entry.at === 'number' &&
      Number.isFinite(entry.at),
  );
  return { explored: explored.map(({ floor, room, at }) => ({ floor, room, at })) };
}

/** Saves from before the armory get the starter gear; unknown or misplaced gear is dropped. */
function parseArmory(value: unknown): ArmoryState {
  if (!isRecord(value)) return STARTER_ARMORY;
  const equipped: Partial<Record<GearSlot, GearId>> = {};
  if (isRecord(value.equipped)) {
    for (const slot of GEAR_SLOTS) {
      const id = value.equipped[slot];
      if (isGearId(id) && getGear(id).slot === slot) equipped[slot] = id;
    }
  }
  const stored = Array.isArray(value.stored) ? value.stored.filter(isGearId) : [];
  return { equipped, stored: [...new Set(stored)] };
}

/** Saves from before the wardrobe have no outfit; unknown or misplaced items are dropped. */
function parseOutfit(value: unknown): Outfit {
  if (!isRecord(value)) return NO_OUTFIT;
  const outfit: Partial<Record<(typeof OUTFIT_SLOTS)[number], string>> = {};
  for (const slot of OUTFIT_SLOTS) {
    const id = value[slot];
    if (isCosmeticId(id) && getCosmetic(id).slot === slot) outfit[slot] = id;
  }
  return outfit as Outfit;
}

function parseSession(value: unknown): ActiveSession | null {
  if (!isRecord(value)) return null;
  const { id, description, startedAt, bankedMs, runningSince } = value;
  if (typeof id !== 'string' || typeof description !== 'string') return null;
  if (!isTimestamp(startedAt) || !isCount(bankedMs)) return null;
  if (runningSince !== null && !isTimestamp(runningSince)) return null;
  return { id, description, startedAt, bankedMs, runningSince };
}

function parseEntry(value: unknown): StudyEntry | null {
  if (!isRecord(value)) return null;
  const { id, description, startedAt, endedAt, durationMs } = value;
  if (typeof id !== 'string' || typeof description !== 'string') return null;
  if (!isTimestamp(startedAt) || !isTimestamp(endedAt) || !isCount(durationMs)) return null;
  return { id, description, startedAt, endedAt, durationMs };
}

function parseWallet(value: unknown): Wallet {
  if (!isRecord(value)) return EMPTY_WALLET;
  return {
    skillPoints: isCount(value.skillPoints) ? Math.floor(value.skillPoints) : 0,
    keys: isCount(value.keys) ? Math.floor(value.keys) : 0,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

// ----- storage access: quota errors or blocked storage must never crash the game -----

function readSafely(storage: KeyValueStorage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeSafely(storage: KeyValueStorage, key: string, value: string): boolean {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
