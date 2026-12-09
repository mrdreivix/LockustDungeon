import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { daylight, sunElevation } from './daylight';
import { MINUTE } from './time';

/** Polish noon in solar terms is about 10:42 UTC. */
const SUMMER_NOON = Date.UTC(2026, 5, 21, 10, 42);
const WINTER_NOON = Date.UTC(2026, 11, 21, 10, 40);

describe('sun elevation over Poland', () => {
  it('stands high at midsummer noon and low at midwinter noon', () => {
    assert.ok(Math.abs(sunElevation(SUMMER_NOON) - 61.3) < 1, `${sunElevation(SUMMER_NOON)}`);
    assert.ok(Math.abs(sunElevation(WINTER_NOON) - 14.5) < 1, `${sunElevation(WINTER_NOON)}`);
  });

  it('is below the horizon at midnight', () => {
    assert.ok(sunElevation(Date.UTC(2026, 5, 21, 22, 40)) < -5);
    assert.ok(sunElevation(Date.UTC(2026, 11, 21, 22, 40)) < -50);
  });
});

describe('daylight', () => {
  it('is full at noon and none at midnight', () => {
    assert.equal(daylight(SUMMER_NOON), 1);
    assert.equal(daylight(WINTER_NOON), 1);
    assert.equal(daylight(Date.UTC(2026, 11, 5, 22, 43)), 0);
  });

  it('follows the seasons: 17:00 is night in December but day in June', () => {
    assert.equal(daylight(Date.UTC(2026, 11, 5, 16, 0)), 0); // 17:00 in Warsaw
    assert.equal(daylight(Date.UTC(2026, 5, 21, 15, 0)), 1); // 17:00 in Warsaw (summer time)
  });

  it('fades gradually at dusk', () => {
    const start = Date.UTC(2026, 11, 5, 14, 0);
    const values = Array.from({ length: 13 }, (_, i) => daylight(start + i * 10 * MINUTE));
    assert.equal(values[0], 1);
    assert.equal(values.at(-1), 0);
    values.slice(1).forEach((value, i) => assert.ok(value <= (values[i] ?? 1)));
    assert.ok(values.some((value) => value > 0 && value < 1));
  });
});
