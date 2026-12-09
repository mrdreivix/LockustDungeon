import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addElapsed,
  elapsedMs,
  finishSession,
  isRunning,
  pauseSession,
  resumeSession,
  startSession,
} from './session';
import { MINUTE, SECOND } from './time';

const T0 = 1_800_000_000_000;
const HOUR_BACK = 60 * MINUTE;

describe('study session stopwatch', () => {
  it('counts time while running', () => {
    const session = startSession('s1', 'Biologia', T0);
    assert.equal(isRunning(session), true);
    assert.equal(elapsedMs(session, T0), 0);
    assert.equal(elapsedMs(session, T0 + 90 * SECOND), 90 * SECOND);
  });

  it('stops counting while paused and continues after resuming', () => {
    let session = startSession('s1', '', T0);
    session = pauseSession(session, T0 + 10 * MINUTE);
    assert.equal(isRunning(session), false);
    assert.equal(elapsedMs(session, T0 + 50 * MINUTE), 10 * MINUTE);

    session = resumeSession(session, T0 + 50 * MINUTE);
    assert.equal(elapsedMs(session, T0 + 55 * MINUTE), 15 * MINUTE);
  });

  it('ignores a second pause or resume', () => {
    const running = startSession('s1', '', T0);
    assert.equal(resumeSession(running, T0 + MINUTE), running);
    const paused = pauseSession(running, T0 + MINUTE);
    assert.equal(pauseSession(paused, T0 + 2 * MINUTE), paused);
  });

  it('never loses time when the device clock jumps backwards', () => {
    let session = startSession('s1', '', T0);
    session = pauseSession(session, T0 + 5 * MINUTE);
    session = resumeSession(session, T0 + 5 * MINUTE);
    assert.equal(elapsedMs(session, T0 - HOUR_BACK), 5 * MINUTE);
  });

  it('can be credited with extra time', () => {
    const session = addElapsed(startSession('s1', '', T0), 30 * MINUTE);
    assert.equal(elapsedMs(session, T0 + MINUTE), 31 * MINUTE);
    assert.equal(elapsedMs(addElapsed(session, -HOUR_BACK), T0), 0);
  });

  it('turns into a history entry when finished', () => {
    let session = startSession('s1', '  Matma:   całki  ', T0);
    session = pauseSession(session, T0 + 20 * MINUTE);
    session = resumeSession(session, T0 + 25 * MINUTE);
    const entry = finishSession(session, T0 + 30 * MINUTE);
    assert.deepEqual(entry, {
      id: 's1',
      description: 'Matma: całki',
      startedAt: T0,
      endedAt: T0 + 30 * MINUTE,
      durationMs: 25 * MINUTE,
    });
  });
});
