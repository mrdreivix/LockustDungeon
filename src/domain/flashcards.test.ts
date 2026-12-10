import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addCard,
  addDeck,
  cardStage,
  CARD_SIDE_MAX_LENGTH,
  deckSummaries,
  dueCards,
  editCard,
  EMPTY_FLASHCARDS,
  MAX_INTERVAL,
  nextInterval,
  removeCard,
  removeDeck,
  renameDeck,
  restoreCard,
  restoreDeck,
  reviewCard,
  type Flashcards,
} from './flashcards';

const TODAY = '2026-12-10';

function deckWithCards(count: number): Flashcards {
  let flashcards = addDeck(EMPTY_FLASHCARDS, 'Angielski', 'd1', 1)!.flashcards;
  for (let index = 0; index < count; index += 1) {
    flashcards = addCard(
      flashcards,
      'd1',
      { front: `word ${index}`, back: `słowo ${index}` },
      `c${index}`,
      10 + index,
      TODAY,
    )!.flashcards;
  }
  return flashcards;
}

describe('decks and cards', () => {
  it('writes a deck and a new card due today', () => {
    const flashcards = deckWithCards(1);
    assert.deepEqual(flashcards.decks, [{ id: 'd1', name: 'Angielski', createdAt: 1 }]);
    assert.deepEqual(flashcards.cards[0], {
      id: 'c0',
      deckId: 'd1',
      front: 'word 0',
      back: 'słowo 0',
      due: TODAY,
      interval: 0,
      reviews: 0,
      createdAt: 10,
    });
  });

  it('refuses empty names and sides, and cards without a deck', () => {
    assert.equal(addDeck(EMPTY_FLASHCARDS, '   ', 'd', 1), null);
    const flashcards = deckWithCards(0);
    assert.equal(addCard(flashcards, 'd1', { front: ' ', back: 'x' }, 'c', 1, TODAY), null);
    assert.equal(addCard(flashcards, 'nope', { front: 'x', back: 'x' }, 'c', 1, TODAY), null);
  });

  it('keeps lines on a card but tidies them, and cuts long sides', () => {
    const flashcards = deckWithCards(0);
    const card = addCard(
      flashcards,
      'd1',
      { front: '  Stolice  ', back: 'Paryż\r\n\n\n\n  Berlin  ' },
      'c',
      1,
      TODAY,
    )?.card;
    assert.equal(card?.front, 'Stolice');
    assert.equal(card?.back, 'Paryż\n\nBerlin');
    const long = addCard(flashcards, 'd1', { front: 'x'.repeat(500), back: 'y' }, 'c', 1, TODAY);
    assert.equal(long?.card.front.length, CARD_SIDE_MAX_LENGTH);
  });

  it('renames a deck and rewrites a card without forgetting how well it is known', () => {
    let flashcards = reviewCard(deckWithCards(1), 'c0', 'good', TODAY);
    flashcards = renameDeck(flashcards, 'd1', 'Angielski: słówka')!;
    assert.equal(flashcards.decks[0]?.name, 'Angielski: słówka');
    flashcards = editCard(flashcards, 'c0', { front: 'apple', back: 'jabłko' })!;
    assert.equal(flashcards.cards[0]?.front, 'apple');
    assert.equal(flashcards.cards[0]?.interval, 1);
    assert.equal(renameDeck(flashcards, 'd1', ''), null);
    assert.equal(editCard(flashcards, 'missing', { front: 'a', back: 'b' }), null);
  });

  it('removes a deck with its cards and puts both back', () => {
    const flashcards = deckWithCards(2);
    const removed = removeDeck(flashcards, 'd1');
    assert.ok(removed);
    assert.deepEqual(removed.flashcards, EMPTY_FLASHCARDS);
    assert.deepEqual(restoreDeck(removed.flashcards, removed.removed), flashcards);
  });

  it('removes a card and puts it back in its place', () => {
    const flashcards = deckWithCards(3);
    const removed = removeCard(flashcards, 'c1');
    assert.ok(removed);
    assert.deepEqual(
      removed.flashcards.cards.map((card) => card.id),
      ['c0', 'c2'],
    );
    assert.deepEqual(restoreCard(removed.flashcards, removed.removed), flashcards);
    const deckGone = removeDeck(removed.flashcards, 'd1')!.flashcards;
    assert.equal(restoreCard(deckGone, removed.removed), deckGone);
  });
});

describe('reviews', () => {
  it('spaces reviews further apart the better a card is remembered', () => {
    const goods: number[] = [];
    let interval = 0;
    for (let step = 0; step < 6; step += 1) {
      interval = nextInterval(interval, 'good');
      goods.push(interval);
    }
    assert.deepEqual(goods, [1, 3, 8, 20, 50, 125]);
    assert.equal(nextInterval(300, 'good'), MAX_INTERVAL);
    assert.equal(nextInterval(0, 'hard'), 1);
    assert.equal(nextInterval(10, 'hard'), 12);
    assert.equal(nextInterval(50, 'again'), 0);
  });

  it('moves a reviewed card to its next day, or keeps a forgotten one for today', () => {
    let flashcards = deckWithCards(2);
    flashcards = reviewCard(flashcards, 'c0', 'good', TODAY);
    flashcards = reviewCard(flashcards, 'c1', 'again', TODAY);
    assert.equal(flashcards.cards[0]?.due, '2026-12-11');
    assert.equal(flashcards.cards[0]?.reviews, 1);
    assert.equal(flashcards.cards[1]?.due, TODAY);
    assert.equal(flashcards.cards[1]?.reviews, 1);
  });

  it('asks the longest-waiting cards first, then new ones', () => {
    let flashcards = deckWithCards(3);
    flashcards = reviewCard(flashcards, 'c2', 'good', '2026-12-08'); // due on the 9th
    const due = dueCards(flashcards, TODAY);
    assert.deepEqual(
      due.map((card) => card.id),
      ['c2', 'c0', 'c1'],
    );
    assert.deepEqual(dueCards(flashcards, '2026-12-01'), []);
    assert.deepEqual(dueCards(flashcards, TODAY, 'other'), []);
  });

  it('sums a deck up: cards, due today and known', () => {
    let flashcards = deckWithCards(3);
    const known = { ...flashcards.cards[0]!, interval: 20, reviews: 4, due: '2026-12-30' };
    flashcards = { ...flashcards, cards: [known, ...flashcards.cards.slice(1)] };
    assert.equal(cardStage(known), 'known');
    assert.equal(cardStage(flashcards.cards[1]!), 'new');
    assert.deepEqual(deckSummaries(flashcards, TODAY), [
      { deck: flashcards.decks[0], total: 3, due: 2, known: 1 },
    ]);
  });
});
