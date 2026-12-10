import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { elbowFor } from './ik';
import type { Point } from './paint';

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('elbowFor', () => {
  it('keeps both parts of the limb their length', () => {
    const shoulder: Point = [0, 0];
    const wrist: Point = [30, 20];
    const elbow = elbowFor(shoulder, wrist, 25, 20, [0, 1]);
    assert.ok(Math.abs(dist(shoulder, elbow) - 25) < 1e-6);
    assert.ok(Math.abs(dist(elbow, wrist) - 20) < 1e-6);
  });

  it('bends the elbow towards the pole', () => {
    const down = elbowFor([0, 0], [30, 0], 20, 20, [0, 1]);
    const up = elbowFor([0, 0], [30, 0], 20, 20, [0, -1]);
    assert.ok(down[1] > 0);
    assert.ok(up[1] < 0);
    assert.ok(Math.abs(down[0] - 15) < 1e-6);
  });

  it('folds a limb whose wrist is back at the shoulder, elbow along the pole', () => {
    const elbow = elbowFor([10, 10], [10, 10], 20, 20, [-0.6, 0.8]);
    assert.ok(Math.abs(dist([10, 10], elbow) - 20) < 1e-3);
    assert.ok(elbow[0] < 10 && elbow[1] > 10);
  });

  it('points a limb that cannot reach straight at the wrist', () => {
    const elbow = elbowFor([0, 0], [100, 0], 20, 20, [0, 1]);
    assert.ok(Math.abs(elbow[0] - 20) < 1e-3);
    assert.ok(Math.abs(elbow[1]) < 1e-3);
  });
});
