import type { KeyRarity } from '../keys';
import { chance, seeded } from './random';
import { agilityBonus, roomGold, TIER, type Stars, type StashSpot } from './rooms';

/*
 * The lock room, the second room of the expedition prototype: the heavy door of a vault with a
 * lock of three to five pins, and three lockpicks. For each pin a needle sweeps along a bar there
 * and back; a tap while it is in the green field sets the pin (in its golden middle: perfect, for
 * bonus gold), a tap outside it breaks a lockpick. All pins set: the door opens, with stars for
 * the lockpicks kept, and the vault behind it can be searched; all lockpicks broken: it stays
 * shut. A rarer key brings more pins and a quicker needle; agility widens the field.
 */

export const LOCKPICKS = 3;

/** Bonus gold for every pin set right in the middle. */
export const PERFECT_GOLD = 3;

/**
 * A tap reaches the game a little after the eye saw the needle (the screen shows it late, the
 * finger lands late), so a pick is judged where the needle was this long before the tap.
 */
export const SEEN_LAG_MS = 40;

export interface LockPin {
  /** The green field along the bar, 0…1. */
  readonly from: number;
  readonly to: number;
  /** Its golden middle. */
  readonly perfectFrom: number;
  readonly perfectTo: number;
  /** Time of one sweep there and back. */
  readonly periodMs: number;
}

/** How wide the green field is (a share of the bar) before agility. */
export function fieldWidth(key: KeyRarity): number {
  return [0.18, 0.15, 0.12, 0.1][TIER[key]] ?? 0.15;
}

export function lockPins(seed: number, key: KeyRarity, agility: number): LockPin[] {
  const random = seeded(seed);
  const tier = TIER[key];
  const count = [3, 4, 5, 5][tier] ?? 3;
  const width = fieldWidth(key) * (1 + agilityBonus(agility));
  const perfect = width * 0.3;
  return Array.from({ length: count }, (_, i) => {
    const middle = 0.08 + width / 2 + random() * (0.84 - width);
    return {
      from: middle - width / 2,
      to: middle + width / 2,
      perfectFrom: middle - perfect / 2,
      perfectTo: middle + perfect / 2,
      periodMs: ([1700, 1450, 1250, 1100][tier] ?? 1500) - i * 60,
    };
  });
}

/** Where the needle is after `elapsedMs`: there and back along the bar, 0…1. */
export function needleAt(elapsedMs: number, periodMs: number): number {
  const phase = (((elapsedMs % periodMs) + periodMs) % periodMs) / periodMs;
  return phase < 0.5 ? phase * 2 : 2 - phase * 2;
}

export type PickResult = 'perfect' | 'set' | 'miss';

/** The pick of a tap `tapMs` after the needle of `pin` set off, judged where the player saw it. */
export function pickTap(tapMs: number, pin: LockPin): PickResult {
  return pickAt(needleAt(tapMs - SEEN_LAG_MS, pin.periodMs), pin);
}

export function pickAt(position: number, pin: LockPin): PickResult {
  if (position >= pin.perfectFrom && position <= pin.perfectTo) return 'perfect';
  return position >= pin.from && position <= pin.to ? 'set' : 'miss';
}

/** Stars for the lockpicks kept: all three — three stars; none left — the door stays shut. */
export function lockStars(misses: number): Stars {
  return misses <= 0 ? 3 : misses === 1 ? 2 : misses === 2 ? 1 : 0;
}

export function lockGold(stars: Stars, perfects: number): number {
  return stars === 0 ? 0 : roomGold(stars) + PERFECT_GOLD * perfects;
}

/** The room's stashes: a sack and a barrel, sometimes a cabinet, and the vault behind the door. */
export function lockStashes(seed: number): StashSpot[] {
  const stashes: StashSpot[] = [
    { stash: 'sack', needsStars: 0 },
    { stash: 'barrel', needsStars: 0 },
  ];
  if (chance(seeded(seed + 3), 0.5)) stashes.push({ stash: 'cabinet', needsStars: 0 });
  stashes.push({ stash: 'vault', needsStars: 1 });
  return stashes;
}
