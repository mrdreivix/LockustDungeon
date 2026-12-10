import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { localTime } from '../testing/fakes';
import {
  addDays,
  clockFaceAt,
  dayKeyFrom,
  dayKeyOf,
  dayKeyParts,
  daysBetween,
  formatStopwatch,
  HOUR,
  isDayKey,
  MINUTE,
  SECOND,
  weekdayOf,
} from './time';

describe('formatStopwatch', () => {
  it('shows minutes and seconds below an hour', () => {
    assert.equal(formatStopwatch(0), '00:00');
    assert.equal(formatStopwatch(59 * SECOND + 999), '00:59');
    assert.equal(formatStopwatch(7 * MINUTE + 5 * SECOND), '07:05');
  });

  it('adds hours when needed', () => {
    assert.equal(formatStopwatch(HOUR + 7 * MINUTE + 5 * SECOND), '1:07:05');
    assert.equal(formatStopwatch(12 * HOUR), '12:00:00');
  });

  it('never shows negative time', () => {
    assert.equal(formatStopwatch(-5 * SECOND), '00:00');
  });
});

describe('calendar days', () => {
  it('uses the local calendar day', () => {
    assert.equal(dayKeyOf(localTime(2026, 12, 31, 23, 59)), '2026-12-31');
    assert.equal(dayKeyOf(localTime(2027, 1, 1, 0, 1)), '2027-01-01');
  });

  it('moves across month and year boundaries', () => {
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2026-03-01', -1), '2026-02-28');
    assert.equal(addDays('2028-03-01', -1), '2028-02-29');
    assert.equal(addDays('2026-12-05', 0), '2026-12-05');
  });

  it('knows the day of the week', () => {
    assert.equal(weekdayOf('2026-12-05'), 6); // Saturday
    assert.equal(weekdayOf('2026-12-07'), 1); // Monday
  });

  it('rejects malformed day keys', () => {
    assert.throws(() => addDays('5.12.2026', 1));
  });

  it('tells real days from anything else', () => {
    assert.ok(isDayKey('2026-12-07'));
    assert.ok(isDayKey('2028-02-29'));
    assert.ok(!isDayKey('2026-02-29'));
    assert.ok(!isDayKey('2026-04-31'));
    assert.ok(!isDayKey('2026-13-01'));
    assert.ok(!isDayKey('2026-1-07'));
    assert.ok(!isDayKey(20261207));
    assert.deepEqual(dayKeyParts('2026-12-07'), { year: 2026, month: 12, date: 7 });
    assert.equal(dayKeyFrom(2027, 1, 5), '2027-01-05');
  });
});

describe('clockFaceAt', () => {
  it('shows the local time of a moment', () => {
    const time = new Date(2026, 11, 6, 21, 7, 42).getTime();
    assert.deepEqual(clockFaceAt(time), { hours: 21, minutes: 7, seconds: 42 });
  });
});

describe('daysBetween', () => {
  it('counts whole days either way, across months and summer time', () => {
    assert.equal(daysBetween('2026-12-10', '2026-12-10'), 0);
    assert.equal(daysBetween('2026-12-10', '2026-12-11'), 1);
    assert.equal(daysBetween('2026-12-10', '2026-12-03'), -7);
    assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3);
    assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2);
    assert.equal(daysBetween('2026-10-24', '2026-10-26'), 2);
  });
});
