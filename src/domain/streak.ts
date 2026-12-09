import type { StudyEntry } from './history';
import { addDays, dayKeyOf, MINUTE, type DayKey, type Millis } from './time';

/** Minimum study time for a day to keep the streak (and the fireplace) going. */
export const STREAK_DAILY_MINIMUM: Millis = 5 * MINUTE;

/** How strongly the fireplace burns — it mirrors the daily streak. */
export type FireLevel = 'embers' | 'small' | 'steady' | 'roaring';

export interface DayActivity {
  readonly day: DayKey;
  readonly studiedMs: Millis;
  /** Whether this day counts towards the streak. */
  readonly counts: boolean;
}

/** Total study time per local day. A session belongs to the day it ended. */
export function studyByDay(history: readonly StudyEntry[]): Map<DayKey, Millis> {
  const totals = new Map<DayKey, Millis>();
  for (const entry of history) {
    const day = dayKeyOf(entry.endedAt);
    totals.set(day, (totals.get(day) ?? 0) + entry.durationMs);
  }
  return totals;
}

/**
 * Number of days in a row with enough study. Today is still in progress, so a
 * streak that reached yesterday stays alive until the day is over.
 */
export function currentStreak(history: readonly StudyEntry[], today: DayKey): number {
  const totals = studyByDay(history);
  const counts = (day: DayKey) => (totals.get(day) ?? 0) >= STREAK_DAILY_MINIMUM;

  let day = counts(today) ? today : addDays(today, -1);
  let streak = 0;
  while (counts(day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

/** The last `count` days, oldest first, ending with today. */
export function recentDays(
  history: readonly StudyEntry[],
  today: DayKey,
  count: number,
): DayActivity[] {
  const totals = studyByDay(history);
  return Array.from({ length: count }, (_, index) => {
    const day = addDays(today, index - count + 1);
    const studiedMs = totals.get(day) ?? 0;
    return { day, studiedMs, counts: studiedMs >= STREAK_DAILY_MINIMUM };
  });
}

export function fireLevelFor(streak: number): FireLevel {
  if (streak >= 7) return 'roaring';
  if (streak >= 3) return 'steady';
  if (streak >= 1) return 'small';
  return 'embers';
}
