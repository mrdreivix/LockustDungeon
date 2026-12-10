import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addNote,
  editNote,
  pinnedNotes,
  removeNote,
  restoreNote,
  sortedNotes,
  toggleNotePin,
  type Note,
} from './notes';

function notes(): readonly Note[] {
  let all: readonly Note[] = [];
  all = addNote(all, { text: 'Pierwsza', color: 'yellow', pinned: false }, 'a', 1)!.notes;
  all = addNote(all, { text: 'Przypięta', color: 'pink', pinned: true }, 'b', 2)!.notes;
  all = addNote(all, { text: 'Najnowsza', color: 'green', pinned: false }, 'c', 3)!.notes;
  return all;
}

describe('notes', () => {
  it('writes a tidy note and refuses an empty one', () => {
    const added = addNote(
      [],
      { text: '  Kupić \n\n\n\n eliksir ', color: 'blue', pinned: true },
      'n',
      7,
    );
    assert.deepEqual(added?.note, {
      id: 'n',
      text: 'Kupić\n\neliksir',
      color: 'blue',
      pinnedAt: 7,
      createdAt: 7,
      updatedAt: 7,
    });
    assert.equal(addNote([], { text: '  ', color: 'blue', pinned: false }, 'n', 7), null);
  });

  it('lays pinned notes on top, then the freshest', () => {
    assert.deepEqual(
      sortedNotes(notes()).map((note) => note.id),
      ['b', 'c', 'a'],
    );
  });

  it('piles up the pinned notes, the one pinned last on top', () => {
    const ids = (all: readonly Note[]) => pinnedNotes(all).map((note) => note.id);
    assert.deepEqual(ids(notes()), ['b']);
    const pinnedLater = toggleNotePin(notes(), 'a', 9);
    assert.deepEqual(ids(pinnedLater), ['a', 'b']);
    assert.deepEqual(ids(toggleNotePin(pinnedLater, 'c', 12)), ['c', 'a', 'b']);
    assert.deepEqual(ids(toggleNotePin(notes(), 'b', 9)), []);
  });

  it('rewrites a note and keeps its place among pinned ones', () => {
    const edited = editNote(
      notes(),
      'b',
      { text: 'Nowy tekst', color: 'yellow', pinned: true },
      10,
    )!;
    const note = edited.find((candidate) => candidate.id === 'b');
    assert.equal(note?.text, 'Nowy tekst');
    assert.equal(note?.pinnedAt, 2);
    assert.equal(note?.updatedAt, 10);
    const unpinned = editNote(notes(), 'b', { text: 'x', color: 'yellow', pinned: false }, 10)!;
    assert.equal(unpinned.find((candidate) => candidate.id === 'b')?.pinnedAt, null);
    assert.equal(editNote(notes(), 'b', { text: ' ', color: 'yellow', pinned: false }, 10), null);
  });

  it('removes a note and puts it back in its place', () => {
    const removed = removeNote(notes(), 'b');
    assert.ok(removed);
    assert.deepEqual(
      removed.notes.map((note) => note.id),
      ['a', 'c'],
    );
    assert.deepEqual(restoreNote(removed.notes, removed.removed), notes());
    assert.equal(removeNote(notes(), 'missing'), null);
  });
});
