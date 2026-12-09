import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { chronicleOf } from '../../domain/achievements';
import type { StudyEntry } from '../../domain/history';
import { MINUTE } from '../../domain/time';
import { bookDays } from './bookDays';

function session(id: string, day: number, hour: number, minutes: number): StudyEntry {
  const startedAt = new Date(2026, 11, day, hour).getTime();
  const durationMs = minutes * MINUTE;
  return { id, description: '', startedAt, endedAt: startedAt + durationMs, durationMs };
}

describe('bookDays', () => {
  it('groups the sessions by day, newest first', () => {
    const { entries } = chronicleOf([
      session('a', 5, 10, 20),
      session('b', 6, 9, 30),
      session('c', 6, 18, 15),
    ]);
    const days = bookDays(entries);
    assert.deepEqual(
      days.map(({ day, totalMs, entries: items }) => [
        day,
        totalMs,
        items.map(({ entry }) => entry.id),
      ]),
      [
        ['2026-12-06', 45 * MINUTE, ['c', 'b']],
        ['2026-12-05', 20 * MINUTE, ['a']],
      ],
    );
  });
});
