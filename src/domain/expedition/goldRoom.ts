import type { KeyRarity } from '../keys';
import { starsFromShare, type Stars } from './rooms';
import { popWave, waveBest, type Popup } from './slimeRoom';

/*
 * The golden room, a reward before the end: coins pop up from the holes for fifteen seconds,
 * quicker than slimes, now and then a gem, and bombs that blow gold away. What is caught is the
 * room's gold — there is nothing else to search here.
 */

export const GOLD_ROOM_MS = 15_000;

export type GoldKind = 'coin' | 'gem' | 'bomb';

export const GOLD_POINTS: Readonly<Record<GoldKind, number>> = { coin: 2, gem: 10, bomb: -10 };

export function goldWave(seed: number, key: KeyRarity): Popup<GoldKind>[] {
  return popWave<GoldKind>(
    seed,
    key,
    GOLD_ROOM_MS,
    (roll) => (roll < 0.08 ? 'gem' : roll < 0.26 ? 'bomb' : 'coin'),
    0.75,
  );
}

export function goldBest(wave: readonly Popup<GoldKind>[]): number {
  return waveBest(wave, GOLD_POINTS);
}

/** The gold caught (never below nothing) and stars for how much of all of it that was. */
export function goldRush(
  score: number,
  best: number,
): { readonly gold: number; readonly stars: Stars } {
  return { gold: Math.max(0, score), stars: starsFromShare(best > 0 ? score / best : 0) };
}
