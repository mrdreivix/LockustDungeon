import type { ChronicleEntry } from '../../domain/achievements';
import { dayKeyOf, type DayKey, type Millis } from '../../domain/time';

/** One day in the Chronicle's book: its sessions, newest first, and how long they took. */
export interface BookDay {
  readonly day: DayKey;
  readonly totalMs: Millis;
  readonly entries: readonly ChronicleEntry[];
}

/** Groups the sessions (newest first) by the day they ended — as the fireplace counts them. */
export function bookDays(entries: readonly ChronicleEntry[]): BookDay[] {
  const days: { day: DayKey; totalMs: Millis; entries: ChronicleEntry[] }[] = [];
  for (const item of entries) {
    const day = dayKeyOf(item.entry.endedAt);
    let last = days[days.length - 1];
    if (!last || last.day !== day) {
      last = { day, totalMs: 0, entries: [] };
      days.push(last);
    }
    last.entries.push(item);
    last.totalMs += item.entry.durationMs;
  }
  return days;
}
