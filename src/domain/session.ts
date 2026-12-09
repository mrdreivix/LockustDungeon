import { normalizeDescription, type StudyEntry } from './history';
import type { EpochMs, Millis } from './time';

/**
 * A study session in progress.
 *
 * The stopwatch is stored as timestamps rather than a ticking counter: the time
 * stays correct when the app is in the background, the phone sleeps or the page
 * is reloaded — nothing has to run for time to pass.
 */
export interface ActiveSession {
  readonly id: string;
  readonly description: string;
  readonly startedAt: EpochMs;
  /** Study time collected in earlier segments (before the last pause). */
  readonly bankedMs: Millis;
  /** When the currently running segment started; `null` while paused. */
  readonly runningSince: EpochMs | null;
}

export function startSession(id: string, description: string, now: EpochMs): ActiveSession {
  return {
    id,
    description: normalizeDescription(description),
    startedAt: now,
    bankedMs: 0,
    runningSince: now,
  };
}

export function isRunning(session: ActiveSession): boolean {
  return session.runningSince !== null;
}

/**
 * Study time so far. If the device clock jumps backwards (manual time change),
 * the running segment counts as zero instead of going negative.
 */
export function elapsedMs(session: ActiveSession, now: EpochMs): Millis {
  const running = session.runningSince === null ? 0 : Math.max(0, now - session.runningSince);
  return session.bankedMs + running;
}

export function pauseSession(session: ActiveSession, now: EpochMs): ActiveSession {
  if (session.runningSince === null) return session;
  return { ...session, bankedMs: elapsedMs(session, now), runningSince: null };
}

export function resumeSession(session: ActiveSession, now: EpochMs): ActiveSession {
  if (session.runningSince !== null) return session;
  return { ...session, runningSince: now };
}

/** Adds (or with a negative amount removes) study time. Used by the developer tools. */
export function addElapsed(session: ActiveSession, amount: Millis): ActiveSession {
  return { ...session, bankedMs: Math.max(0, session.bankedMs + amount) };
}

export function finishSession(session: ActiveSession, now: EpochMs): StudyEntry {
  return {
    id: session.id,
    description: session.description,
    startedAt: session.startedAt,
    endedAt: now,
    durationMs: elapsedMs(session, now),
  };
}
