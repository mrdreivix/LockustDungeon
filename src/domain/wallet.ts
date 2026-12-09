import type { Rewards } from './rewards';

/** Currencies the player owns. Keys open rooms in the dungeons; points will train Pufek. */
export interface Wallet {
  readonly skillPoints: number;
  readonly keys: number;
}

export const EMPTY_WALLET: Wallet = { skillPoints: 0, keys: 0 };

export function deposit(wallet: Wallet, rewards: Rewards): Wallet {
  return {
    skillPoints: wallet.skillPoints + rewards.skillPoints,
    keys: wallet.keys + rewards.keys,
  };
}

/** Pays keys (never below zero: check first that there are enough). */
export function spendKeys(wallet: Wallet, count: number): Wallet {
  return { ...wallet, keys: Math.max(0, wallet.keys - count) };
}
