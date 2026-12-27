import {
  GEAR_SLOTS,
  getGear,
  isGearId,
  STARTER_ARMORY,
  type ArmoryState,
  type GearId,
  type GearSlot,
} from '../domain/armory';
import { EMPTY_BOOK, type Book } from '../domain/book';
import {
  EMPTY_DUNGEON,
  isFloor,
  roomCount,
  type DungeonState,
  type ExploredRoom,
} from '../domain/dungeon';
import {
  CARDS_MAX,
  DECKS_MAX,
  EMPTY_FLASHCARDS,
  MAX_INTERVAL,
  normalizeCardSide,
  normalizeDeckName,
  type Card,
  type Deck,
  type Flashcards,
} from '../domain/flashcards';
import type { StudyEntry } from '../domain/history';
import { isNoteColor, normalizeNoteText, NOTES_MAX, type Note } from '../domain/notes';
import {
  EMPTY_PLANNER,
  isEndTimeFor,
  isPlanKind,
  isPlanPriority,
  isPlanTime,
  normalizePlanTitle,
  PLAN_ITEMS_MAX,
  type PlanItem,
  type Planner,
} from '../domain/planner';
import {
  isProjectColor,
  normalizeProjectName,
  normalizeTopicTitle,
  PROJECTS_MAX,
  TOPICS_MAX,
  type Project,
  type Topic,
} from '../domain/projects';
import type { ActiveSession } from '../domain/session';
import { isDayKey } from '../domain/time';
import { NO_RARE_KEYS, type RareKeyRarity, type RareKeys } from '../domain/keys';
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
    book: parseBook(value.book),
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
    const time = isPlanTime(entry.time) ? entry.time : null;
    items.push({
      id: entry.id,
      day: entry.day,
      kind: entry.kind,
      title,
      time,
      // saves from before the book: no end hours, every task as important as the next
      endTime: isEndTimeFor(time, entry.endTime) ? entry.endTime : null,
      priority: entry.kind === 'task' && isPlanPriority(entry.priority) ? entry.priority : 'normal',
      done: entry.done,
      createdAt: entry.createdAt,
    });
  }
  return { items };
}

/** Saves from before the book get an empty one; broken or repeated entries are dropped. */
function parseBook(value: unknown): Book {
  if (!isRecord(value)) return EMPTY_BOOK;
  return {
    flashcards: parseFlashcards(value.flashcards),
    notes: parseNotes(value.notes),
    projects: parseProjects(value.projects),
  };
}

function parseFlashcards(value: unknown): Flashcards {
  if (!isRecord(value) || !Array.isArray(value.decks)) return EMPTY_FLASHCARDS;
  const decks: Deck[] = [];
  const deckIds = new Set<string>();
  for (const entry of value.decks) {
    if (decks.length >= DECKS_MAX) break;
    if (!isRecord(entry) || !isNewId(entry.id, deckIds) || !isTimestamp(entry.createdAt)) continue;
    const name = typeof entry.name === 'string' ? normalizeDeckName(entry.name) : '';
    if (name === '') continue;
    deckIds.add(entry.id);
    decks.push({ id: entry.id, name, createdAt: entry.createdAt });
  }
  const cards: Card[] = [];
  const cardIds = new Set<string>();
  for (const entry of Array.isArray(value.cards) ? value.cards : []) {
    if (cards.length >= CARDS_MAX) break;
    if (
      !isRecord(entry) ||
      !isNewId(entry.id, cardIds) ||
      typeof entry.deckId !== 'string' ||
      !deckIds.has(entry.deckId) ||
      !isDayKey(entry.due) ||
      !Number.isInteger(entry.interval) ||
      (entry.interval as number) < 0 ||
      !Number.isInteger(entry.reviews) ||
      (entry.reviews as number) < 0 ||
      !isTimestamp(entry.createdAt)
    ) {
      continue;
    }
    const front = typeof entry.front === 'string' ? normalizeCardSide(entry.front) : '';
    const back = typeof entry.back === 'string' ? normalizeCardSide(entry.back) : '';
    if (front === '' || back === '') continue;
    cardIds.add(entry.id);
    cards.push({
      id: entry.id,
      deckId: entry.deckId,
      front,
      back,
      due: entry.due,
      interval: Math.min(entry.interval as number, MAX_INTERVAL),
      reviews: entry.reviews as number,
      createdAt: entry.createdAt,
    });
  }
  return { decks, cards };
}

