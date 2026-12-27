import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dungeonProgress, floorPlan, frontierOf } from '../domain/dungeon';
import { NO_RARE_KEYS } from '../domain/keys';
import { HOUR, MINUTE, SECOND } from '../domain/time';
import { createManualClock, createSequentialIds, localTime } from '../testing/fakes';
import { createGame } from './game';

function setup() {
  const clock = createManualClock(localTime(2026, 12, 5, 17, 0));
  const game = createGame({ clock, createId: createSequentialIds() });
  return { clock, game, state: () => game.store.getState() };
}

describe('study session flow', () => {
  it('runs start → pause → resume → finish and pays out rewards', () => {
    const { clock, game, state } = setup();

    game.actions.startStudy('Biologia: mitoza');
    clock.advance(20 * MINUTE);
    game.actions.pauseStudy();
    clock.advance(15 * MINUTE); // the break does not count
    game.actions.resumeStudy();
    clock.advance(12 * MINUTE);

    const result = game.actions.finishStudy();
    assert.ok(result?.entry);
    assert.equal(result.durationMs, 32 * MINUTE);
    assert.deepEqual(result.rewards, { skillPoints: 6, keys: 1 });
    assert.equal(result.streakBefore, 0);
    assert.equal(result.streakAfter, 1);
    assert.deepEqual(result.unlockedRooms, ['chronicle']);
    // a Saturday afternoon: the first session, the first key, 25 min in one go, a weekend
    assert.deepEqual(result.newAchievements, ['firstSpark', 'firstKey', 'focus25', 'weekend']);
    // 32 min of study, a focus bonus, a note and four achievements: level 2
    assert.deepEqual(result.level, { before: 1, after: 2, xpGained: 32 + 10 + 5 + 4 * 50 });

    assert.equal(state().session, null);
    assert.deepEqual(state().wallet, { skillPoints: 6, keys: 1, rareKeys: NO_RARE_KEYS });
    assert.equal(state().totalStudyMs, 32 * MINUTE);
    assert.equal(state().history[0]?.description, 'Biologia: mitoza');
  });

  it('does not save very short sessions', () => {
    const { clock, game, state } = setup();
    game.actions.startStudy('Oops');
    clock.advance(40 * SECOND);
    const result = game.actions.finishStudy();
    assert.equal(result?.entry, null);
    assert.deepEqual(result?.rewards, { skillPoints: 0, keys: 0 });
    assert.deepEqual(result?.unlockedRooms, []);
    assert.deepEqual(result?.level, { before: 1, after: 1, xpGained: 0 });
    assert.equal(state().history.length, 0);
    assert.equal(state().session, null);
  });

  it('carries leftover minutes into the next session', () => {
    const { clock, game } = setup();
    game.actions.startStudy('Część 1');
    clock.advance(3 * MINUTE);
    assert.deepEqual(game.actions.finishStudy()?.rewards, { skillPoints: 0, keys: 0 });

    game.actions.startStudy('Część 2');
    clock.advance(3 * MINUTE);
    assert.deepEqual(game.actions.finishStudy()?.rewards, { skillPoints: 1, keys: 0 });
  });

  it('ignores starting a second session and finishing without one', () => {
    const { game, state } = setup();
    assert.equal(game.actions.finishStudy(), null);
    game.actions.startStudy('Pierwsza');
    const first = state().session;
    game.actions.startStudy('Druga');
    assert.equal(state().session, first);
  });

  it('lets the player edit the description afterwards', () => {
    const { clock, game, state } = setup();
    game.actions.startStudy('');
    clock.advance(10 * MINUTE);
    const result = game.actions.finishStudy();
    game.actions.renameEntry(result?.entry?.id ?? '', 'Powtórka słówek');
    assert.equal(state().history[0]?.description, 'Powtórka słówek');
  });
});

describe('house progression', () => {
  it('opens the kitchen once a full hour of study is collected', () => {
    const { clock, game } = setup();
    game.actions.startStudy('Pierwsza godzina');
    clock.advance(40 * MINUTE);
    assert.deepEqual(game.actions.finishStudy()?.unlockedRooms, ['chronicle']);
    game.actions.startStudy('Druga część');
    clock.advance(20 * MINUTE);
    assert.deepEqual(game.actions.finishStudy()?.unlockedRooms, ['kitchen']);
  });
});

