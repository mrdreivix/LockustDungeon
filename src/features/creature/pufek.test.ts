import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { wornClothes } from '../../render/creature/creature';
import { dressedPufek, PUFEK } from './pufek';

describe('wornClothes', () => {
  it('dresses Pufek in his own pieces when nothing is chosen', () => {
    assert.deepEqual(wornClothes(), { hat: 'beret', glasses: false, neck: 'knit', back: 'cape' });
    assert.deepEqual(wornClothes({}), wornClothes());
  });

  it('puts on what was chosen and keeps his own pieces in the empty slots', () => {
    assert.deepEqual(wornClothes({ hat: 'crown', glasses: 'sun' }), {
      hat: 'crown',
      glasses: 'sun',
      neck: 'knit',
      back: 'cape',
    });
    assert.deepEqual(wornClothes({ glasses: true, neck: 'bowtie', back: 'wings' }), {
      hat: 'beret',
      glasses: true,
      neck: 'bowtie',
      back: 'wings',
    });
  });
});

describe('dressedPufek', () => {
  it('is Pufek in the outfit from the wardrobe', () => {
    const outfit = { hat: 'mortar', back: 'redCape' } as const;
    const pufek = dressedPufek(outfit);
    assert.equal(pufek.species, PUFEK.species);
    assert.deepEqual(pufek.stats, PUFEK.stats);
    assert.deepEqual(wornClothes(pufek.outfit), {
      hat: 'mortar',
      glasses: false,
      neck: 'knit',
      back: 'redCape',
    });
  });
});
