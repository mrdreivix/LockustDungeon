import { searchStash, type Item } from './items';
import { chance, seeded, shuffled } from './random';
import type { KeyRarity } from '../keys';
import { TIER } from './rooms';

/*
 * Rooms without a game, and what they change for the rest of the way: the shrine's blessings,
 * the merchant's goods, the campfire, and a vault of three chests to choose from (one of them may
 * bite). In the test rooms these effects last until the test rooms are closed, and gold comes
 * from the rooms played (plus a purse to start with).
 */

export interface Effects {
  /** Times the damage of every click. */
  readonly strength: number;
  /** Extra agility points. */
  readonly agility: number;
  /** Times the luck of every stash. */
  readonly luck: number;
  /** Extra places in the backpack. */
  readonly backpack: number;
  /** Extra time between clicks that keeps a combo going. */
  readonly comboMs: number;
  /** Extra torch time (it counts in a whole expedition, not in a single room). */
  readonly torchMs: number;
}

export const NO_EFFECTS: Effects = {
  strength: 1,
  agility: 0,
  luck: 1,
  backpack: 0,
  comboMs: 0,
  torchMs: 0,
};

export function withEffects(base: Effects, change: Partial<Effects>): Effects {
  return {
    strength: base.strength * (change.strength ?? 1),
    agility: base.agility + (change.agility ?? 0),
    luck: base.luck * (change.luck ?? 1),
    backpack: base.backpack + (change.backpack ?? 0),
    comboMs: base.comboMs + (change.comboMs ?? 0),
    torchMs: base.torchMs + (change.torchMs ?? 0),
  };
}

/** The gold the test rooms start with, so the merchant can be tried at once. */
export const TEST_PURSE = 40;

export type BlessingId = 'might' | 'rhythm' | 'packs' | 'flame' | 'fortune' | 'nimble';

export const BLESSING_IDS: readonly BlessingId[] = [
  'might',
  'rhythm',
  'packs',
  'flame',
  'fortune',
  'nimble',
];

export const BLESSINGS: Readonly<Record<BlessingId, Partial<Effects>>> = {
  might: { strength: 1.2 },
  rhythm: { comboMs: 200 },
  packs: { backpack: 2 },
  flame: { torchMs: 45_000 },
  fortune: { luck: 1.4 },
  nimble: { agility: 6 },
};

/** The shrine offers three blessings; one can be taken. */
export function shrineOffer(seed: number): BlessingId[] {
  return shuffled(seeded(seed), BLESSING_IDS).slice(0, 3);
}

export type WareId = 'oil' | 'potion' | 'packs';

export const WARE_IDS: readonly WareId[] = ['oil', 'potion', 'packs'];

export const WARES: Readonly<
  Record<WareId, { readonly price: number; readonly gives: Partial<Effects> }>
> = {
  oil: { price: 15, gives: { torchMs: 30_000 } },
  potion: { price: 25, gives: { strength: 1.25 } },
  packs: { price: 30, gives: { backpack: 1 } },
};

export type CampfireId = 'rest' | 'sharpen';

export const CAMPFIRE_IDS: readonly CampfireId[] = ['rest', 'sharpen'];

export const CAMPFIRE: Readonly<Record<CampfireId, Partial<Effects>>> = {
  rest: { torchMs: 30_000 },
  sharpen: { strength: 1.15 },
};

export interface VaultChest {
  readonly mimic: boolean;
  readonly items: readonly Item[];
}

/** How likely one of the three chests is a mimic (more with a rarer key). */
export function mimicChance(key: KeyRarity): number {
  return [0.3, 0.35, 0.4, 0.45][TIER[key]] ?? 0.35;
}

/** Three chests, sometimes one of them a mimic. */
export function vaultChests(seed: number, key: KeyRarity, luck: number): VaultChest[] {
  const random = seeded(seed);
  const mimic = chance(random, mimicChance(key)) ? Math.floor(random() * 3) : -1;
  return [0, 1, 2].map((i) => ({
    mimic: i === mimic,
    items: i === mimic ? [] : searchStash(random, 'chest', luck),
  }));
}

/** What a beaten mimic spits out: a sarcophagus's worth. */
export function mimicPrize(seed: number, luck: number): Item[] {
  return searchStash(seeded(seed + 77), 'sarcophagus', luck);
}