describe('developer tools', () => {
  it('adds study time to the running session', () => {
    const { game } = setup();
    game.actions.startStudy('Test');
    game.actions.dev.addStudyTime(30 * MINUTE);
    assert.deepEqual(game.actions.finishStudy()?.rewards, { skillPoints: 6, keys: 1 });
  });

  it('simulates a streak of past days', () => {
    const { clock, game } = setup();
    game.actions.dev.simulateStreak(6);
    game.actions.startStudy('Dziś');
    clock.advance(5 * MINUTE);
    const result = game.actions.finishStudy();
    assert.equal(result?.streakBefore, 6);
    assert.equal(result?.streakAfter, 7);
  });

  it('resets progress', () => {
    const { clock, game, state } = setup();
    game.actions.startStudy('x');
    clock.advance(10 * MINUTE);
    game.actions.finishStudy();
    game.actions.dev.reset();
    assert.equal(state().history.length, 0);
    assert.deepEqual(state().wallet, { skillPoints: 0, keys: 0, rareKeys: NO_RARE_KEYS });
  });
});

describe('the wardrobe', () => {
  it('puts on and takes off what Pufek has', () => {
    const { game, state } = setup();
    game.actions.wear('scarf');
    game.actions.wear('readingGlasses');
    assert.deepEqual(state().outfit, { neck: 'scarf', eyes: 'readingGlasses' });
    game.actions.takeOff('neck');
    assert.deepEqual(state().outfit, { eyes: 'readingGlasses' });
  });

  it('keeps rewards in the wardrobe until they are earned', () => {
    const { clock, game, state } = setup();
    game.actions.wear('bowtie'); // the reward for the first session
    assert.deepEqual(state().outfit, {});
    game.actions.startStudy('');
    clock.advance(10 * MINUTE);
    game.actions.finishStudy();
    game.actions.wear('bowtie');
    assert.deepEqual(state().outfit, { neck: 'bowtie' });
  });
});

describe('the armory', () => {
  /** A game after `hours` of study in one sitting (sessions longer than an hour count too). */
  function studied(hours: number) {
    const context = setup();
    context.game.actions.startStudy('Historia');
    context.clock.advance(hours * HOUR);
    context.game.actions.finishStudy();
    return context;
  }

  it('starts with a wooden sword and a leather vest', () => {
    const { state } = setup();
    assert.deepEqual(state().armory, {
      equipped: { weapon: 'woodenSword', armor: 'leatherVest' },
      stored: [],
    });
  });

  it('hands Pufek only gear the player has', () => {
    const { game, state } = setup();
    game.actions.equip('steelSword'); // a reward for 5 hours of study
    game.actions.equip('knightSword'); // waits in the dungeons
    assert.equal(state().armory.equipped.weapon, 'woodenSword');
    game.actions.unequip('weapon');
    assert.deepEqual(state().armory.equipped, { armor: 'leatherVest' });
  });

  it('swaps what Pufek carries', () => {
    const { game, state } = studied(5);
    game.actions.equip('steelSword');
    game.actions.equip('woodenShield');
    assert.deepEqual(state().armory.equipped, {
      weapon: 'steelSword',
      armor: 'leatherVest',
      shield: 'woodenShield',
    });
  });

  it('keeps the chest shut until 5 hours of study', () => {
    const { game, state } = studied(4);
    game.actions.store('dagger');
    assert.deepEqual(state().armory.stored, []);
  });

  it('stores gear in the chest while it has room', () => {
    const { game, state } = studied(5);
    game.actions.store('woodenSword'); // Pufek puts it down first
    game.actions.store('dagger');
    game.actions.store('steelSword');
    game.actions.store('woodenShield'); // no room: 3 spaces after 5 hours
    assert.deepEqual(state().armory, {
      equipped: { armor: 'leatherVest' },
      stored: ['woodenSword', 'dagger', 'steelSword'],
    });
    game.actions.takeOut('dagger');
    game.actions.equip('steelSword'); // straight from the chest
    assert.deepEqual(state().armory, {
      equipped: { weapon: 'steelSword', armor: 'leatherVest' },
      stored: ['woodenSword'],
    });
  });
});

