import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { localTime } from '../testing/fakes';
import type { StudyEntry } from './history';
import { currentStreak, fireLevelFor, recentDays } from './streak';
import { MINUTE } from './time';

const TODAY = '2026-12-05';

/** A study entry that ended on the given local day. */
function studied(day: number, minutes: number, month = 12): StudyEntry {
  const endedAt = localTime(2026, month, day, 18, 0);
  return {
    id: `${month}-${day}-${minutes}`,
    description: '',
    startedAt: endedAt - minutes * MINUTE,
    endedAt,
    durationMs: minutes * MINUTE,
  };
}

describe('currentStreak', () => {
  it('is zero without any study', () => {
    assert.equal(currentStreak([], TODAY), 0);
  });

  it('counts today once there are 5 minutes of study', () => {
    assert.equal(currentStreak([studied(5, 4)], TODAY), 0);
    assert.equal(currentStreak([studied(5, 5)], TODAY), 1);
  });

  it('adds up several short sessions of one day', () => {
    assert.equal(currentStreak([studied(5, 3), studied(5, 3)], TODAY), 1);
  });

  it('keeps yesterday’s streak alive while today is still going', () => {
    const history = [studied(4, 25), studied(3, 25)];
    assert.equal(currentStreak(history, TODAY), 2);
    assert.equal(currentStreak([studied(5, 10), ...history], TODAY), 3);
  });

  it('breaks after a day without study', () => {
    assert.equal(currentStreak([studied(5, 10), studied(3, 10)], TODAY), 1);
    assert.equal(currentStreak([studied(3, 10)], TODAY), 0);
  });

  it('continues across a month boundary', () => {
    const history = [studied(1, 10), studied(30, 10, 11), studied(29, 10, 11)];
    assert.equal(currentStreak(history, '2026-12-01'), 3);
  });
});

describe('recentDays', () => {
  it('lists the last days, oldest first, ending with today', () => {
    const days = recentDays([studied(5, 12), studied(3, 2)], TODAY, 7);
    assert.equal(days.length, 7);
    assert.equal(days[0]?.day, '2026-11-29');
    assert.equal(days[6]?.day, TODAY);
    assert.equal(days[6]?.counts, true);
    assert.equal(days[4]?.studiedMs, 2 * MINUTE);
    assert.equal(days[4]?.counts, false);
  });
});

describe('fireLevelFor', () => {
  it('grows the fire with the streak', () => {
    assert.equal(fireLevelFor(0), 'embers');
    assert.equal(fireLevelFor(1), 'small');
    assert.equal(fireLevelFor(3), 'steady');
    assert.equal(fireLevelFor(7), 'roaring');
    assert.equal(fireLevelFor(40), 'roaring');
  });
});
