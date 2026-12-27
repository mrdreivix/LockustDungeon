import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isSeen, lightAt, pool, ROOM_GLOW, roomGlow, SEEN, type Lamp } from './darkRoom';

// a room 3:4 (taller than wide), with a lamp high on the left and one low on the right
const ASPECT = 4 / 3;
const about = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≈ ${expected}`);

const LAMPS: readonly Lamp[] = [
  { x: 0.25, y: 0.25, reach: 0.4 },
  { x: 0.75, y: 0.75, reach: 0.3 },
];

describe('a dark room lit lamp by lamp', () => {
  it('is dark everywhere with no lamp lit', () => {
    for (const [x, y] of [
      [0.25, 0.25],
      [0.5, 0.5],
      [0.9, 0.1],
    ] as const) {
      assert.equal(lightAt(LAMPS, [false, false], x, y, ASPECT), 0);
    }
  });

  it('lights a pool round a lit lamp: full at the flame, fading to its reach', () => {
    const lit = [true, false];
    assert.equal(lightAt(LAMPS, lit, 0.25, 0.25, ASPECT), 1);
    const near = lightAt(LAMPS, lit, 0.3, 0.25, ASPECT);
    const further = lightAt(LAMPS, lit, 0.45, 0.25, ASPECT);
    assert.ok(near > further && further > lightAt(LAMPS, lit, 0.6, 0.25, ASPECT));
    // beyond its reach only the room's glow is left: one lamp of two
    about(lightAt(LAMPS, lit, 0.9, 0.9, ASPECT), ROOM_GLOW / 2);
  });

  it("measures the reach in the room's width, so a pool is round on the taller picture", () => {
    const lit = [true, false];
    // 0.3 of the width across and 0.3 of the width down (0.225 of the height) are the same
    about(
      lightAt(LAMPS, lit, 0.25 + 0.3, 0.25, ASPECT),
      lightAt(LAMPS, lit, 0.25, 0.25 + 0.3 / ASPECT, ASPECT),
    );
  });

  it('adds pools up without going past full light', () => {
    const between: readonly [number, number] = [0.5, 0.52];
    const one = lightAt(LAMPS, [true, false], ...between, ASPECT);
    const other = lightAt(LAMPS, [false, true], ...between, ASPECT);
    const both = lightAt(LAMPS, [true, true], ...between, ASPECT);
    assert.ok(both > one && both > other && both <= 1);
  });

  it('never darkens a place when another lamp is lit', () => {
    const lamps: readonly Lamp[] = [...LAMPS, { x: 0.5, y: 0.1, reach: 0.2 }];
    for (let x = 0; x <= 1; x += 0.1) {
      for (let y = 0; y <= 1; y += 0.1) {
        let before = lightAt(lamps, [false, false, false], x, y, ASPECT);
        const lit = [false, false, false];
        for (const i of [2, 0, 1]) {
          lit[i] = true;
          const after = lightAt(lamps, lit, x, y, ASPECT);
          assert.ok(after >= before - 1e-12, `${x}, ${y}`);
          before = after;
        }
      }
    }
  });

  it('is fully lit everywhere once every lamp burns', () => {
    assert.equal(roomGlow(2, 2), 1);
    assert.equal(lightAt(LAMPS, [true, true], 0.02, 0.98, ASPECT), 1);
  });

  it('lets a thing be seen where enough light falls on it', () => {
    // under the first lamp's pool, not under the second's
    assert.ok(isSeen(LAMPS, [true, false], 0.3, 0.3, ASPECT));
    assert.ok(!isSeen(LAMPS, [false, true], 0.3, 0.3, ASPECT));
    // far from both: only once the room is lit up enough
    assert.ok(!isSeen(LAMPS, [true, false], 0.05, 0.95, ASPECT));
    assert.ok(isSeen(LAMPS, [true, true], 0.05, 0.95, ASPECT));
    assert.ok(SEEN > ROOM_GLOW / 2);
  });

  it('fades a pool smoothly from its flame to its reach', () => {
    assert.equal(pool(0), 1);
    assert.equal(pool(1), 0);
    assert.equal(pool(2), 0);
    for (let t = 0; t < 1; t += 0.05) assert.ok(pool(t) > pool(t + 0.05));
  });
});
