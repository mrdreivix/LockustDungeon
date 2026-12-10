import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  eyesShutAt,
  FROWN_FROM,
  FROWN_TO,
  smileAt,
  STIR_SECONDS,
  STIR_SWING,
  stirPose,
} from './kitchenStir';

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

describe('stirPose', () => {
  it('starts each turn as the first painting: spoon far left, nothing moved', () => {
    for (const t of [0, STIR_SECONDS, 5 * STIR_SECONDS]) {
      const pose = stirPose(t);
      assert.ok(close(pose.angle, 0));
      assert.ok(close(pose.shift[0], 0) && close(pose.shift[1], 0, 1e-6));
      assert.ok(close(pose.squash, 1, 1e-6));
    }
  });

  it('is half a turn later as the second painting: spoon far right', () => {
    const pose = stirPose(STIR_SECONDS / 2);
    assert.ok(close(pose.angle, STIR_SWING));
    assert.ok(pose.shift[0] > 0);
  });

  it('goes round smoothly: no jump anywhere in the turn, nor where turns meet', () => {
    const step = STIR_SECONDS / 400;
    for (let t = -STIR_SECONDS; t < 2 * STIR_SECONDS; t += step) {
      const a = stirPose(t);
      const b = stirPose(t + step);
      assert.ok(Math.abs(a.angle - b.angle) < 0.02);
      assert.ok(Math.abs(a.shift[0] - b.shift[0]) < 0.2);
      assert.ok(Math.abs(a.shift[1] - b.shift[1]) < 0.2);
    }
  });

  it('sweeps right on the way out and left on the way back', () => {
    assert.ok(stirPose(STIR_SECONDS / 4).sweep > 0.99);
    assert.ok(stirPose((3 * STIR_SECONDS) / 4).sweep < -0.99);
  });
});

describe('smileAt', () => {
  it('stays between the two faces', () => {
    for (let t = 0; t < 40; t += 0.05) {
      const s = smileAt(t);
      assert.ok(s >= 0 && s <= 1);
    }
  });

  it('frowns through one turn in three, with the spoon far left as in the first painting', () => {
    let frowning = 0;
    const n = 3000;
    const round = 3 * STIR_SECONDS;
    for (let i = 0; i < n; i++) if (smileAt((i / n) * round) < 0.5) frowning++;
    assert.ok(frowning / n > 0.2 && frowning / n < 0.33);
    assert.equal(smileAt(STIR_SECONDS), 0);
  });

  it('smiles at the start and in the still picture shown with reduced motion', () => {
    assert.equal(smileAt(0), 1);
    assert.equal(smileAt(0.6), 1);
  });
});

describe('eyesShutAt', () => {
  it('shuts his eyes all the while one face turns into the other', () => {
    for (const at of [FROWN_FROM, FROWN_TO]) {
      for (let dt = -0.07; dt <= 0.07; dt += 0.01) {
        const s = smileAt(at + dt);
        if (s > 0.001 && s < 0.999) assert.equal(eyesShutAt(at + dt), 1);
      }
    }
  });

  it('keeps them open most of the time, and open in the still picture', () => {
    let open = 0;
    const n = 4000;
    for (let i = 0; i < n; i++) if (eyesShutAt((i / n) * 3 * STIR_SECONDS) === 0) open++;
    assert.ok(open / n > 0.85);
    assert.equal(eyesShutAt(0.6), 0);
  });
});
