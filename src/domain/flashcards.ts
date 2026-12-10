import { normalizeLine, normalizeText } from './text';
import { addDays, type DayKey, type EpochMs } from './time';

/*
 * Flashcards in the alchemist's book: a question on the front, the answer on the back, kept in
 * decks. A card comes back for review after longer and longer breaks the better it is
 * remembered (spaced repetition), so the player sees it again just before it would slip away.
 */

export interface Deck {
  readonly id: string;
  readonly name: string;
  readonly createdAt: EpochMs;
}

export interface Card {
  readonly id: string;
  readonly deckId: string;
  readonly front: string;
  readonly back: string;
  /** The day the card comes back for review (a new card: the day it was written). */
  readonly due: DayKey;
  /** Days from the last review to `due`; 0 for a new card or one that was forgotten. */
  readonly interval: number;
  /** How many times the card has been answered. */
  readonly reviews: number;
  readonly createdAt: EpochMs;
}

export interface Flashcards {
  readonly decks: readonly Deck[];
  readonly cards: readonly Card[];
}

export const EMPTY_FLASHCARDS: Flashcards = { decks: [], cards: [] };

export const DECK_NAME_MAX_LENGTH = 40;
export const CARD_SIDE_MAX_LENGTH = 300;
export const DECKS_MAX = 100;
export const CARDS_MAX = 3000;
/** The longest break between reviews, in days. */
export const MAX_INTERVAL = 365;
/** A card that waits this many days or more between reviews counts as known. */
export const KNOWN_INTERVAL = 7;

/** How well the player remembered the answer. */
export type Recall = 'again' | 'hard' | 'good';

export const RECALLS: readonly Recall[] = ['again', 'hard', 'good'];

export interface CardDraft {
  readonly front: string;
  readonly back: string;
}

export function normalizeDeckName(text: string): string {
  return normalizeLine(text, DECK_NAME_MAX_LENGTH);
}

export function normalizeCardSide(text: string): string {
  return normalizeText(text, CARD_SIDE_MAX_LENGTH);
}

/**
 * Days until the card comes back: forgotten — today, once more; hard — a little longer than
 * last time; remembered — two and a half times longer (1, 3, 8, 20, 50… days).
 */
export function nextInterval(interval: number, recall: Recall): number {
  switch (recall) {
    case 'again':
      return 0;
    case 'hard':
      return Math.min(MAX_INTERVAL, Math.max(1, Math.round(interval * 1.2)));
    case 'good':
      return Math.min(MAX_INTERVAL, Math.max(interval + 1, Math.round(interval * 2.5)));
  }
}

export function addDeck(
  flashcards: Flashcards,
  name: string,
  id: string,
  now: EpochMs,
): { readonly flashcards: Flashcards; readonly deck: Deck } | null {
  const tidy = normalizeDeckName(name);
  if (tidy === '' || flashcards.decks.length >= DECKS_MAX) return null;
  const deck: Deck = { id, name: tidy, createdAt: now };
  return { flashcards: { ...flashcards, decks: [...flashcards.decks, deck] }, deck };
}

/** `null` when the deck is gone or the name is empty. */
export function renameDeck(flashcards: Flashcards, id: string, name: string): Flashcards | null {
  const tidy = normalizeDeckName(name);
  if (tidy === '' || !flashcards.decks.some((deck) => deck.id === id)) return null;
  return {
    ...flashcards,
    decks: flashcards.decks.map((deck) => (deck.id === id ? { ...deck, name: tidy } : deck)),
  };
}

/** A deck taken out of the book with its cards, ready to be put back. */
export interface RemovedDeck {
  readonly deck: Deck;
  readonly cards: readonly Card[];
  readonly index: number;
}

export function removeDeck(
  flashcards: Flashcards,
  id: string,
): { readonly flashcards: Flashcards; readonly removed: RemovedDeck } | null {
  const index = flashcards.decks.findIndex((deck) => deck.id === id);
  const deck = flashcards.decks[index];
  if (!deck) return null;
  return {
    flashcards: {
      decks: flashcards.decks.filter((candidate) => candidate !== deck),
      cards: flashcards.cards.filter((card) => card.deckId !== id),
    },
    removed: { deck, cards: flashcards.cards.filter((card) => card.deckId === id), index },
  };
}

/** Puts a deck back where it was, with its cards (undo). */
export function restoreDeck(flashcards: Flashcards, removed: RemovedDeck): Flashcards {
  if (flashcards.decks.some((deck) => deck.id === removed.deck.id)) return flashcards;
  if (flashcards.decks.length >= DECKS_MAX) return flashcards;
  const taken = new Set(flashcards.cards.map((card) => card.id));
  const cards = removed.cards.filter((card) => !taken.has(card.id));
  if (flashcards.cards.length + cards.length > CARDS_MAX) return flashcards;
  const decks = [...flashcards.decks];
  decks.splice(Math.min(removed.index, decks.length), 0, removed.deck);
  return { decks, cards: [...flashcards.cards, ...cards] };
}

