import type { EpochMs, Millis } from './time';

export const DESCRIPTION_MAX_LENGTH = 140;

/**
 * One finished study session. The list of entries is the player's study history —
 * the future Chronicle (Kronika) room is built from it.
 */
export interface StudyEntry {
  readonly id: string;
  /** What the player worked on, in their own words. May be empty. */
  readonly description: string;
  readonly startedAt: EpochMs;
  readonly endedAt: EpochMs;
  /** Real study time — pauses are not counted. */
  readonly durationMs: Millis;
}

/** Collapses whitespace and limits the length, so descriptions stay tidy in lists. */
export function normalizeDescription(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, DESCRIPTION_MAX_LENGTH);
}

export function renameEntry(
  history: readonly StudyEntry[],
  entryId: string,
  description: string,
): readonly StudyEntry[] {
  const normalized = normalizeDescription(description);
  return history.map((entry) =>
    entry.id === entryId && entry.description !== normalized
      ? { ...entry, description: normalized }
      : entry,
  );
}

/** Distinct, non-empty descriptions, newest first — quick picks for the next session. */
export function recentDescriptions(history: readonly StudyEntry[], limit: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entry of history) {
    if (result.length >= limit) break;
    const key = entry.description.toLocaleLowerCase('pl');
    if (entry.description === '' || seen.has(key)) continue;
    seen.add(key);
    result.push(entry.description);
  }
  return result;
}
