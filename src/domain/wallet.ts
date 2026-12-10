import { NO_RARE_KEYS, type RareKeys } from './keys';
import type { Rewards } from './rewards';

/** Currencies the player owns. Keys open rooms in the dungeons; points will train Pufek. */
export interface Wallet {
  readonly skillPoints: number;
  /** The common keys: the ones that open rooms in the dungeons. */
  readonly keys: number;
  /** Rare, epic and legendary keys, kept on the key ring in the cellar (see `keys.ts`). */
  readonly rareKeys: RareKeys;
}

export const EMPTY_WALLET: Wallet = { skillPoints: 0, keys: 0, rareKeys: NO_RARE_KEYS };

export function deposit(wallet: Wallet, rewards: Rewards): Wallet {
  return {
    ...wallet,
    skillPoints: wallet.skillPoints + rewards.skillPoints,
    keys: wallet.keys + rewards.keys,
  };
}

/** Pays keys (never below zero: check first that there are enough). */
export function spendKeys(wallet: Wallet, count: number): Wallet {
  return { ...wallet, keys: Math.max(0, wallet.keys - count) };
}
