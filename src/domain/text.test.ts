import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { foldForSearch, normalizeLine, normalizeText, splitLines } from './text';

describe('tidying text', () => {
  it('collapses a line and cuts it without a trailing space', () => {
    assert.equal(normalizeLine('  Ala \n ma\tkota ', 50), 'Ala ma kota');
    assert.equal(normalizeLine('Ala ma kota', 4), 'Ala');
  });

  it('keeps lines of longer text, with at most one empty line between', () => {
    assert.equal(normalizeText(' a  b \r\n\r\n\r\n c ', 50), 'a b\n\nc');
  });

  it('splits a list typed one item per line', () => {
    assert.deepEqual(splitLines('Komórka\n\n  Genetyka \r\n', 50), ['Komórka', 'Genetyka']);
  });

  it('folds Polish letters for searching', () => {
    assert.equal(foldForSearch('Żółć, Łódź'), 'zolc, lodz');
  });
});