function parseNotes(value: unknown): readonly Note[] {
  if (!Array.isArray(value)) return [];
  const notes: Note[] = [];
  const ids = new Set<string>();
  for (const entry of value) {
    if (notes.length >= NOTES_MAX) break;
    if (
      !isRecord(entry) ||
      !isNewId(entry.id, ids) ||
      !isNoteColor(entry.color) ||
      (entry.pinnedAt !== null && !isTimestamp(entry.pinnedAt)) ||
      !isTimestamp(entry.createdAt) ||
      !isTimestamp(entry.updatedAt)
    ) {
      continue;
    }
    const text = typeof entry.text === 'string' ? normalizeNoteText(entry.text) : '';
    if (text === '') continue;
    ids.add(entry.id);
    notes.push({
      id: entry.id,
      text,
      color: entry.color,
      pinnedAt: entry.pinnedAt,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
    });
  }
  return notes;
}

function parseProjects(value: unknown): readonly Project[] {
  if (!Array.isArray(value)) return [];
  const projects: Project[] = [];
  const ids = new Set<string>();
  for (const entry of value) {
    if (projects.length >= PROJECTS_MAX) break;
    if (
      !isRecord(entry) ||
      !isNewId(entry.id, ids) ||
      !isProjectColor(entry.color) ||
      (entry.deadline !== null && !isDayKey(entry.deadline)) ||
      !isTimestamp(entry.createdAt)
    ) {
      continue;
    }
    const name = typeof entry.name === 'string' ? normalizeProjectName(entry.name) : '';
    if (name === '') continue;
    const topics: Topic[] = [];
    for (const topic of Array.isArray(entry.topics) ? entry.topics : []) {
      if (topics.length >= TOPICS_MAX) break;
      if (!isRecord(topic) || !isNewId(topic.id, ids) || typeof topic.done !== 'boolean') continue;
      const title = typeof topic.title === 'string' ? normalizeTopicTitle(topic.title) : '';
      if (title === '') continue;
      ids.add(topic.id);
      topics.push({ id: topic.id, title, done: topic.done });
    }
    ids.add(entry.id);
    projects.push({
      id: entry.id,
      name,
      color: entry.color,
      deadline: entry.deadline,
      topics,
      createdAt: entry.createdAt,
    });
  }
  return projects;
}

/** A non-empty id not seen before in the same list. */
function isNewId(value: unknown, seen: ReadonlySet<string>): value is string {
  return typeof value === 'string' && value !== '' && !seen.has(value);
}

/**
 * Saves from before the dungeons start with nothing explored, and saves from before the keeper
 * meet him in the cellar; broken entries are dropped.
 */
function parseDungeon(value: unknown): DungeonState {
  if (!isRecord(value)) return EMPTY_DUNGEON;
  const keeperBeaten = value.keeperBeaten === true;
  if (!Array.isArray(value.explored)) return { ...EMPTY_DUNGEON, keeperBeaten };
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
  return { explored: explored.map(({ floor, room, at }) => ({ floor, room, at })), keeperBeaten };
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
    rareKeys: parseRareKeys(value.rareKeys),
  };
}

/** The rarer keys (saves from before them have none). */
function parseRareKeys(value: unknown): RareKeys {
  if (!isRecord(value)) return NO_RARE_KEYS;
  const count = (rarity: RareKeyRarity) => {
    const kept = value[rarity];
    return isCount(kept) ? Math.floor(kept) : 0;
  };
  return { rare: count('rare'), epic: count('epic'), legendary: count('legendary') };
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
