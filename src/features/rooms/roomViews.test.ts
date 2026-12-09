import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { chronicleOf } from '../../domain/achievements';
import type { StudyEntry } from '../../domain/history';
import { MINUTE } from '../../domain/time';
import { PUFEK } from '../creature/pufek';
import { chronicleSceneProps } from './roomViews';

const entry: StudyEntry = {
  id: 'a',
  description: '',
  startedAt: 0,
  endedAt: 30 * MINUTE,
  durationMs: 30 * MINUTE,
};

describe('chronicleSceneProps', () => {
  it('lights the first medal with the first achievement', () => {
    assert.equal(chronicleSceneProps(chronicleOf([]), PUFEK).medalsEarned, 0);
    assert.equal(chronicleSceneProps(chronicleOf([entry]), PUFEK).medalsEarned, 1);
  });

  it('lights the board or the book the player points at', () => {
    assert.equal(chronicleSceneProps(chronicleOf([]), PUFEK, 'book').highlight, 'book');
    assert.equal(chronicleSceneProps(chronicleOf([]), PUFEK).highlight, null);
  });
});
