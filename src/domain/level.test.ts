import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { localTime } from '../testing/fakes';
import { dungeonProgress, EMPTY_DUNGEON, explore, frontierOf, type DungeonState } from './dungeon';
import type { StudyEntry } from './history';
import {
  focusBonus,
  levelForXp,
  levelProgress,
  playerLevel,
  streakBonus,
  xpForLevel,
  type LevelSources,
} from './level';
import { EMPTY_PLANNER, type PlanItem } from './planner';
import { dayKeyOf, HOUR, MINUTE, type EpochMs } from './time';

let ids = 0;

/** A session of `minutes` of study that ended at `endedAt`. */
function session(endedAt: EpochMs, minutes: number, description = ''): StudyEntry {
  const durationMs = minutes * MINUTE;
  return { id: `s${++ids}`, description, startedAt: endedAt - durationMs, endedAt, durationMs };
}

/** 18:00 on a day of December 2026 (the 9th is a Wednesday). */
function evening(day: number, minute = 0): EpochMs {
  return localTime(2026, 12, day, 18, minute);
}

function levelOf(history: readonly StudyEntry[], extra: Partial<LevelSources> = {}, day = 20) {
  return playerLevel(
    { history, planner: EMPTY_PLANNER, dungeon: EMPTY_DUNGEON, ...extra },
    dayKeyOf(evening(day)),
  );
}

function plan(day: number, done: boolean, createdAt: EpochMs): PlanItem {
  return {
    id: `p${++ids}`,
    day: dayKeyOf(evening(day)),
    kind: 'task',
    title: 'Zadanie',
    time: null,
    endTime: null,
    priority: 'normal',
    done,
    createdAt,
  };
}

describe('levels', () => {
  it('need 100 points more for every next level', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5, 10, 20].map(xpForLevel),
      [0, 100, 300, 600, 1000, 4500, 19000],
    );
    assert.deepEqual([0, 99, 100, 299, 300, 4499, 4500].map(levelForXp), [1, 1, 2, 2, 3, 9, 10]);
    assert.deepEqual(levelProgress(350), { xp: 350, level: 3, from: 300, to: 600 });
  });

  it('start at level 1 with nothing done', () => {
    const level = levelOf([]);
    assert.equal(level.level, 1);
    assert.equal(level.xp, 0);
    assert.deepEqual(level.reached, []);
  });
});

describe('points for study time', () => {
  it('give a point for every minute', () => {
    assert.equal(levelOf([session(evening(9), 45)]).bySource.study, 45);
  });

  it('count in full up to 6 h a day, at half up to 10 h, and no more', () => {
    const day = [session(evening(9, 0) - 8 * HOUR, 240), session(evening(9) - 4 * HOUR, 240)];
    // 8 h: 6 h in full, 2 h at half
    assert.equal(levelOf(day).bySource.study, 360 + 60);
    // 12 h: the last 2 h count for nothing
    const longer = [...day, session(evening(9), 240)];
    assert.equal(levelOf(longer).bySource.study, 360 + 120);
    // the next day starts afresh
    assert.equal(levelOf([...longer, session(evening(10), 60)]).bySource.study, 480 + 60);
  });

  it('give a stopwatch forgotten for 20 hours no more than 8 hours of study', () => {
    const level = levelOf([session(localTime(2026, 12, 9, 23, 30), 20 * 60)]);
    assert.equal(level.bySource.study, 480);
    assert.equal(level.bySource.focus, 30); // one session, one bonus
  });
});

describe('the streak bonus', () => {
  it('adds 5% for every further day in a row, up to 50%', () => {
    assert.deepEqual([0, 1, 2, 3, 11, 12, 40].map(streakBonus), [0, 0, 0.05, 0.1, 0.5, 0.5, 0.5]);
    const days = [9, 10, 11].map((day) => session(evening(day), 60));
    assert.equal(levelOf(days).bySource.streak, 0 + 3 + 6);
  });

  it('stops at +50% however long the fire burns', () => {
    const days = Array.from({ length: 15 }, (_, i) => session(evening(1 + i), 20));
    // days 2…11 add 1…10 points, days 12…15 add the most, 10 each
    assert.equal(levelOf(days).bySource.streak, 55 + 4 * 10);
  });

  it('starts again after a day without enough study for the fire', () => {
    const days = [session(evening(9), 60), session(evening(10), 4), session(evening(11), 60)];
    assert.equal(levelOf(days).bySource.streak, 0);
  });
});

