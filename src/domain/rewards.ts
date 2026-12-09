import { MINUTE, type Millis } from './time';

/** Every 5 minutes of study gives one skill point for training creatures. */
export const SKILL_POINT_EVERY: Millis = 5 * MINUTE;
/** Every 30 minutes of study gives one dungeon key. */
export const KEY_EVERY: Millis = 30 * MINUTE;
/** Shorter sessions are not saved and give nothing — protects the history from accidental taps. */
export const MIN_SAVED_SESSION: Millis = MINUTE;

export interface Rewards {
  readonly skillPoints: number;
  readonly keys: number;
}

export const NO_REWARDS: Rewards = { skillPoints: 0, keys: 0 };

/**
 * Rewards earned when the player's lifetime study total grows from `fromTotal` to `toTotal`.
 *
 * Counting thresholds on the lifetime total means leftover minutes are never lost:
 * 3 minutes today and 2 minutes tomorrow still make one skill point.
 */
export function rewardsBetween(fromTotal: Millis, toTotal: Millis): Rewards {
  const crossed = (every: Millis) =>
    Math.max(0, Math.floor(toTotal / every) - Math.floor(fromTotal / every));
  return { skillPoints: crossed(SKILL_POINT_EVERY), keys: crossed(KEY_EVERY) };
}

export function hasRewards(rewards: Rewards): boolean {
  return rewards.skillPoints > 0 || rewards.keys > 0;
}

export interface CycleProgress {
  /** 0 → 1 progress through the current cycle. */
  readonly fraction: number;
  /** Time left until the next milestone. */
  readonly remainingMs: Millis;
}

/** Progress towards the next milestone of a repeating cycle, e.g. the next key. */
export function cycleProgress(total: Millis, cycle: Millis): CycleProgress {
  const intoCycle = ((total % cycle) + cycle) % cycle;
  return { fraction: intoCycle / cycle, remainingMs: cycle - intoCycle };
}
