import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AchievementId } from './achievements';
import {
  armoryOf,
  armoryState,
  canEquip,
  canStore,
  CHEST_MAX_SPACES,
  chestSpaceOpensAt,
  chestSpaces,
  equipGear,
  equipmentStats,
  GEAR,
  GEAR_SLOTS,
  gearPlace,
  getGear,
  rackGear,
  STARTER_ARMORY,
  storeGear,
  takeOutGear,
  unequipSlot,
  type ArmoryState,
} from './armory';
import { unlocksOf } from './itemSource';
import { HOUR, MINUTE } from './time';

const none = unlocksOf(new Set<AchievementId>(), new Set<number>());
const early = unlocksOf(
  new Set<AchievementId>(['firstSpark', 'firstKey', 'hour1', 'hours5']),
  new Set<number>(),
);
const ids = (items: readonly { readonly id: string }[]) => items.map(({ id }) => id);

describe('the armory', () => {
  it('starts with a wooden sword in hand and a leather vest on', () => {
    const armory = armoryOf(STARTER_ARMORY, none, 4 * HOUR);
    assert.deepEqual(ids(Object.values(armory.equipped)), ['woodenSword', 'leatherVest']);
    assert.deepEqual(ids(armory.owned), ['woodenSword', 'leatherVest']);
    assert.deepEqual(rackGear(armory), []);
  });

  it('gets gear with achievements; dungeon finds wait to be found', () => {
    const armory = armoryOf(STARTER_ARMORY, early, 6 * HOUR);
    assert.deepEqual(ids(armory.owned), [
      'woodenSword',
      'dagger',
      'steelSword',
      'leatherVest',
      'woodenShield',
    ]);
    assert.equal(gearPlace(armory, 'steelSword'), 'rack');
    assert.equal(gearPlace(armory, 'knightSword'), 'missing');
    assert.equal(canEquip(armory, 'knightSword'), false);
    const found = armoryOf(STARTER_ARMORY, unlocksOf(new Set(), new Set([5])), 6 * HOUR);
    assert.equal(gearPlace(found, 'knightSword'), 'rack'); // it lies on floor 5
  });

  it('carries one piece per slot; the one put down goes back on the rack', () => {
    let state = equipGear(STARTER_ARMORY, getGear('steelSword'));
    state = equipGear(state, getGear('woodenShield'));
    assert.deepEqual(state.equipped, {
      weapon: 'steelSword',
      armor: 'leatherVest',
      shield: 'woodenShield',
    });
    const armory = armoryOf(state, early, 6 * HOUR);
    assert.equal(gearPlace(armory, 'woodenSword'), 'rack');
    assert.deepEqual(unequipSlot(state, 'armor').equipped, {
      weapon: 'steelSword',
      shield: 'woodenShield',
    });
  });

  it('adds up what Pufek carries', () => {
    const state: ArmoryState = {
      equipped: { weapon: 'steelSword', armor: 'leatherVest', shield: 'woodenShield' },
      stored: [],
    };
    assert.deepEqual(equipmentStats(armoryOf(state, early, 6 * HOUR)), {
      attack: 3,
      defense: 2,
      magic: 0,
    });
  });

  it('shows only gear the player has, carried in its own slot', () => {
    const state: ArmoryState = {
      equipped: { weapon: 'plateArmor', armor: 'chainmail', shield: 'woodenShield' },
      stored: [],
    };
    // plate armour is no weapon, and the chainmail needs ten sessions
    assert.deepEqual(ids(Object.values(armoryOf(state, early, HOUR).equipped)), ['woodenShield']);
  });
});

