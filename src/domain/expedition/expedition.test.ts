import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyBackpack, hasRoomFor, putIn, throwOut, usedSlots } from './backpack';
import { ITEMS, rarityRank, searchStash, STASHES, totalValue, type Item } from './items';
import { seeded } from './random';
import {
  fieldWidth,
  lockGold,
  lockPins,
  lockStars,
  lockStashes,
  needleAt,
  pickAt,
  pickTap,
  PERFECT_GOLD,
  SEEN_LAG_MS,
} from './lockRoom';
import { agilityBonus, roomGold, roomLuck } from './rooms';
import {
  pressRune,
  RUNE_GAP_MS,
  runeOrder,
  runeShownAt,
  runeStars,
  runeStashes,
  runeWall,
  showLengthMs,
} from './runeRoom';
import { bestScore, HOLES, slimeStars, slimeStashes, slimeWave } from './slimeRoom';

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

  it('finds one or two good things under a pile of rubble', () => {
    const random = seeded(17);
    let rarer = 0;
    let found = 0;
    for (let i = 0; i < 1000; i++) {
      const rubble = searchStash(random, 'rubble', 1);
      assert.ok(rubble.length >= 1 && rubble.length <= 2);
      assert.ok(rubble.every((item) => ITEMS[item.id].kind !== 'chest'));
      found += rubble.length;
      rarer += rubble.filter((item) => rarityRank(ITEMS[item.id].rarity) > 0).length;
    }
    // more often than not something better than a plain thing (a sack: one in five)
    assert.ok(rarer / found > 0.45);
  });

  it('finds one to three things in an old crate, plainer under planks, plainest in junk', () => {
    const random = seeded(23);
    const rarerShare = (stash: 'crate' | 'junk' | 'planks', min: number, max: number) => {
      let rarer = 0;
      let found = 0;
      for (let i = 0; i < 1000; i++) {
        const things = searchStash(random, stash, 1);
        assert.ok(things.length >= min && things.length <= max);
        assert.ok(things.every((item) => ITEMS[item.id].kind !== 'chest'));
        found += things.length;
        rarer += things.filter((item) => rarityRank(ITEMS[item.id].rarity) > 0).length;
      }
      return rarer / found;
    };
    const crate = rarerShare('crate', 1, 3);
    const junk = rarerShare('junk', 1, 2);
    const planks = rarerShare('planks', 1, 2);
    // the junk gives plainer things than the planks, which give plainer than the crate, which
    // gives plainer than the rubble
    assert.ok(junk < planks && planks < crate && crate < 0.55, `${junk} < ${planks} < ${crate}`);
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
      const stashes = slimeStashes(seed);
      assert.deepEqual(stashes.slice(0, 3), [
        { stash: 'barrel', needsStars: 0 },
        { stash: 'cabinet', needsStars: 0 },
        { stash: 'chest', needsStars: 2 },
      ]);
    }
  });
});

describe('the lock room', () => {
  it('sweeps the needle there and back along the bar', () => {
    assert.equal(needleAt(0, 1000), 0);
    assert.equal(needleAt(250, 1000), 0.5);
    assert.equal(needleAt(500, 1000), 1);
    assert.equal(needleAt(750, 1000), 0.5);
    assert.equal(needleAt(1000, 1000), 0);
  });

  it('has more pins and narrower fields with a rarer key, wider ones with agility', () => {
    assert.equal(lockPins(2, 'common', 0).length, 3);
    assert.equal(lockPins(2, 'rare', 0).length, 4);
    assert.equal(lockPins(2, 'legendary', 0).length, 5);
    for (const key of ['common', 'rare', 'epic', 'legendary'] as const) {
      for (const pin of lockPins(7, key, 0)) {
        assert.ok(pin.from > 0 && pin.to < 1);
        assert.ok(Math.abs(pin.to - pin.from - fieldWidth(key)) < 1e-9);
        assert.ok(pin.perfectFrom > pin.from && pin.perfectTo < pin.to);
      }
    }
    const width = (agility: number) => {
      const [pin] = lockPins(3, 'common', agility);
      return pin!.to - pin!.from;
    };
    assert.ok(Math.abs(width(25) / width(0) - 1.5) < 1e-9);
    assert.equal(width(100), width(25)); // at most half again
    assert.equal(agilityBonus(10), 0.2);
  });

  it('tells a perfect pick from a set pin and a broken lockpick', () => {
    const [pin] = lockPins(5, 'common', 0);
    assert.ok(pin);
    assert.equal(pickAt((pin.perfectFrom + pin.perfectTo) / 2, pin), 'perfect');
    assert.equal(pickAt(pin.from + 0.001, pin), 'set');
    assert.equal(pickAt(pin.from - 0.01, pin), 'miss');
  });

  it('judges a tap where the needle was when the player saw it', () => {
    const [pin] = lockPins(5, 'common', 0);
    assert.ok(pin);
    // the moment the needle (on its way out) is in the golden middle
    const seenMs = (((pin.perfectFrom + pin.perfectTo) / 2) * pin.periodMs) / 2;
    assert.equal(pickTap(seenMs + SEEN_LAG_MS, pin), 'perfect');
    assert.equal(pickTap(seenMs + SEEN_LAG_MS + pin.periodMs, pin), 'perfect');
  });

  it('gives stars for kept lockpicks, gold for perfect picks, and opens the vault from one star', () => {
    assert.deepEqual([0, 1, 2, 3].map(lockStars), [3, 2, 1, 0]);
    assert.equal(lockGold(3, 2), roomGold(3) + 2 * PERFECT_GOLD);
    assert.equal(lockGold(0, 4), 0);
    for (let seed = 0; seed < 20; seed++) {
      const stashes = lockStashes(seed);
      assert.deepEqual(stashes.at(-1), { stash: 'vault', needsStars: 1 });
      assert.ok(stashes.slice(0, -1).every((spot) => spot.needsStars === 0));
    }
  });
});

