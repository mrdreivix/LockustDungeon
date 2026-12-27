import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { NO_RARE_KEYS } from '../domain/keys';
import { MINUTE } from '../domain/time';
import { initialGameState, type GameState } from './gameState';
import { createPersistence, deserialize, SAVE_KEY, SAVE_VERSION, serialize } from './persistence';
import { createMemoryStorage } from './storage';

const sample: GameState = {
  session: {
    id: 's2',
    description: 'Chemia',
    startedAt: 1_000,
    bankedMs: 5 * MINUTE,
    runningSince: null,
  },
  history: [
    { id: 's1', description: 'Fizyka', startedAt: 0, endedAt: 600_000, durationMs: 600_000 },
  ],
  wallet: { skillPoints: 2, keys: 0, rareKeys: { rare: 1, epic: 0, legendary: 2 } },
  totalStudyMs: 600_000,
  outfit: { neck: 'scarf', eyes: 'readingGlasses' },
  armory: { equipped: { weapon: 'dagger', shield: 'woodenShield' }, stored: ['woodenSword'] },
  dungeon: { explored: [{ floor: 1, room: 1, at: 700_000 }], keeperBeaten: true },
  planner: {
    items: [
      {
        id: 'p1',
        day: '2026-12-08',
        kind: 'meeting',
        title: 'Spotkanie z Olą',
        time: '14:30',
        endTime: '15:30',
        priority: 'normal',
        done: false,
        createdAt: 800_000,
      },
      {
        id: 'p2',
        day: '2026-12-08',
        kind: 'task',
        title: 'Wypracowanie',
        time: null,
        endTime: null,
        priority: 'high',
        done: true,
        createdAt: 800_100,
      },
    ],
  },
  book: {
    flashcards: {
      decks: [{ id: 'd1', name: 'Angielski', createdAt: 900_000 }],
      cards: [
        {
          id: 'c1',
          deckId: 'd1',
          front: 'apple',
          back: 'jabłko',
          due: '2026-12-11',
          interval: 3,
          reviews: 2,
          createdAt: 900_100,
        },
      ],
    },
    notes: [
      {
        id: 'n1',
        text: 'Wysłać projekt do piątku',
        color: 'yellow',
        pinnedAt: 900_200,
        createdAt: 900_200,
        updatedAt: 900_300,
      },
    ],
    projects: [
      {
        id: 'pr1',
        name: 'Matura z biologii',
        color: 'green',
        deadline: '2027-05-05',
        topics: [
          { id: 't1', title: 'Komórka', done: true },
          { id: 't2', title: 'Genetyka', done: false },
        ],
        createdAt: 900_400,
      },
    ],
  },
};