describe('the chest', () => {
  it('stays shut for the first 5 hours of study', () => {
    assert.equal(chestSpaces(0), 0);
    assert.equal(chestSpaces(5 * HOUR - MINUTE), 0);
    assert.equal(chestSpaces(5 * HOUR), 3);
    assert.equal(canStore(armoryOf(STARTER_ARMORY, early, 4 * HOUR), 'dagger'), false);
  });

  it('gets one more space for every 2 hours of study, up to 20', () => {
    assert.equal(CHEST_MAX_SPACES, 20);
    assert.equal(chestSpaces(7 * HOUR - MINUTE), 3);
    assert.equal(chestSpaces(7 * HOUR), 4);
    assert.equal(chestSpaces(23 * HOUR), 12);
    assert.equal(chestSpaces(39 * HOUR - MINUTE), 19);
    assert.equal(chestSpaces(39 * HOUR), CHEST_MAX_SPACES);
    assert.equal(chestSpaces(500 * HOUR), CHEST_MAX_SPACES);
    assert.equal(chestSpaceOpensAt(0), 5 * HOUR);
    assert.equal(chestSpaceOpensAt(2), 5 * HOUR);
    assert.equal(chestSpaceOpensAt(3), 7 * HOUR);
    assert.equal(chestSpaceOpensAt(CHEST_MAX_SPACES - 1), 39 * HOUR);
    for (let index = 0; index < CHEST_MAX_SPACES; index++) {
      assert.equal(chestSpaces(chestSpaceOpensAt(index)), Math.max(3, index + 1));
    }
  });

  it('takes gear off the rack, and gear Pufek carries out of his paws', () => {
    let state = storeGear(STARTER_ARMORY, getGear('dagger'));
    state = storeGear(state, getGear('woodenSword'));
    assert.deepEqual(state, {
      equipped: { armor: 'leatherVest' },
      stored: ['dagger', 'woodenSword'],
    });
    const armory = armoryOf(state, early, 5 * HOUR);
    assert.equal(gearPlace(armory, 'dagger'), 'chest');
    assert.deepEqual(ids(rackGear(armory)), ['steelSword', 'woodenShield']);
  });

  it('fits only as much as it has room for', () => {
    let state = STARTER_ARMORY;
    for (const id of ['dagger', 'steelSword', 'woodenShield'] as const) {
      state = storeGear(state, getGear(id));
    }
    const armory = armoryOf(state, early, 5 * HOUR);
    assert.equal(armory.stored.length, 3);
    assert.equal(canStore(armory, 'woodenSword'), false);
    assert.equal(canStore(armoryOf(state, early, 7 * HOUR), 'woodenSword'), true);
  });

  it('gives gear back to the rack, or straight into Pufek’s paws', () => {
    const state: ArmoryState = { equipped: {}, stored: ['dagger', 'steelSword'] };
    assert.deepEqual(takeOutGear(state, 'dagger').stored, ['steelSword']);
    const equipped = equipGear(state, getGear('steelSword'));
    assert.deepEqual(equipped, { equipped: { weapon: 'steelSword' }, stored: ['dagger'] });
  });

  it('ignores gear it should not hold', () => {
    const state: ArmoryState = {
      equipped: { weapon: 'dagger' },
      // carried, twice, not the player's
      stored: ['dagger', 'steelSword', 'steelSword', 'plateArmor'],
    };
    const armory = armoryOf(state, early, 5 * HOUR);
    assert.deepEqual(ids(armory.stored), ['steelSword']);
    assert.deepEqual(armoryState(armory), {
      equipped: { weapon: 'dagger' },
      stored: ['steelSword'],
    });
  });

  it('keeps more than fits on the rack (the chest only ever grows)', () => {
    const state: ArmoryState = { equipped: {}, stored: ['dagger', 'steelSword'] };
    assert.deepEqual(ids(armoryOf(state, early, 4 * HOUR).stored), []);
  });
});

describe('the gear catalogue', () => {
  it('lists every piece once, with something for every slot', () => {
    assert.equal(new Set(ids(GEAR)).size, GEAR.length);
    for (const slot of GEAR_SLOTS) {
      assert.ok(GEAR.some((item) => item.slot === slot && item.source.kind !== 'dungeon'));
    }
  });

  it('has room in the chest for everything Pufek does not carry', () => {
    assert.ok(CHEST_MAX_SPACES >= GEAR.length - GEAR_SLOTS.length);
  });
});
