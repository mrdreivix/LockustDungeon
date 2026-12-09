import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pauseSession, startSession } from '../../domain/session';
import type { ClockFace } from '../../domain/time';
import { salonSceneProps } from './salonView';

const nineFortyFive: ClockFace = { hours: 9, minutes: 45, seconds: 30 };
const DAY = 1;

describe('salonSceneProps', () => {
  it('shows Pufek resting, studying or on a break', () => {
    const running = startSession('s', '', 0);
    assert.equal(salonSceneProps(null, 'small', nineFortyFive, DAY).activity, 'resting');
    assert.equal(salonSceneProps(running, 'small', nineFortyFive, DAY).activity, 'studying');
    assert.equal(
      salonSceneProps(pauseSession(running, 10), 'small', nineFortyFive, DAY).activity,
      'onBreak',
    );
  });

  it('grows the fire with the streak and while studying', () => {
    const embers = salonSceneProps(null, 'embers', nineFortyFive, DAY).fire;
    const roaring = salonSceneProps(null, 'roaring', nineFortyFive, DAY).fire;
    const studying = salonSceneProps(startSession('s', '', 0), 'embers', nineFortyFive, DAY).fire;
    assert.ok(roaring > embers);
    assert.ok(studying > embers);
  });

  it('passes the time on to the wall clock', () => {
    assert.deepEqual(salonSceneProps(null, 'small', nineFortyFive, DAY).clock, nineFortyFive);
  });

  it('shows the sky of the moment in the window', () => {
    assert.equal(salonSceneProps(null, 'small', nineFortyFive, 0).daylight, 0);
    assert.equal(salonSceneProps(null, 'small', nineFortyFive, 0.4).daylight, 0.4);
  });

  it('pins a reminder on the calendar while something for today is open', () => {
    assert.equal(salonSceneProps(null, 'small', nineFortyFive, DAY).calendarReminder, false);
    assert.equal(salonSceneProps(null, 'small', nineFortyFive, DAY, 2).calendarReminder, true);
  });
});