/** A new card waits for its first review from the day it is written. */
export function addCard(
  flashcards: Flashcards,
  deckId: string,
  draft: CardDraft,
  id: string,
  now: EpochMs,
  today: DayKey,
): { readonly flashcards: Flashcards; readonly card: Card } | null {
  const front = normalizeCardSide(draft.front);
  const back = normalizeCardSide(draft.back);
  if (
    front === '' ||
    back === '' ||
    !flashcards.decks.some((deck) => deck.id === deckId) ||
    flashcards.cards.length >= CARDS_MAX
  ) {
    return null;
  }
  const card: Card = {
    id,
    deckId,
    front,
    back,
    due: today,
    interval: 0,
    reviews: 0,
    createdAt: now,
  };
  return { flashcards: { ...flashcards, cards: [...flashcards.cards, card] }, card };
}

/** New words on a card; how well it is known stays. `null` when the card is gone or a side empty. */
export function editCard(flashcards: Flashcards, id: string, draft: CardDraft): Flashcards | null {
  const front = normalizeCardSide(draft.front);
  const back = normalizeCardSide(draft.back);
  if (front === '' || back === '' || !flashcards.cards.some((card) => card.id === id)) return null;
  return {
    ...flashcards,
    cards: flashcards.cards.map((card) => (card.id === id ? { ...card, front, back } : card)),
  };
}

export interface RemovedCard {
  readonly card: Card;
  readonly index: number;
}

export function removeCard(
  flashcards: Flashcards,
  id: string,
): { readonly flashcards: Flashcards; readonly removed: RemovedCard } | null {
  const index = flashcards.cards.findIndex((card) => card.id === id);
  const card = flashcards.cards[index];
  if (!card) return null;
  return {
    flashcards: {
      ...flashcards,
      cards: flashcards.cards.filter((candidate) => candidate !== card),
    },
    removed: { card, index },
  };
}

/** Puts a card back where it was — unless its deck is gone meanwhile (undo). */
export function restoreCard(flashcards: Flashcards, removed: RemovedCard): Flashcards {
  const { card } = removed;
  if (
    flashcards.cards.some((candidate) => candidate.id === card.id) ||
    !flashcards.decks.some((deck) => deck.id === card.deckId) ||
    flashcards.cards.length >= CARDS_MAX
  ) {
    return flashcards;
  }
  const cards = [...flashcards.cards];
  cards.splice(Math.min(removed.index, cards.length), 0, card);
  return { ...flashcards, cards };
}

/** The player answered a card: it comes back after a break that fits how well it went. */
export function reviewCard(
  flashcards: Flashcards,
  id: string,
  recall: Recall,
  today: DayKey,
): Flashcards {
  if (!flashcards.cards.some((card) => card.id === id)) return flashcards;
  return {
    ...flashcards,
    cards: flashcards.cards.map((card) => {
      if (card.id !== id) return card;
      const interval = nextInterval(card.interval, recall);
      return { ...card, interval, due: addDays(today, interval), reviews: card.reviews + 1 };
    }),
  };
}

/**
 * Cards to review today (all decks, or one): those waiting longest first, then new ones in the
 * order they were written.
 */
export function dueCards(
  flashcards: Flashcards,
  today: DayKey,
  deckId: string | null = null,
): readonly Card[] {
  return flashcards.cards
    .filter((card) => card.due <= today && (deckId === null || card.deckId === deckId))
    .sort((a, b) => {
      const aNew = a.reviews === 0;
      const bNew = b.reviews === 0;
      if (aNew !== bNew) return aNew ? 1 : -1;
      if (!aNew && a.due !== b.due) return a.due < b.due ? -1 : 1;
      return a.createdAt - b.createdAt;
    });
}

export function cardsIn(flashcards: Flashcards, deckId: string): readonly Card[] {
  return flashcards.cards.filter((card) => card.deckId === deckId);
}

export type CardStage = 'new' | 'learning' | 'known';

export function cardStage(card: Card): CardStage {
  if (card.reviews === 0) return 'new';
  return card.interval >= KNOWN_INTERVAL ? 'known' : 'learning';
}

/** A deck at a glance: how many cards, how many to review today, how many known already. */
export interface DeckSummary {
  readonly deck: Deck;
  readonly total: number;
  readonly due: number;
  readonly known: number;
}

export function deckSummaries(flashcards: Flashcards, today: DayKey): readonly DeckSummary[] {
  const counts = new Map(flashcards.decks.map((deck) => [deck.id, { total: 0, due: 0, known: 0 }]));
  for (const card of flashcards.cards) {
    const count = counts.get(card.deckId);
    if (!count) continue;
    count.total += 1;
    if (card.due <= today) count.due += 1;
    if (cardStage(card) === 'known') count.known += 1;
  }
  return flashcards.decks.map((deck) => ({
    deck,
    ...(counts.get(deck.id) ?? { total: 0, due: 0, known: 0 }),
  }));
}
