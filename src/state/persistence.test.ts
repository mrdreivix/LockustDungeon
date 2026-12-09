import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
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
  wallet: { skillPoints: 2, keys: 0 },
  totalStudyMs: 600_000,
  outfit: { neck: 'scarf', eyes: 'readingGlasses' },
  armory: { equipped: { weapon: 'dagger', shield: 'woodenShield' }, stored: ['woodenSword'] },
  dungeon: { explored: [{ floor: 1, room: 1, at: 700_000 }] },
  planner: {
    items: [
      {
        id: 'p1',
        day: '2026-12-08',
        kind: 'meeting',
        title: 'Spotkanie z Olą',
        time: '14:30',
        done: false,
        createdAt: 800_000,
      },
      {
        id: 'p2',
        day: '2026-12-08',
        kind: 'task',
        title: 'Wypracowanie',
        time: null,
        done: true,
        createdAt: 800_100,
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
        wallet: { skillPoints: -3, keys: 2.7 },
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
      wallet: { skillPoints: 0, keys: 2 },
      totalStudyMs: 600_000,
      outfit: { neck: 'bowtie' },
      armory: { equipped: { armor: 'chainmail' }, stored: ['dagger'] },
      dungeon: { explored: [{ floor: 1, room: 2, at: 5 }] },
      planner: sample.planner,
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
    assert.deepEqual(deserialize(raw)?.dungeon, { explored: [] });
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