describe('the rune room', () => {
  it('has longer orders, more runes and a backwards round with a rarer key', () => {
    const common = runeWall(4, 'common');
    assert.equal(common.count, 4);
    assert.deepEqual(
      common.rounds.map((round) => round.runes.length),
      [3, 4, 5],
    );
    assert.ok(common.rounds.every((round) => !round.backwards));
    const legendary = runeWall(4, 'legendary');
    assert.equal(legendary.count, 6);
    assert.deepEqual(
      legendary.rounds.map((round) => round.runes.length),
      [5, 6, 7],
    );
    assert.deepEqual(
      legendary.rounds.map((round) => round.backwards),
      [false, false, true],
    );
    assert.ok(legendary.showMs < common.showMs);
    for (let seed = 0; seed < 30; seed++) {
      for (const key of ['common', 'epic'] as const) {
        const wall = runeWall(seed, key);
        for (const { runes } of wall.rounds) {
          assert.ok(
            runes.every((rune, i) => rune >= 0 && rune < wall.count && rune !== runes[i - 1]),
          );
        }
      }
    }
  });

  it('shows the order one rune at a time, with a pause between flashes', () => {
    const wall = runeWall(9, 'common');
    const round = wall.rounds[0]!;
    assert.equal(runeShownAt(wall, round, -1), undefined);
    assert.equal(runeShownAt(wall, round, 0), round.runes[0]);
    assert.equal(runeShownAt(wall, round, wall.showMs + 1), undefined);
    assert.equal(runeShownAt(wall, round, wall.showMs + RUNE_GAP_MS), round.runes[1]);
    assert.equal(runeShownAt(wall, round, showLengthMs(wall, round)), undefined);
  });

  it('takes the runes in order (backwards in a backwards round) and stops at a slip', () => {
    const round = { runes: [2, 0, 3], backwards: false };
    assert.equal(pressRune(round, [], 2), 'next');
    assert.equal(pressRune(round, [2], 0), 'next');
    assert.equal(pressRune(round, [2, 0], 3), 'done');
    assert.equal(pressRune(round, [2], 3), 'wrong');
    const back = { runes: [2, 0, 3], backwards: true };
    assert.deepEqual(runeOrder(back), [3, 0, 2]);
    assert.equal(pressRune(back, [], 2), 'wrong');
    assert.equal(pressRune(back, [3, 0], 2), 'done');
    assert.deepEqual(round.runes, [2, 0, 3]); // reading it backwards leaves it as it was
  });

  it('gives a star a round, a chest from two stars and the niche (never a plain thing) for three', () => {
    assert.deepEqual([0, 1, 2, 3, 4].map(runeStars), [0, 1, 2, 3, 3]);
    for (let seed = 0; seed < 20; seed++) {
      const stashes = runeStashes(seed);
      assert.deepEqual(stashes.slice(-2), [
        { stash: 'chest', needsStars: 2 },
        { stash: 'niche', needsStars: 3 },
      ]);
      const found = searchStash(seeded(seed), 'niche', 1);
      assert.equal(found.length, 1);
      assert.ok(found.every((item) => ITEMS[item.id].rarity !== 'common'));
    }
  });
});