describe('the dungeons', () => {
  /** The first room that can be explored on a floor now. */
  function nextRoom(state: ReturnType<ReturnType<typeof setup>['state']>, floor: number) {
    return frontierOf(dungeonProgress(state.dungeon), floor)[0]!;
  }

  it('stay chained shut until Klucznik is beaten; the keys wait for it', () => {
    const { game, state } = setup();
    game.actions.dev.addKeys(2);
    assert.equal(state().dungeon.keeperBeaten, false);
    assert.equal(game.actions.explore(1, nextRoom(state(), 1).index), null);
    assert.equal(state().wallet.keys, 2);
    game.actions.beatKeeper();
    assert.equal(state().dungeon.keeperBeaten, true);
    assert.ok(game.actions.explore(1, nextRoom(state(), 1).index));
    assert.equal(state().wallet.keys, 1);
    // beating him again changes nothing; the DEV shortcut puts him back, rooms stay explored
    const before = state();
    game.actions.beatKeeper();
    assert.equal(state(), before);
    game.actions.dev.restoreKeeper();
    assert.equal(state().dungeon.keeperBeaten, false);
    assert.equal(state().dungeon.explored.length, 1);
  });

  it('explore a room for a key', () => {
    const { clock, game, state } = setup();
    game.actions.beatKeeper();
    game.actions.dev.addKeys(2);
    const room = nextRoom(state(), 1);
    const result = game.actions.explore(1, room.index);
    assert.equal(result?.xp, 10);
    assert.equal(result?.level, 1);
    assert.equal(state().wallet.keys, 1);
    assert.deepEqual(state().dungeon.explored, [{ floor: 1, room: room.index, at: clock.now() }]);
  });

  it('keep the rarer keys apart from the dungeon keys', () => {
    const { game, state } = setup();
    game.actions.beatKeeper();
    game.actions.dev.addKeys(2, 'epic');
    game.actions.dev.addKeys(1, 'legendary');
    assert.deepEqual(state().wallet.rareKeys, { rare: 0, epic: 2, legendary: 1 });
    assert.equal(state().wallet.keys, 0);
    assert.equal(game.actions.explore(1, nextRoom(state(), 1).index), null); // they open no room
  });

  it('need a key', () => {
    const { game, state } = setup();
    game.actions.beatKeeper();
    assert.equal(game.actions.explore(1, nextRoom(state(), 1).index), null);
    assert.deepEqual(state().dungeon.explored, []);
  });

  it('let Pufek into rooms next to explored ones only', () => {
    const { game, state } = setup();
    game.actions.beatKeeper();
    game.actions.dev.addKeys(3);
    const far = floorPlan(1).rooms.find((room) => room.from !== null && room.from !== 0)!;
    assert.equal(game.actions.explore(1, far.index), null);
    assert.equal(game.actions.explore(2, 1), null); // floor 2 is not open yet
    assert.equal(state().wallet.keys, 3);
  });

  it('hand out the treasures found: the sunglasses lie on floor 3', () => {
    const { game, state } = setup();
    game.actions.beatKeeper();
    game.actions.dev.addKeys(20);
    game.actions.wear('sunglasses');
    assert.equal(state().outfit.eyes, undefined);
    while (!dungeonProgress(state().dungeon).treasures.has(3)) {
      const floor = dungeonProgress(state().dungeon).deepest;
      const frontier = frontierOf(dungeonProgress(state().dungeon), floor);
      const room = frontier.find((candidate) => candidate.kind === 'treasure') ?? frontier[0]!;
      assert.ok(game.actions.explore(floor, room.index));
    }
    game.actions.wear('sunglasses');
    assert.equal(state().outfit.eyes, 'sunglasses');
  });
});

