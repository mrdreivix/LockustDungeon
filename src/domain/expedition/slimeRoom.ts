import { KEY_LUCK, type StashKind } from './items';
import type { KeyRarity } from '../keys';
import { chance, pick, seeded } from './random';

/*
 * The slime room, the first room of the expedition prototype. Slimes pop up from nine holes for
 * twenty seconds: a tap on one is a point, a golden one three, a bomb takes five away. The score
 * gives one to three stars, and the stars give gold, better luck in the room's stashes and, from
 * two stars, the chest in the corner. A rarer key makes the slimes quicker (and the loot better).
 */

export const SLIME_ROOM_MS = 20_000;

export type SlimeKind = 'slime' | 'gold' | 'bomb';

export interface Slime {
  readonly id: number;
  readonly hole: number;
  readonly kind: SlimeKind;
  /** When it pops up and hides again, in ms from the start. */
  readonly from: number;
  readonly until: number;
}

export const HOLES = 9;

export const SLIME_POINTS: Readonly<Record<SlimeKind, number>> = { slime: 1, gold: 3, bomb: -5 };

const TIER: Readonly<Record<KeyRarity, number>> = { common: 0, rare: 1, epic: 2, legendary: 3 };

/** When and where the slimes pop up; no hole holds two at once. */
export function slimeWave(seed: number, key: KeyRarity, durationMs = SLIME_ROOM_MS): Slime[] {
  const random = seeded(seed);
  const tier = TIER[key];
  const every = 760 - 90 * tier;
  const stay = 1250 - 110 * tier;
  const slimes: Slime[] = [];
  for (let at = 400; at < durationMs - stay; at += every * (0.75 + random() * 0.5)) {
    const free = [...Array(HOLES).keys()].filter((hole) =>
      slimes.every((slime) => slime.hole !== hole || slime.until + 150 < at),
    );
    if (free.length === 0) continue;
    const roll = random();
    const kind: SlimeKind = roll < 0.15 ? 'gold' : roll < 0.3 ? 'bomb' : 'slime';
    slimes.push({ id: slimes.length, hole: pick(random, free), kind, from: at, until: at + stay });
  }
  return slimes;
}

/** The best score a wave allows: every slime and golden one hit, no bomb. */
export function bestScore(slimes: readonly Slime[]): number {
  return slimes.reduce((sum, slime) => sum + Math.max(0, SLIME_POINTS[slime.kind]), 0);
}

/** Three quarters of the best score or more — three stars; almost half — two; any — one. */
export function slimeStars(score: number, best: number): 0 | 1 | 2 | 3 {
  const share = best > 0 ? score / best : 0;
  return share >= 0.75 ? 3 : share >= 0.45 ? 2 : share > 0 ? 1 : 0;
}

export function roomGold(stars: number): number {
  return [0, 6, 12, 20][stars] ?? 0;
}

/** Luck in the room's stashes: the key's, and more for every star. */
export function roomLuck(key: KeyRarity, stars: number): number {
  return KEY_LUCK[key] * (1 + 0.15 * stars);
}

/** The stashes to search: a barrel and a cabinet, the chest from two stars, sometimes a loose brick. */
export function roomStashes(seed: number): { stash: StashKind; needsStars: number }[] {
  const stashes: { stash: StashKind; needsStars: number }[] = [
    { stash: 'barrel', needsStars: 0 },
    { stash: 'cabinet', needsStars: 0 },
    { stash: 'chest', needsStars: 2 },
  ];
  if (chance(seeded(seed + 1), 0.4)) stashes.push({ stash: 'brick', needsStars: 0 });
  return stashes;
}
