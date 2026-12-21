import type { KeyRarity } from '../keys';
import { chance, seeded } from './random';
import { agilityBonus, TIER, type Stars, type StashSpot } from './rooms';

/*
 * The trap corridor: blades drop from the ceiling across the way, each in a rhythm of its own —
 * up for a while, a shake, down, up again. Pufek has to jump past them one after another, and a
 * jump takes a moment: it gets through only if the blades stay up until it lands. The shaking
 * comes a little earlier than a jump lasts, so a jump started before the shaking always gets
 * through, and one started while they shake does not. Three hearts; every blade that hits takes
 * one, and with none left Pufek turns back. A rarer key brings more blades, quicker and down for
 * longer; agility keeps them up longer.
 */

/** How long a jump takes. */
export const JUMP_MS = 380;

/** The blades shake this long before they drop (longer than a jump, with the screen's lag to spare). */
export const TRAP_WARNING_MS = 450;

export const HEARTS = 3;

export interface Trap {
  /** One whole rhythm: up, then down. */
  readonly periodMs: number;
  /** How long the blades stay up in each rhythm (they are up first). */
  readonly upMs: number;
  /** Where in its rhythm the trap is when it is reached. */
  readonly offsetMs: number;
}

export function trapCorridor(seed: number, key: KeyRarity, agility: number): Trap[] {
  const random = seeded(seed);
  const tier = TIER[key];
  const share = Math.min(
    0.8,
    ([0.62, 0.56, 0.5, 0.45][tier] ?? 0.55) * (1 + agilityBonus(agility)),
  );
  return Array.from({ length: 4 + tier }, () => {
    const periodMs = ([2000, 1800, 1650, 1500][tier] ?? 1800) + Math.floor(random() * 500);
    return {
      periodMs,
      upMs: Math.round(periodMs * share),
      offsetMs: Math.floor(random() * periodMs),
    };
  });
}

/** How far into its rhythm a trap is, `elapsedMs` after it was reached. */
export function rhythmAt(trap: Trap, elapsedMs: number): number {
  return (((elapsedMs + trap.offsetMs) % trap.periodMs) + trap.periodMs) % trap.periodMs;
}

export type TrapState = 'up' | 'shaking' | 'down';

export function trapState(trap: Trap, elapsedMs: number): TrapState {
  const t = rhythmAt(trap, elapsedMs);
  if (t >= trap.upMs) return 'down';
  return t >= trap.upMs - TRAP_WARNING_MS ? 'shaking' : 'up';
}

/** A jump started `elapsedMs` after the trap was reached gets through if the blades stay up until it lands. */
export function jumpClears(trap: Trap, elapsedMs: number): boolean {
  return rhythmAt(trap, elapsedMs) + JUMP_MS <= trap.upMs;
}

/** Stars for the hearts kept: all three — three stars; none — Pufek turned back. */
export function trapStars(hits: number): Stars {
  return hits <= 0 ? 3 : hits === 1 ? 2 : hits === 2 ? 1 : 0;
}

/** The stashes: a sack and a barrel or a cabinet by the way, and past the blades, from two stars, a lost pack. */
export function trapStashes(seed: number): StashSpot[] {
  return [
    { stash: 'sack', needsStars: 0 },
    { stash: chance(seeded(seed + 7), 0.5) ? 'barrel' : 'cabinet', needsStars: 0 },
    { stash: 'pack', needsStars: 2 },
  ];
}
