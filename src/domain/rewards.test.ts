import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cycleProgress, hasRewards, KEY_EVERY, NO_REWARDS, rewardsBetween } from './rewards';
import { MINUTE, SECOND } from './time';

describe('rewardsBetween', () => {
  it('gives a skill point for every full 5 minutes', () => {
    assert.deepEqual(rewardsBetween(0, 5 * MINUTE - SECOND), { skillPoints: 0, keys: 0 });
    assert.deepEqual(rewardsBetween(0, 5 * MINUTE), { skillPoints: 1, keys: 0 });
    assert.deepEqual(rewardsBetween(0, 27 * MINUTE), { skillPoints: 5, keys: 0 });
  });

  it('gives a key for every full 30 minutes', () => {
    assert.deepEqual(rewardsBetween(0, 30 * MINUTE), { skillPoints: 6, keys: 1 });
    assert.deepEqual(rewardsBetween(0, 65 * MINUTE), { skillPoints: 13, keys: 2 });
  });

  it('carries leftover minutes over to the next session', () => {
    assert.deepEqual(rewardsBetween(3 * MINUTE, 5 * MINUTE), { skillPoints: 1, keys: 0 });
    assert.deepEqual(rewardsBetween(29 * MINUTE, 31 * MINUTE), { skillPoints: 1, keys: 1 });
    assert.deepEqual(rewardsBetween(6 * MINUTE, 9 * MINUTE), NO_REWARDS);
  });

  it('never gives negative rewards', () => {
    assert.deepEqual(rewardsBetween(40 * MINUTE, 10 * MINUTE), NO_REWARDS);
  });

  it('knows when something was earned', () => {
    assert.equal(hasRewards(NO_REWARDS), false);
    assert.equal(hasRewards({ skillPoints: 0, keys: 1 }), true);
  });
});

describe('cycleProgress', () => {
  it('measures progress inside the current cycle', () => {
    const progress = cycleProgress(17 * MINUTE, KEY_EVERY);
    assert.equal(progress.fraction, 17 / 30);
    assert.equal(progress.remainingMs, 13 * MINUTE);
  });

  it('starts a fresh cycle after a milestone', () => {
    assert.deepEqual(cycleProgress(30 * MINUTE, KEY_EVERY), {
      fraction: 0,
      remainingMs: KEY_EVERY,
    });
    assert.deepEqual(cycleProgress(62 * MINUTE, KEY_EVERY), {
      fraction: 2 / 30,
      remainingMs: 28 * MINUTE,
    });
  });
});
