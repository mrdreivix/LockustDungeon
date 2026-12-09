import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACHIEVEMENTS,
  BOARD_MEDALS,
  chronicleOf,
  goalProgress,
  medalsOnBoard,
  momentsOf,
} from './achievements';
import type { StudyEntry } from './history';
import { HOUR, MINUTE } from './time';

/** A session in local time: `new Date(2026, 11, 7)` is Monday 7 December 2026. */
function session(
  id: string,
  [month, day, hour, minute]: [number, number, number, number],
  minutes: number,
  description = '',
): StudyEntry {
  const startedAt = new Date(2026, month, day, hour, minute).getTime();
  return {
    id,
    description,
    startedAt,
    endedAt: startedAt + minutes * MINUTE,
    durationMs: minutes * MINUTE,
  };
}

describe('chronicleOf', () => {
  it('has nothing to tell before the first session', () => {
    const record = chronicleOf([]);
    assert.deepEqual(record.entries, []);
    assert.equal(record.stats.totalMs, 0);
    assert.equal(record.earnedAt.size, 0);
  });

  it('tells what the first session brought', () => {
    const first = session('a', [11, 6, 14, 0], 30); // Sunday afternoon, half an hour
    const [entry] = chronicleOf([first]).entries;
    assert.deepEqual(entry?.achievements, ['firstSpark', 'firstKey', 'focus25', 'weekend']);
    assert.deepEqual(entry?.rooms, ['chronicle']);
    assert.deepEqual(entry?.rewards, { skillPoints: 6, keys: 1 });
  });

  it('dates an achievement with the session that reached it', () => {
    const monday = session('a', [11, 7, 10, 0], 40);
    const tuesday = session('b', [11, 8, 10, 0], 40);
    const record = chronicleOf([tuesday, monday]); // the history is kept newest first
    assert.equal(record.earnedAt.get('hour1'), tuesday.endedAt);
    assert.equal(record.earnedAt.get('firstSpark'), monday.endedAt);
    assert.deepEqual(
      record.entries.map(({ entry }) => entry.id),
      ['b', 'a'],
    );
    assert.deepEqual(record.entries[0]?.rooms, ['kitchen']);
  });

  it('counts days in a row once a day has 5 minutes of study', () => {
    const record = chronicleOf([
      session('mon', [11, 7, 18, 0], 10),
      session('tue1', [11, 8, 18, 0], 3),
      session('tue2', [11, 8, 19, 0], 3),
      session('wed', [11, 9, 18, 0], 6),
      session('fri', [11, 11, 18, 0], 30),
    ]);
    assert.equal(record.stats.bestStreak, 3);
    assert.equal(record.stats.studyDays, 4);
    const wednesday = record.entries.find(({ entry }) => entry.id === 'wed');
    assert.ok(wednesday?.achievements.includes('streak3'));
  });

  it('remembers late nights, early mornings and weekends', () => {
    assert.deepEqual(momentsOf(session('n', [11, 8, 22, 30], 45)), ['night']);
    assert.deepEqual(momentsOf(session('m', [11, 8, 6, 30], 45)), ['morning']);
    assert.deepEqual(momentsOf(session('w', [11, 12, 12, 0], 45)), ['weekend']);
    assert.deepEqual(momentsOf(session('d', [11, 8, 12, 0], 45)), []);
  });

  it('counts described sessions and different topics', () => {
    const history = ['Fizyka', 'fizyka', 'Chemia', '', 'Biologia'].map((text, i) =>
      session(`s${i}`, [11, 8, 9 + i, 0], 10, text),
    );
    const { stats } = chronicleOf(history);
    assert.equal(stats.described, 4);
    assert.equal(stats.topics, 3);
    assert.equal(stats.sessions, 5);
    assert.equal(stats.longestMs, 10 * MINUTE);
  });
});

describe('goalProgress', () => {
  it('measures each goal on the history', () => {
    const { stats } = chronicleOf([session('a', [11, 8, 10, 0], 90)]);
    assert.deepEqual(goalProgress({ kind: 'totalStudy', ms: 5 * HOUR }, stats), {
      current: 90 * MINUTE,
      target: 5 * HOUR,
    });
    assert.deepEqual(goalProgress({ kind: 'sessions', count: 10 }, stats), {
      current: 1,
      target: 10,
    });
    assert.deepEqual(goalProgress({ kind: 'moment', moment: 'night' }, stats), {
      current: 0,
      target: 1,
    });
  });
});

describe('medalsOnBoard', () => {
  it('lights the first medal at once and the last one with every achievement', () => {
    const total = ACHIEVEMENTS.length;
    assert.equal(medalsOnBoard(0), 0);
    assert.equal(medalsOnBoard(1), 1);
    assert.equal(medalsOnBoard(total - 1), BOARD_MEDALS - 1);
    assert.equal(medalsOnBoard(total), BOARD_MEDALS);
  });
});
