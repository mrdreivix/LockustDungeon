import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getRoom,
  newlyUnlockedRooms,
  ROOMS,
  roomStatus,
  unlockProgress,
  type RoomDefinition,
  type RoomId,
} from './house';
import { HOUR, MINUTE } from './time';

const after = (totalStudyMs: number) => ({ totalStudyMs });
const status = (id: RoomId, totalStudyMs: number) => roomStatus(getRoom(id), after(totalStudyMs));

describe('house rooms', () => {
  it('opens the salon from the start', () => {
    assert.equal(status('salon', 0), 'available');
  });

  it('opens the Chronicle with the first saved session', () => {
    assert.equal(status('chronicle', 0), 'locked');
    assert.equal(status('chronicle', MINUTE), 'available');
  });

  it('opens one more room for every hour of study', () => {
    assert.equal(status('kitchen', HOUR - MINUTE), 'locked');
    assert.equal(status('kitchen', HOUR), 'available');
    assert.equal(status('wardrobe', 2 * HOUR - MINUTE), 'locked');
    assert.equal(status('wardrobe', 2 * HOUR), 'available');
    assert.equal(status('cellar', 3 * HOUR - MINUTE), 'locked');
    assert.equal(status('cellar', 3 * HOUR), 'available');
    assert.equal(status('armory', 4 * HOUR - MINUTE), 'locked');
    assert.equal(status('armory', 4 * HOUR), 'available');
    assert.equal(status('shop', 5 * HOUR - MINUTE), 'locked');
    assert.equal(status('shop', 5 * HOUR), 'available');
  });

  it('keeps rooms without a screen as coming soon', () => {
    assert.equal(status('attic', 1000 * HOUR), 'comingSoon');
    assert.equal(status('greenhouse', 1000 * HOUR), 'comingSoon');
  });

  it('checks unlock rules only for implemented rooms', () => {
    const unfinished: RoomDefinition = {
      id: 'attic',
      implemented: false,
      unlock: { kind: 'totalStudy', minMs: HOUR },
    };
    assert.equal(roomStatus(unfinished, after(10 * HOUR)), 'comingSoon');
  });

  it('measures the way to the next room', () => {
    const rule = getRoom('kitchen').unlock;
    assert.ok(rule);
    assert.deepEqual(unlockProgress(rule, after(25 * MINUTE)), {
      fraction: 25 / 60,
      remainingMs: 35 * MINUTE,
    });
    assert.deepEqual(unlockProgress(rule, after(2 * HOUR)), { fraction: 1, remainingMs: 0 });
  });

  it('reports rooms that just opened', () => {
    assert.deepEqual(newlyUnlockedRooms(after(0), after(70 * MINUTE)), ['chronicle', 'kitchen']);
    assert.deepEqual(newlyUnlockedRooms(after(70 * MINUTE), after(80 * MINUTE)), []);
  });

  it('has every room exactly once', () => {
    const ids = ROOMS.map((room) => room.id);
    assert.equal(new Set(ids).size, ids.length);
  });
});