describe('the focus bonus', () => {
  it('grows with the length of a session', () => {
    assert.deepEqual(
      [24, 25, 49, 50, 89, 90, 300].map((minutes) => focusBonus(minutes * MINUTE)),
      [0, 10, 10, 20, 20, 30, 30],
    );
  });

  it('counts for at most 6 sessions a day', () => {
    const sessions = Array.from({ length: 8 }, (_, i) => session(evening(9) - i * HOUR, 25));
    assert.equal(levelOf(sessions).bySource.focus, 60);
  });

  it('is not earned by a hundred one-minute sessions, and neither are notes', () => {
    const sessions = Array.from({ length: 100 }, (_, i) =>
      session(evening(9) - i * 2 * MINUTE, 1, `Temat ${i}`),
    );
    const level = levelOf(sessions);
    assert.equal(level.bySource.study, 100);
    assert.equal(level.bySource.focus, 0);
    assert.equal(level.bySource.notes, 0);
  });
});

describe('points for notes', () => {
  it('come for describing a session of at least 10 minutes', () => {
    assert.equal(levelOf([session(evening(9), 10, 'Fizyka: ruch')]).bySource.notes, 5);
    assert.equal(levelOf([session(evening(9), 9, 'Fizyka: ruch')]).bySource.notes, 0);
    assert.equal(levelOf([session(evening(9), 30)]).bySource.notes, 0);
  });

  it('count for at most 8 sessions a day', () => {
    const sessions = Array.from({ length: 10 }, (_, i) =>
      session(evening(9) - i * 20 * MINUTE, 15, 'Chemia'),
    );
    assert.equal(levelOf(sessions).bySource.notes, 40);
  });
});

describe('points for plans', () => {
  const written = localTime(2026, 12, 8, 9);

  it('come for every task ticked off on a day that has come', () => {
    const planner = { items: [plan(9, true, written), plan(9, false, written)] };
    assert.equal(levelOf([], { planner }).bySource.plans, 5);
  });

  it('do not count for days still ahead', () => {
    const planner = { items: [plan(25, true, written)] };
    assert.equal(levelOf([], { planner }, 20).bySource.plans, 0);
    assert.equal(levelOf([], { planner }, 25).bySource.plans, 5);
  });

  it('do not count for what was written down after its day', () => {
    const planner = { items: [plan(9, true, localTime(2026, 12, 10, 8))] };
    assert.equal(levelOf([], { planner }).bySource.plans, 0);
    const sameDay = { items: [plan(9, true, localTime(2026, 12, 9, 23, 50))] };
    assert.equal(levelOf([], { planner: sameDay }).bySource.plans, 5);
  });

  it('count for at most 5 plans a day', () => {
    const planner = { items: Array.from({ length: 9 }, () => plan(9, true, written)) };
    assert.equal(levelOf([], { planner }).bySource.plans, 25);
  });
});

describe('points for achievements and the dungeons', () => {
  it('give 50 for every achievement', () => {
    // a short Wednesday evening session: only the first spark
    assert.equal(levelOf([session(evening(9), 10)]).bySource.achievements, 50);
  });

  it('give 5 for every room explored and 20 more for each new floor', () => {
    let dungeon: DungeonState = EMPTY_DUNGEON;
    for (;;) {
      const [room] = frontierOf(dungeonProgress(dungeon), 1);
      if (!room) break;
      dungeon = explore(dungeon, 1, room.index, evening(9))!.state;
    }
    // floor 1: three rooms for keys, the last one the stairs to floor 2
    assert.equal(dungeonProgress(dungeon).deepest, 2);
    assert.equal(levelOf([], { dungeon }).bySource.dungeon, 3 * 5 + 20);
  });
});

describe('the level', () => {
  it('adds up every source and knows when each level was reached', () => {
    // Wednesday: 10 min and the first spark (60); Thursday: 20 min, the streak and the first key
    const history = [session(evening(9), 10), session(evening(10), 20)];
    const level = levelOf(history);
    assert.equal(level.xp, 10 + 50 + 20 + 1 + 50);
    assert.equal(level.level, 2);
    assert.deepEqual(level.reached, [{ level: 2, at: evening(10) }]);
  });

  it('tells what was earned today and how the rest of today counts', () => {
    const at = (hour: number) => localTime(2026, 12, 20, hour);
    const yesterday = session(evening(19), 30);
    const level = levelOf([yesterday, session(at(9), 60)]);
    assert.equal(level.today.xp, level.xp - levelOf([yesterday]).xp);
    assert.equal(level.today.studiedMs, HOUR);
    assert.equal(level.today.rate, 'full');
    assert.equal(levelOf([session(at(20), 7 * 60)]).today.rate, 'half');
    assert.equal(levelOf([session(at(22), 10 * 60)]).today.rate, 'none');
  });
});
