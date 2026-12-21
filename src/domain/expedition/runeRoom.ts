import type { KeyRarity } from '../keys';
import { chance, seeded } from './random';
import { TIER, type Stars, type StashSpot } from './rooms';

/*
 * The rune room, the third room of the expedition prototype, a test of memory: runes on a stone
 * wall light up one after another, and the player taps them in the same order. Three rounds, each
 * one rune longer; a round repeated without a slip is a star, a slip ends the round (the right
 * rune shows itself) and the next one begins. A rarer key brings longer orders and quicker
 * flashes; from the epic key on there are six runes instead of four and the last round goes
 * backwards — from the last rune to the first.
 */

export const RUNE_ROUNDS = 3;

/** The pause between two flashes, so that the same rune twice would still blink. */
export const RUNE_GAP_MS = 180;

export interface RuneRound {
  /** The order the runes light up in. */
  readonly runes: readonly number[];
  /** Whether it is repeated from the last rune to the first. */
  readonly backwards: boolean;
}

export interface RuneWall {
  /** How many runes there are on the wall. */
  readonly count: number;
  readonly rounds: readonly RuneRound[];
  /** How long each rune glows while the order is shown. */
  readonly showMs: number;
}

export function runeWall(seed: number, key: KeyRarity): RuneWall {
  const random = seeded(seed);
  const tier = TIER[key];
  const count = tier >= 2 ? 6 : 4;
  const first = [3, 4, 4, 5][tier] ?? 3;
  const rounds = Array.from({ length: RUNE_ROUNDS }, (_, round) => {
    const runes: number[] = [];
    while (runes.length < first + round) {
      // never the same rune twice in a row: a second glow of the same stone is easy to miss
      const rune = Math.floor(random() * count);
      if (rune !== runes.at(-1)) runes.push(rune);
    }
    return { runes, backwards: tier >= 2 && round === RUNE_ROUNDS - 1 };
  });
  return { count, rounds, showMs: [600, 500, 430, 370][tier] ?? 500 };
}

/** How long a round's order takes to show. */
export function showLengthMs(wall: RuneWall, round: RuneRound): number {
  return round.runes.length * (wall.showMs + RUNE_GAP_MS);
}

/** The rune glowing `sinceMs` after a round's order began to show, if any. */
export function runeShownAt(wall: RuneWall, round: RuneRound, sinceMs: number): number | undefined {
  if (sinceMs < 0) return undefined;
  const step = wall.showMs + RUNE_GAP_MS;
  return sinceMs % step < wall.showMs ? round.runes[Math.floor(sinceMs / step)] : undefined;
}

/** The order to tap the runes in. */
export function runeOrder(round: RuneRound): readonly number[] {
  return round.backwards ? [...round.runes].reverse() : round.runes;
}

/** What a tap does after the runes `entered` so far: more to go, the round done, or a slip. */
export function pressRune(
  round: RuneRound,
  entered: readonly number[],
  rune: number,
): 'next' | 'done' | 'wrong' {
  const order = runeOrder(round);
  if (order[entered.length] !== rune) return 'wrong';
  return entered.length + 1 === order.length ? 'done' : 'next';
}

/** A star for every round repeated without a slip. */
export function runeStars(won: number): Stars {
  return Math.max(0, Math.min(3, won)) as Stars;
}

/** The room's stashes: a sack, a barrel or a cabinet, a chest from two stars, the niche for three. */
export function runeStashes(seed: number): StashSpot[] {
  return [
    { stash: 'sack', needsStars: 0 },
    { stash: chance(seeded(seed + 5), 0.5) ? 'barrel' : 'cabinet', needsStars: 0 },
    { stash: 'chest', needsStars: 2 },
    { stash: 'niche', needsStars: 3 },
  ];
}