describe('saving and loading', () => {
  it('restores exactly what was saved', () => {
    const storage = createMemoryStorage();
    createPersistence(storage).save(sample);
    assert.deepEqual(createPersistence(storage).load(), sample);
  });

  it('starts a fresh game when there is no save', () => {
    assert.equal(createPersistence(createMemoryStorage()).load(), initialGameState);
  });

  it('keeps an unreadable save aside instead of destroying it', () => {
    const storage = createMemoryStorage({ [SAVE_KEY]: '{broken json' });
    assert.equal(createPersistence(storage).load(), initialGameState);
    assert.equal(storage.getItem(`${SAVE_KEY}.unreadable`), '{broken json');
  });

  it('refuses saves from a newer game version', () => {
    const raw = JSON.stringify({ version: SAVE_VERSION + 1, state: sample });
    assert.equal(deserialize(raw), null);
  });

  it('drops damaged parts but keeps the rest', () => {
    const raw = JSON.stringify({
      version: SAVE_VERSION,
      state: {
        session: { id: 7 },
        history: [sample.history[0], { id: 'bad', durationMs: -5 }, 'nonsense'],
        wallet: { skillPoints: -3, keys: 2.7, rareKeys: { rare: 1.9, epic: -1, legendary: 'x' } },
        outfit: { head: 'scarf', neck: 'bowtie', back: 'jetpack' },
        armory: {
          equipped: { weapon: 'woodenShield', armor: 'chainmail', charm: 'catapult' },
          stored: ['dagger', 'dagger', 7, 'bazooka'],
        },
        dungeon: {
          explored: [
            { floor: 1, room: 2, at: 5 },
            { floor: 0, room: 1, at: 5 }, // no floor 0
            { floor: 1, room: 4, at: 5 }, // floor 1 has 4 rooms
            { floor: 2, room: 1 },
            'cave',
          ],
          keeperBeaten: 'yes',
        },
        planner: {
          items: [
            sample.planner.items[0],
            { ...sample.planner.items[1], time: undefined },
            { ...sample.planner.items[0] }, // the same id again
            { ...sample.planner.items[0], id: 'p3', day: '2026-02-30' },
            { ...sample.planner.items[0], id: 'p4', kind: 'party' },
            { ...sample.planner.items[0], id: 'p5', time: '25:00' },
            { ...sample.planner.items[0], id: 'p6', title: '   ' },
            { ...sample.planner.items[0], id: 'p7', done: 'yes' },
            'shopping',
          ],
        },
      },
    });
    assert.deepEqual(deserialize(raw), {
      session: null,
      history: sample.history,
      wallet: { skillPoints: 0, keys: 2, rareKeys: { rare: 1, epic: 0, legendary: 0 } },
      totalStudyMs: 600_000,
      outfit: { neck: 'bowtie' },
      armory: { equipped: { armor: 'chainmail' }, stored: ['dagger'] },
      dungeon: { explored: [{ floor: 1, room: 2, at: 5 }], keeperBeaten: false },
      planner: sample.planner,
      book: initialGameState.book,
    });
  });

  it('reads plans from before the book as ordinary ones', () => {
    const [meeting, task] = sample.planner.items;
    const { endTime: _end, priority: _priority, ...oldMeeting } = meeting!;
    const { endTime: _end2, priority: _priority2, ...oldTask } = task!;
    const raw = JSON.stringify({
      version: SAVE_VERSION,
      state: { ...sample, planner: { items: [oldMeeting, oldTask] } },
    });
    assert.deepEqual(deserialize(raw)?.planner.items, [
      { ...meeting, endTime: null },
      { ...task, priority: 'normal' },
    ]);
  });

  it('drops end hours before the start and importance of anything but tasks', () => {
    const [meeting, task] = sample.planner.items;
    const raw = JSON.stringify({
      version: SAVE_VERSION,
      state: {
        ...sample,
        planner: {
          items: [
            { ...meeting, endTime: '14:00', priority: 'high' },
            { ...task, endTime: '10:00', priority: 'urgent' },
          ],
        },
      },
    });
    assert.deepEqual(deserialize(raw)?.planner.items, [
      { ...meeting, endTime: null, priority: 'normal' },
      { ...task, priority: 'normal' },
    ]);
  });

  it('opens an empty book for saves from before it', () => {
    const { book: _, ...older } = sample;
    const raw = JSON.stringify({ version: SAVE_VERSION, state: older });
    assert.deepEqual(deserialize(raw)?.book, initialGameState.book);
  });

  it('drops broken pages of the book and keeps the rest', () => {
    const { flashcards, notes, projects } = sample.book;
    const [card] = flashcards.cards;
    const [note] = notes;
    const [project] = projects;
    const raw = JSON.stringify({
      version: SAVE_VERSION,
      state: {
        ...sample,
        book: {
          flashcards: {
            decks: [
              ...flashcards.decks,
              { id: 'd1', name: 'Again', createdAt: 1 },
              { id: 'd2', name: ' ', createdAt: 1 },
            ],
            cards: [
              card,
              { ...card, id: 'c2', deckId: 'gone' },
              { ...card, id: 'c3', interval: -1 },
              { ...card, id: 'c4', back: '' },
              { ...card, id: 'c5', due: '2026-13-01' },
              { ...card, id: 'c6', interval: 9999 },
            ],
          },
          notes: [
            note,
            { ...note, id: 'n2', color: 'black' },
            { ...note, id: 'n3', pinnedAt: 'yes' },
          ],
          projects: [
            {
              ...project,
              topics: [
                ...project!.topics,
                { id: 't1', title: 'Again', done: false },
                { id: 't3', title: 'X', done: 1 },
              ],
            },
            { ...project, id: 'pr2', deadline: '2027-02-30' },
            { ...project, id: 'pr3', name: '' },
          ],
        },
      },
    });
    assert.deepEqual(deserialize(raw)?.book, {
      flashcards: { decks: flashcards.decks, cards: [card, { ...card, id: 'c6', interval: 365 }] },
      notes,
      projects,
    });
  });

  it('opens an empty calendar for saves from before it', () => {
    const { planner: _, ...older } = sample;
    const raw = JSON.stringify({ version: SAVE_VERSION, state: older });
    assert.deepEqual(deserialize(raw)?.planner, { items: [] });
  });

  it('starts saves from before the dungeons with nothing explored', () => {
    const { dungeon: _, ...older } = sample;
    const raw = JSON.stringify({ version: SAVE_VERSION, state: older });
    assert.deepEqual(deserialize(raw)?.dungeon, { explored: [], keeperBeaten: false });
  });

  it('puts Klucznik in the cellar of saves from before him, and remembers him beaten', () => {
    const older = { ...sample, dungeon: { explored: sample.dungeon.explored } };
    const raw = JSON.stringify({ version: SAVE_VERSION, state: older });
    assert.deepEqual(deserialize(raw)?.dungeon, {
      explored: sample.dungeon.explored,
      keeperBeaten: false,
    });
    assert.equal(deserialize(serialize(sample))?.dungeon.keeperBeaten, true);
    // a broken list of rooms does not bring him back
    const broken = JSON.stringify({
      version: SAVE_VERSION,
      state: { ...sample, dungeon: { explored: 'cave', keeperBeaten: true } },
    });
    assert.deepEqual(deserialize(broken)?.dungeon, { explored: [], keeperBeaten: true });
  });

  it('gives saves from before the rarer keys none of them', () => {
    const { rareKeys: _, ...olderWallet } = sample.wallet;
    const raw = JSON.stringify({
      version: SAVE_VERSION,
      state: { ...sample, wallet: olderWallet },
    });
    assert.deepEqual(deserialize(raw)?.wallet, { skillPoints: 2, keys: 0, rareKeys: NO_RARE_KEYS });
  });

  it('reads saves from before the wardrobe', () => {
    const { outfit: _, ...older } = sample;
    const raw = JSON.stringify({ version: SAVE_VERSION, state: older });
    assert.deepEqual(deserialize(raw)?.outfit, {});
  });

  it('gives saves from before the armory the starter gear', () => {
    const { armory: _, ...older } = sample;
    const raw = JSON.stringify({ version: SAVE_VERSION, state: older });
    assert.deepEqual(deserialize(raw)?.armory, initialGameState.armory);
  });

  it('keeps an armory where Pufek put everything down', () => {
    const raw = serialize({ ...sample, armory: { equipped: {}, stored: [] } });
    assert.deepEqual(deserialize(raw)?.armory, { equipped: {}, stored: [] });
  });

  it('does not write when nothing changed', () => {
    let writes = 0;
    const storage = createMemoryStorage();
    const counting = {
      getItem: storage.getItem,
      setItem: (key: string, value: string) => {
        writes++;
        storage.setItem(key, value);
      },
    };
    const persistence = createPersistence(counting);
    persistence.save(sample);
    persistence.save({ ...sample });
    assert.equal(writes, 1);
  });

  it('adopts a save written by another tab', () => {
    const persistence = createPersistence(createMemoryStorage());
    assert.deepEqual(persistence.adopt(serialize(sample)), sample);
    assert.equal(persistence.adopt('garbage'), null);
    assert.equal(persistence.adopt(null), null);
  });
});
