import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DESCRIPTION_MAX_LENGTH,
  normalizeDescription,
  recentDescriptions,
  renameEntry,
  type StudyEntry,
} from './history';

function entry(id: string, description: string): StudyEntry {
  return { id, description, startedAt: 0, endedAt: 1, durationMs: 1 };
}

describe('normalizeDescription', () => {
  it('trims and collapses whitespace', () => {
    assert.equal(normalizeDescription('  Fizyka \n\n  optyka  '), 'Fizyka optyka');
  });

  it('limits the length', () => {
    assert.equal(normalizeDescription('a'.repeat(500)).length, DESCRIPTION_MAX_LENGTH);
  });
});

describe('recentDescriptions', () => {
  const history = [
    entry('5', 'Angielski'),
    entry('4', ''),
    entry('3', 'angielski'),
    entry('2', 'Chemia'),
    entry('1', 'Historia'),
  ];

  it('returns distinct descriptions, newest first, without empty ones', () => {
    assert.deepEqual(recentDescriptions(history, 5), ['Angielski', 'Chemia', 'Historia']);
  });

  it('respects the limit', () => {
    assert.deepEqual(recentDescriptions(history, 2), ['Angielski', 'Chemia']);
  });
});

describe('renameEntry', () => {
  it('changes only the matching entry', () => {
    const history = [entry('a', 'Stary opis'), entry('b', 'Inny')];
    const renamed = renameEntry(history, 'a', '  Nowy opis ');
    assert.equal(renamed[0]?.description, 'Nowy opis');
    assert.equal(renamed[1], history[1]);
  });
});
