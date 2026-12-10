import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HOUR, MINUTE, SECOND } from '../domain/time';
import {
  countLabel,
  formatCalendarDate,
  formatCalendarDay,
  formatCalendarHeading,
  formatClockTime,
  formatDate,
  formatDayHeading,
  formatDuration,
  formatNumber,
  monthName,
  NBSP,
  pluralPl,
  weekdayShort,
} from './format';

const POINTS = ['punkt', 'punkty', 'punktów'] as const;

describe('pluralPl', () => {
  it('follows Polish plural rules', () => {
    const cases: [number, string][] = [
      [0, 'punktów'],
      [1, 'punkt'],
      [2, 'punkty'],
      [4, 'punkty'],
      [5, 'punktów'],
      [12, 'punktów'],
      [14, 'punktów'],
      [22, 'punkty'],
      [25, 'punktów'],
      [112, 'punktów'],
      [124, 'punkty'],
    ];
    for (const [count, expected] of cases)
      assert.equal(pluralPl(count, POINTS), expected, `${count}`);
  });

  it('builds count labels', () => {
    assert.equal(countLabel(3, POINTS), `3${NBSP}punkty`);
  });
});

describe('formatNumber', () => {
  it('groups digits only from five of them, with a non-breaking space', () => {
    assert.equal(formatNumber(980), '980');
    assert.equal(formatNumber(1240), '1240');
    assert.equal(formatNumber(12345), '12\u00A0345');
  });
});

describe('formatDuration', () => {
  it('formats minutes and hours', () => {
    assert.equal(formatDuration(40 * SECOND), 'mniej niż minuta');
    assert.equal(formatDuration(25 * MINUTE + 59 * SECOND), `25${NBSP}min`);
    assert.equal(formatDuration(HOUR + 5 * MINUTE), `1${NBSP}h 5${NBSP}min`);
    assert.equal(formatDuration(2 * HOUR), `2${NBSP}h`);
  });
});

describe('weekdayShort', () => {
  it('names the day of the week', () => {
    assert.equal(weekdayShort('2026-12-05'), 'So');
    assert.equal(weekdayShort('2026-12-07'), 'Pn');
  });
});

describe('dates in the Chronicle', () => {
  it('writes a date and a time of day', () => {
    const moment = new Date(2026, 11, 6, 9, 5).getTime();
    assert.equal(formatDate(moment), `6${NBSP}grudnia 2026`);
    assert.equal(formatClockTime(moment), '9:05');
  });

  it('heads the days of the history', () => {
    const today = '2026-12-06';
    assert.equal(formatDayHeading('2026-12-06', today), 'Dziś');
    assert.equal(formatDayHeading('2026-12-05', today), 'Wczoraj');
    assert.equal(formatDayHeading('2026-12-02', today), `Środa, 2${NBSP}grudnia`);
    assert.equal(formatDayHeading('2025-12-31', today), `Środa, 31${NBSP}grudnia 2025`);
  });
});

describe('calendar dates', () => {
  it('names months and days the Polish way', () => {
    assert.equal(monthName(12), 'Grudzień');
    assert.equal(monthName(10), 'Październik');
    assert.equal(formatCalendarDay('2026-12-08', '2026-12-07'), `wtorek, 8${NBSP}grudnia`);
    assert.equal(formatCalendarHeading('2026-12-13', '2026-12-07'), `Niedziela, 13${NBSP}grudnia`);
    assert.equal(formatCalendarDay('2027-01-06', '2026-12-07'), `środa, 6${NBSP}stycznia 2027`);
    assert.equal(formatCalendarDate('2026-12-09', '2026-12-07'), `9${NBSP}grudnia`);
    assert.equal(formatCalendarDate('2027-01-06', '2026-12-07'), `6${NBSP}stycznia 2027`);
  });
});
