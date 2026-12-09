import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addMonths,
  daysInMonth,
  monthOf,
  monthsBetween,
  monthWeeks,
  sameDayMonthsLater,
  weekColumn,
} from './month';
import { isDayKey } from './time';

describe('calendar months', () => {
  it('move across years both ways', () => {
    assert.deepEqual(addMonths({ year: 2026, month: 12 }, 1), { year: 2027, month: 1 });
    assert.deepEqual(addMonths({ year: 2026, month: 1 }, -1), { year: 2025, month: 12 });
    assert.deepEqual(addMonths({ year: 2026, month: 5 }, -29), { year: 2023, month: 12 });
    assert.deepEqual(addMonths({ year: 2026, month: 5 }, 0), { year: 2026, month: 5 });
  });

  it('count the months between two pages', () => {
    assert.equal(monthsBetween({ year: 2026, month: 12 }, { year: 2027, month: 2 }), 2);
    assert.equal(monthsBetween({ year: 2027, month: 2 }, { year: 2026, month: 12 }), -2);
  });

  it('know how long they are, leap years too', () => {
    assert.equal(daysInMonth({ year: 2026, month: 2 }), 28);
    assert.equal(daysInMonth({ year: 2028, month: 2 }), 29);
    assert.equal(daysInMonth({ year: 2026, month: 4 }), 30);
    assert.equal(daysInMonth({ year: 2026, month: 12 }), 31);
    assert.deepEqual(monthOf('2026-12-07'), { year: 2026, month: 12 });
  });
});

describe('a calendar page', () => {
  it('starts its weeks on Monday', () => {
    assert.equal(weekColumn('2026-12-07'), 0); // Monday
    assert.equal(weekColumn('2026-12-13'), 6); // Sunday
  });

  it('lays December 2026 out from Tuesday the 1st', () => {
    const weeks = monthWeeks({ year: 2026, month: 12 });
    assert.equal(weeks.length, 5);
    assert.deepEqual(weeks[0], [
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    assert.deepEqual(weeks[4], [
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      null,
      null,
      null,
    ]);
  });

  it('takes six rows when the month needs them, and four for a neat February', () => {
    assert.equal(monthWeeks({ year: 2026, month: 3 }).length, 6); // 1 March 2026 is a Sunday
    assert.equal(monthWeeks({ year: 2027, month: 2 }).length, 4); // 1 February 2027 is a Monday
  });

  it('holds every day of the month once, in order', () => {
    for (let month = 1; month <= 12; month++) {
      const days = monthWeeks({ year: 2027, month })
        .flat()
        .filter((day) => day !== null);
      assert.equal(days.length, daysInMonth({ year: 2027, month }));
      assert.ok(days.every(isDayKey));
      assert.deepEqual([...days].sort(), days);
    }
  });
});

describe('turning the page', () => {
  it('keeps the same day of the month, or the last one of a shorter month', () => {
    assert.equal(sameDayMonthsLater('2026-12-07', 1), '2027-01-07');
    assert.equal(sameDayMonthsLater('2027-01-31', 1), '2027-02-28');
    assert.equal(sameDayMonthsLater('2026-03-31', -1), '2026-02-28');
  });
});
