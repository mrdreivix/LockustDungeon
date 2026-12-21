import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyBackpack, hasRoomFor, putIn, throwOut, usedSlots } from './backpack';
import { ITEMS, rarityRank, searchStash, STASHES, totalValue, type Item } from './items';
import { seeded } from './random';
import {
  bestScore,
  HOLES,
  roomGold,
  roomLuck,
  roomStashes,
  slimeStars,
  slimeWave,
} from './slimeRoom';

describe('loot', () => {
  it('gives as many things as the stash holds, and no chests from small stashes', () => {
    const random = seeded(5);
    for (let i = 0; i < 200; i++) {
      const barrel = searchStash(random, 'barrel', 1);
      assert.ok(
        barrel.length >= STASHES.barrel.count[0] && barrel.length <= STASHES.barrel.count[1],
      );
      assert.ok(barrel.every((item) => ITEMS[item.id].kind !== 'chest'));
      assert.equal(searchStash(random, 'cabinet', 1).length, 2);
    }
  });

  it('gets rarer with luck', () => {
    const rares = (luck: number) => {
      const random = seeded(11);
      let count = 0;
      for (let i = 0; i < 2000; i++) {
        if (rarityRank(ITEMS[searchStash(random, 'sack', luck)[0]!.id].rarity) > 0) count += 1;
      }
      return count;
    };
    assert.ok(rares(2) > rares(1) * 1.4);
  });

  it('hides something in every mystery and chest', () => {
    const random = seeded(9);
    for (let i = 0; i < 200; i++) {
      for (const item of searchStash(random, 'chest', 2)) {
        const kind = ITEMS[item.id].kind;
        if (kind === 'mystery') assert.equal(item.contains?.length, 1);
        if (kind === 'chest') assert.ok((item.contains?.length ?? 0) >= 3);
      }
    }
  });

  it('is the same for the same seed', () => {
    const ids = (seed: number) => searchStash(seeded(seed), 'chest', 1).map((item) => item.id);
    assert.deepEqual(ids(42), ids(42));
  });
});

describe('the backpack', () => {
  const item = (uid: string, id: Item['id']): Item => ({ uid, id });

  it('takes things while they fit (big ones take two places), each only once', () => {
    let backpack = emptyBackpack(3);
    backpack = putIn(backpack, item('a', 'helmet'));
    backpack = putIn(backpack, item('b', 'coins'));
    backpack = putIn(backpack, item('b', 'coins'));
    assert.equal(usedSlots(backpack), 3);
    assert.equal(backpack.items.length, 2);
    assert.equal(hasRoomFor(backpack, item('c', 'cheese')), false);
    assert.equal(putIn(backpack, item('c', 'cheese')).items.length, 2);
    backpack = throwOut(backpack, 'a');
    assert.equal(hasRoomFor(backpack, item('c', 'cheese')), true);
    assert.equal(totalValue(backpack.items), ITEMS.coins.value);
  });
});

describe('the slime room', () => {
  it('never puts two slimes in one hole at once, and is quicker with a rarer key', () => {
    const wave = slimeWave(4, 'common');
    for (const slime of wave) {
      assert.ok(slime.hole >= 0 && slime.hole < HOLES);
      const clash = wave.find(
        (other) =>
          other !== slime &&
          other.hole === slime.hole &&
          other.from < slime.until &&
          slime.from < other.until,
      );
      assert.equal(clash, undefined);
    }
    assert.ok(slimeWave(4, 'legendary').length > wave.length);
    const stay = (key: 'common' | 'legendary') => {
      const first = slimeWave(4, key)[0]!;
      return first.until - first.from;
    };
    assert.ok(stay('legendary') < stay('common'));
  });

  it('counts the best score without bombs, and gives stars for a share of it', () => {
    const wave = slimeWave(8, 'rare');
    const best = bestScore(wave);
    assert.ok(best >= wave.filter((slime) => slime.kind !== 'bomb').length);
    assert.equal(slimeStars(best, best), 3);
    assert.equal(slimeStars(Math.ceil(best * 0.5), best), 2);
    assert.equal(slimeStars(1, best), 1);
    assert.equal(slimeStars(-4, best), 0);
  });

  it('rewards stars with gold, luck and the chest', () => {
    assert.deepEqual([0, 1, 2, 3].map(roomGold), [0, 6, 12, 20]);
    assert.ok(roomLuck('common', 3) > roomLuck('common', 0));
    assert.ok(roomLuck('epic', 0) > roomLuck('common', 0));
    for (let seed = 0; seed < 20; seed++) {
      const stashes = roomStashes(seed);
      assert.deepEqual(stashes.slice(0, 3), [
        { stash: 'barrel', needsStars: 0 },
        { stash: 'cabinet', needsStars: 0 },
        { stash: 'chest', needsStars: 2 },
      ]);
    }
  });
});
