import type { Wallet } from './wallet';

/*
 * Keys come in four kinds, all on the key ring in the cellar. The common ones are the dungeon
 * keys Pufek gets for study (one for every 30 minutes) and spends on the rooms of the dungeons.
 * The rare, epic and legendary ones are already counted, but nothing in the game hands them
 * out yet (only the developer tools do).
 */

export type KeyRarity = 'common' | 'rare' | 'epic' | 'legendary';

/** From the commonest to the rarest: the order on the key ring. */
export const KEY_RARITIES: readonly KeyRarity[] = ['common', 'rare', 'epic', 'legendary'];

export type RareKeyRarity = Exclude<KeyRarity, 'common'>;

export const RARE_KEY_RARITIES: readonly RareKeyRarity[] = ['rare', 'epic', 'legendary'];

/** How many keys of each rarer kind the player has. */
export type RareKeys = Readonly<Record<RareKeyRarity, number>>;

export const NO_RARE_KEYS: RareKeys = { rare: 0, epic: 0, legendary: 0 };

export type KeyCounts = Readonly<Record<KeyRarity, number>>;

/** How many keys of each kind hang on the key ring. */
export function keyCounts(wallet: Wallet): KeyCounts {
  return { common: wallet.keys, ...wallet.rareKeys };
}

export function totalKeys(counts: KeyCounts): number {
  return KEY_RARITIES.reduce((sum, rarity) => sum + counts[rarity], 0);
}

/** Adds keys of one kind (never taking any away). */
export function addKeys(wallet: Wallet, rarity: KeyRarity, count: number): Wallet {
  const added = Math.max(0, Math.floor(count));
  if (rarity === 'common') return { ...wallet, keys: wallet.keys + added };
  return { ...wallet, rareKeys: { ...wallet.rareKeys, [rarity]: wallet.rareKeys[rarity] + added } };
}
