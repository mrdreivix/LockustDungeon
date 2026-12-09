import { MIN_SAVED_SESSION } from './rewards';
import { HOUR, type Millis } from './time';

/** Every place in Pufek's house, including the expansion slot. */
export type RoomId =
  | 'salon'
  | 'kitchen'
  | 'chronicle'
  | 'wardrobe'
  | 'cellar'
  | 'armory'
  | 'shop'
  | 'attic'
  | 'greenhouse';

/** Extra condition for entering a room — the hook for house progression. */
export interface UnlockRule {
  readonly kind: 'totalStudy';
  readonly minMs: Millis;
}

export interface RoomDefinition {
  readonly id: RoomId;
  /** `false` until the room's screen exists in the game; such rooms are shown greyed out. */
  readonly implemented: boolean;
  readonly unlock?: UnlockRule;
}

export type RoomStatus = 'available' | 'locked' | 'comingSoon';

export interface PlayerProgress {
  readonly totalStudyMs: Millis;
}

/**
 * The house catalogue, in the order rooms open. The house grows with the player:
 * the Chronicle opens with the first saved session, then one room per hour of study.
 * To add a room: build its screen, then flip `implemented`.
 */
export const ROOMS: readonly RoomDefinition[] = [
  { id: 'salon', implemented: true },
  { id: 'chronicle', implemented: true, unlock: { kind: 'totalStudy', minMs: MIN_SAVED_SESSION } },
  { id: 'kitchen', implemented: true, unlock: { kind: 'totalStudy', minMs: 1 * HOUR } },
  { id: 'wardrobe', implemented: true, unlock: { kind: 'totalStudy', minMs: 2 * HOUR } },
  { id: 'cellar', implemented: true, unlock: { kind: 'totalStudy', minMs: 3 * HOUR } },
  { id: 'armory', implemented: true, unlock: { kind: 'totalStudy', minMs: 4 * HOUR } },
  { id: 'shop', implemented: true, unlock: { kind: 'totalStudy', minMs: 5 * HOUR } },
  { id: 'attic', implemented: false },
  { id: 'greenhouse', implemented: false },
];

export function getRoom(id: RoomId): RoomDefinition {
  const room = ROOMS.find((candidate) => candidate.id === id);
  if (!room) throw new Error(`Unknown room: ${id}`);
  return room;
}

export function isUnlocked(rule: UnlockRule | undefined, progress: PlayerProgress): boolean {
  if (!rule) return true;
  return progress.totalStudyMs >= rule.minMs;
}

export function roomStatus(room: RoomDefinition, progress: PlayerProgress): RoomStatus {
  if (!room.implemented) return 'comingSoon';
  return isUnlocked(room.unlock, progress) ? 'available' : 'locked';
}

export interface UnlockProgress {
  /** 0 → 1 progress towards opening the room. */
  readonly fraction: number;
  readonly remainingMs: Millis;
}

export function unlockProgress(rule: UnlockRule, progress: PlayerProgress): UnlockProgress {
  return {
    fraction: rule.minMs > 0 ? Math.min(1, progress.totalStudyMs / rule.minMs) : 1,
    remainingMs: Math.max(0, rule.minMs - progress.totalStudyMs),
  };
}

/** Rooms that open when the progress grows from `before` to `after` — worth celebrating. */
export function newlyUnlockedRooms(before: PlayerProgress, after: PlayerProgress): RoomId[] {
  return ROOMS.filter(
    (room) => roomStatus(room, before) !== 'available' && roomStatus(room, after) === 'available',
  ).map((room) => room.id);
}
