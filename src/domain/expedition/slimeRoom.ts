import type { KeyRarity } from '../keys';
import { chance, pick, seeded } from './random';
import { starsFromShare, TIER, type Stars, type StashSpot } from './rooms';

/*
 * The slime room, the first room of the expedition prototype. Slimes pop up from nine holes for
 * twenty seconds: a tap on one is a point, a golden one three, a bomb takes five away. The score
 * gives one to three stars, and the stars give gold, better luck in the room's stashes and, from
 * two stars, the chest in the corner. A rarer key makes the slimes quicker (and the loot better).
 */

export const SLIME_ROOM_MS = 20_000;

export type SlimeKind = 'slime' | 'gold' | 'bomb';

/** Something that pops up from a hole for a while: a slime here, a coin in the golden room. */
export interface Popup<K extends string> {
  readonly id: number;
  readonly hole: number;
  readonly kind: K;
  /** When it pops up and hides again, in ms from the start. */
  readonly from: number;
  readonly until: number;
}

export type Slime = Popup<SlimeKind>;

export const HOLES = 9;

export const SLIME_POINTS: Readonly<Record<SlimeKind, number>> = { slime: 1, gold: 3, bomb: -5 };

/**
 * When and where things pop up; no hole holds two at once. A rarer key makes them come quicker
 * and stay shorter; `pace` below 1 makes them come quicker still.
 */
export function popWave<K extends string>(
  seed: number,
  key: KeyRarity,
  durationMs: number,
  kindOf: (roll: number) => K,
  pace = 1,
): Popup<K>[] {
  const random = seeded(seed);
  const tier = TIER[key];
  const every = (760 - 90 * tier) * pace;
  const stay = 1250 - 110 * tier;
  const popups: Popup<K>[] = [];
  for (let at = 400; at < durationMs - stay; at += every * (0.75 + random() * 0.5)) {
    const free = [...Array(HOLES).keys()].filter((hole) =>
      popups.every((popup) => popup.hole !== hole || popup.until + 150 < at),
    );
    if (free.length === 0) continue;
    const kind = kindOf(random());
    popups.push({ id: popups.length, hole: pick(random, free), kind, from: at, until: at + stay });
  }
  return popups;
}

export function slimeWave(seed: number, key: KeyRarity, durationMs = SLIME_ROOM_MS): Slime[] {
  return popWave<SlimeKind>(seed, key, durationMs, (roll) =>
    roll < 0.15 ? 'gold' : roll < 0.3 ? 'bomb' : 'slime',
  );
}

/** The best score a wave allows: everything worth points hit, nothing that takes them. */
export function waveBest<K extends string>(
  wave: readonly Popup<K>[],
  points: Readonly<Record<K, number>>,
): number {
  return wave.reduce((sum, popup) => sum + Math.max(0, points[popup.kind]), 0);
}

export function bestScore(slimes: readonly Slime[]): number {
  return waveBest(slimes, SLIME_POINTS);
}

/** Three quarters of the best score or more — three stars; almost half — two; any — one. */
export function slimeStars(score: number, best: number): Stars {
  return starsFromShare(best > 0 ? score / best : 0);
}

/** The stashes to search: a barrel and a cabinet, the chest from two stars, sometimes a loose brick. */
export function slimeStashes(seed: number): StashSpot[] {
  const stashes: StashSpot[] = [
    { stash: 'barrel', needsStars: 0 },
    { stash: 'cabinet', needsStars: 0 },
    { stash: 'chest', needsStars: 2 },
  ];
  if (chance(seeded(seed + 1), 0.4)) stashes.push({ stash: 'brick', needsStars: 0 });
  return stashes;
}
