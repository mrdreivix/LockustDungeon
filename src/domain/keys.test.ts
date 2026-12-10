import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addKeys, keyCounts, NO_RARE_KEYS, totalKeys } from './keys';
import { deposit, EMPTY_WALLET, spendKeys } from './wallet';

describe('keys', () => {
  it('counts every kind on the key ring, the dungeon keys being the common ones', () => {
    const wallet = { skillPoints: 4, keys: 7, rareKeys: { rare: 3, epic: 1, legendary: 0 } };
    assert.deepEqual(keyCounts(wallet), { common: 7, rare: 3, epic: 1, legendary: 0 });
    assert.equal(totalKeys(keyCounts(wallet)), 11);
    assert.deepEqual(keyCounts(EMPTY_WALLET), { common: 0, rare: 0, epic: 0, legendary: 0 });
  });

  it('adds keys of one kind and never takes any away', () => {
    const rare = addKeys(EMPTY_WALLET, 'rare', 2);
    assert.deepEqual(rare.rareKeys, { ...NO_RARE_KEYS, rare: 2 });
    assert.equal(rare.keys, 0);
    assert.equal(addKeys(rare, 'common', 3).keys, 3);
    assert.deepEqual(addKeys(rare, 'legendary', -5), rare);
    assert.equal(addKeys(rare, 'epic', 1.8).rareKeys.epic, 1);
  });

  it('keeps the rarer keys through study rewards and spent dungeon keys', () => {
    const wallet = addKeys(addKeys(EMPTY_WALLET, 'epic', 2), 'common', 1);
    const rewarded = deposit(wallet, { skillPoints: 6, keys: 1 });
    assert.deepEqual(rewarded, { skillPoints: 6, keys: 2, rareKeys: { ...NO_RARE_KEYS, epic: 2 } });
    assert.deepEqual(spendKeys(rewarded, 1).rareKeys, rewarded.rareKeys);
  });
});
