import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AchievementId } from './achievements';
import { unlocksOf } from './itemSource';
import {
  COSMETICS,
  getCosmetic,
  NO_OUTFIT,
  ownsCosmetic,
  takeOffSlot,
  wearCosmetic,
  wornCosmetics,
} from './wardrobe';

const noTreasure = new Set<number>();
const none = unlocksOf(new Set<AchievementId>(), noTreasure);
const firstSpark = unlocksOf(new Set<AchievementId>(['firstSpark']), noTreasure);

describe('the wardrobe', () => {
  it('has the starters from the beginning and rewards once earned', () => {
    assert.equal(ownsCosmetic(getCosmetic('scarf'), none), true);
    assert.equal(ownsCosmetic(getCosmetic('bowtie'), none), false);
    assert.equal(ownsCosmetic(getCosmetic('bowtie'), firstSpark), true);
  });

  it('keeps dungeon finds out of reach until they are found', () => {
    const achievements = new Set<AchievementId>(['firstSpark', 'streak3', 'hours10', 'focus60']);
    const crown = getCosmetic('crown'); // lies on floor 25
    assert.equal(ownsCosmetic(crown, unlocksOf(achievements, noTreasure)), false);
    assert.equal(ownsCosmetic(crown, unlocksOf(achievements, new Set([3, 24]))), false);
    assert.equal(ownsCosmetic(crown, unlocksOf(new Set(), new Set([25]))), true);
  });

  it('wears one item per slot', () => {
    let outfit = wearCosmetic(NO_OUTFIT, getCosmetic('scarf'));
    outfit = wearCosmetic(outfit, getCosmetic('readingGlasses'));
    outfit = wearCosmetic(outfit, getCosmetic('bowtie')); // the bowtie replaces the scarf
    assert.deepEqual(outfit, { neck: 'bowtie', eyes: 'readingGlasses' });
    assert.deepEqual(takeOffSlot(outfit, 'neck'), { eyes: 'readingGlasses' });
  });

  it('shows only what the player has', () => {
    const outfit = { neck: 'bowtie', eyes: 'readingGlasses' } as const;
    assert.deepEqual(
      wornCosmetics(outfit, none).map(({ id }) => id),
      ['readingGlasses'],
    );
    assert.deepEqual(
      wornCosmetics(outfit, firstSpark).map(({ id }) => id),
      ['readingGlasses', 'bowtie'],
    );
  });

  it('lists every item once', () => {
    assert.equal(new Set(COSMETICS.map(({ id }) => id)).size, COSMETICS.length);
  });
});
