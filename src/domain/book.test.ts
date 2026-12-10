import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EMPTY_BOOK, searchBook, type Book } from './book';
import { addCard, addDeck, EMPTY_FLASHCARDS } from './flashcards';
import { addNote } from './notes';
import { addPlan, EMPTY_PLANNER } from './planner';
import { addProject } from './projects';

function book(): Book {
  let flashcards = addDeck(EMPTY_FLASHCARDS, 'Żółwie morskie', 'd', 1)!.flashcards;
  flashcards = addCard(
    flashcards,
    'd',
    { front: 'Ile lat żyje żółw?', back: '80' },
    'c',
    1,
    '2026-12-10',
  )!.flashcards;
  const notes = addNote(
    [],
    { text: 'Kupić karmę dla żółwia', color: 'yellow', pinned: false },
    'n',
    1,
  )!.notes;
  let next = 0;
  const projects = addProject(
    [],
    { name: 'Biologia', color: 'green', deadline: null },
    ['Gady i żółwie'],
    () => `p${next++}`,
    1,
  )!.projects;
  return { flashcards, notes, projects };
}

describe('searching the book', () => {
  it('finds words on every page, whatever the case and Polish letters', () => {
    let planner = addPlan(
      EMPTY_PLANNER,
      { day: '2026-12-10', kind: 'task', title: 'Narysować ŻÓŁWIA', time: null },
      't',
      1,
    )!.planner;
    planner = addPlan(
      planner,
      { day: '2026-12-12', kind: 'exam', title: 'Egzamin: żółwie', time: null },
      'e',
      1,
    )!.planner;
    const hits = searchBook(planner, book(), 'zolw');
    assert.deepEqual(
      hits.map((hit) => hit.page),
      ['tasks', 'dates', 'notes', 'flashcards', 'flashcards', 'progress'],
    );
  });

  it('needs at least two letters', () => {
    assert.deepEqual(searchBook(EMPTY_PLANNER, book(), ' ż '), []);
    assert.deepEqual(searchBook(EMPTY_PLANNER, EMPTY_BOOK, 'żółw'), []);
  });
});