describe('the salon calendar', () => {
  it('writes, ticks off, crosses out and puts back plans', () => {
    const { game, state } = setup();
    const meeting = game.actions.addPlan({
      day: '2026-12-08',
      kind: 'meeting',
      title: 'Spotkanie z Olą',
      time: '14:30',
    });
    assert.ok(meeting);
    assert.equal(meeting.createdAt, localTime(2026, 12, 5, 17, 0));
    assert.deepEqual(state().planner.items, [meeting]);

    game.actions.togglePlan(meeting.id);
    assert.equal(state().planner.items[0]?.done, true);

    const removed = game.actions.removePlan(meeting.id);
    assert.equal(removed?.id, meeting.id);
    assert.deepEqual(state().planner.items, []);

    game.actions.restorePlan(removed!);
    assert.equal(state().planner.items[0]?.title, 'Spotkanie z Olą');
    assert.equal(state().planner.items[0]?.done, true);
  });

  it('writes nothing without a title and leaves the state alone for unknown plans', () => {
    const { game, state } = setup();
    const before = state();
    const empty = { day: '2026-12-08', kind: 'task', title: ' ', time: null } as const;
    assert.equal(game.actions.addPlan(empty), null);
    game.actions.togglePlan('missing');
    assert.equal(game.actions.removePlan('missing'), null);
    assert.equal(state(), before);
  });
});

describe('the alchemist’s book', () => {
  it('moves a plan to another day and keeps it ticked off', () => {
    const { game, state } = setup();
    const task = game.actions.addPlan({
      day: '2026-12-08',
      kind: 'task',
      title: 'Referat',
      time: null,
    });
    assert.ok(task);
    game.actions.togglePlan(task.id);
    const moved = {
      day: '2026-12-09',
      kind: 'task',
      title: 'Referat',
      time: null,
      priority: 'high',
    } as const;
    assert.equal(game.actions.editPlan(task.id, moved), true);
    assert.deepEqual(state().planner.items, [
      { ...task, day: '2026-12-09', priority: 'high', done: true },
    ]);
    assert.equal(game.actions.editPlan(task.id, { ...moved, title: ' ' }), false);
  });

  it('keeps flashcards: a deck, a card due today, a review that sends it to tomorrow', () => {
    const { game, state } = setup();
    const deck = game.actions.book.addDeck('Angielski');
    assert.ok(deck);
    const card = game.actions.book.addCard(deck.id, { front: 'apple', back: 'jabłko' });
    assert.ok(card);
    assert.equal(card.due, '2026-12-05');
    game.actions.book.reviewCard(card.id, 'good');
    assert.equal(state().book.flashcards.cards[0]?.due, '2026-12-06');
    assert.equal(game.actions.book.renameDeck(deck.id, '  '), false);

    const removed = game.actions.book.removeDeck(deck.id);
    assert.ok(removed);
    assert.deepEqual(state().book.flashcards, { decks: [], cards: [] });
    game.actions.book.restoreDeck(removed);
    assert.equal(state().book.flashcards.cards.length, 1);
  });

  it('pins notes and puts a crossed-out one back', () => {
    const { game, state } = setup();
    const note = game.actions.book.addNote({
      text: 'Wysłać projekt',
      color: 'yellow',
      pinned: false,
    });
    assert.ok(note);
    game.actions.book.toggleNotePin(note.id);
    assert.equal(state().book.notes[0]?.pinnedAt, localTime(2026, 12, 5, 17, 0));
    const removed = game.actions.book.removeNote(note.id);
    assert.ok(removed);
    assert.deepEqual(state().book.notes, []);
    game.actions.book.restoreNote(removed);
    assert.equal(state().book.notes.length, 1);
  });

  it('splits a project into topics and ticks them off as they are learned', () => {
    const { game, state } = setup();
    const project = game.actions.book.addProject(
      { name: 'Matura', color: 'gold', deadline: null },
      ['Komórka', 'Genetyka'],
    );
    assert.ok(project);
    const [first] = project.topics;
    assert.ok(first);
    game.actions.book.toggleTopic(project.id, first.id);
    assert.equal(state().book.projects[0]?.topics[0]?.done, true);
    const added = game.actions.book.addTopics(project.id, ['Ewolucja']);
    assert.equal(added?.length, 1);
    const removed = game.actions.book.removeTopic(project.id, first.id);
    assert.ok(removed);
    assert.equal(state().book.projects[0]?.topics.length, 2);
    game.actions.book.restoreTopic(removed);
    assert.equal(state().book.projects[0]?.topics[0]?.id, first.id);
    const before = state();
    assert.equal(
      game.actions.book.editProject('missing', { name: 'X', color: 'gold', deadline: null }),
      false,
    );
    assert.equal(state(), before);
  });
});
