import type { KeyRarity } from '../keys';
import { KEY_LUCK, type StashKind } from './items';

/*
 * What every test room shares: one to three stars, gold and luck in the stashes for them, the
 * key's tier (a rarer key makes a room harder and its loot better) and agility (it makes timing
 * a little kinder).
 */

export type Stars = 0 | 1 | 2 | 3;

/** A stash of a room, and how many stars it waits for. */
export interface StashSpot {
  readonly stash: StashKind;
  readonly needsStars: number;
}

export const TIER: Readonly<Record<KeyRarity, number>> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
};

export function roomGold(stars: number): number {
  return [0, 6, 12, 20][stars] ?? 0;
}

/** Stars from a share of the best result: three quarters — three, almost half — two, any — one. */
export function starsFromShare(share: number): Stars {
  return share >= 0.75 ? 3 : share >= 0.45 ? 2 : share > 0 ? 1 : 0;
}

/** Luck in the room's stashes: the key's, and more for every star. */
export function roomLuck(key: KeyRarity, stars: number): number {
  return KEY_LUCK[key] * (1 + 0.15 * stars);
}

/** Agility widens timing windows by 2% a point, up to half again. */
export function agilityBonus(agility: number): number {
  return Math.min(0.5, Math.max(0, agility) * 0.02);
}

export const MAX_USEFUL_AGILITY = 25;
