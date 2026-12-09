import type { Clock, EpochMs, Millis } from '../domain/time';

/** A clock that only moves when the test says so. */
export interface ManualClock extends Clock {
  advance(amount: Millis): void;
  set(time: EpochMs): void;
}

export function createManualClock(start: EpochMs): ManualClock {
  let current = start;
  return {
    now: () => current,
    advance(amount) {
      current += amount;
    },
    set(time) {
      current = time;
    },
  };
}

/** Predictable ids: `id-1`, `id-2`, … */
export function createSequentialIds(prefix = 'id'): () => string {
  let next = 0;
  return () => `${prefix}-${++next}`;
}

/** Local-time timestamp, so day-based tests do not depend on the machine's time zone. */
export function localTime(
  year: number,
  month: number,
  day: number,
  hour = 12,
  minute = 0,
): EpochMs {
  return new Date(year, month - 1, day, hour, minute).getTime();
}
