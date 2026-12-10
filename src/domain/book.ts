import { cardsIn, EMPTY_FLASHCARDS, type Card, type Deck, type Flashcards } from './flashcards';
import { sortedNotes, type Note } from './notes';
import { isDateKind, type PlanItem, type Planner } from './planner';
import type { Project, Topic } from './projects';
import { foldForSearch } from './text';

/*
 * The alchemist's book on the salon shelf: the player's flashcards, notes and study projects.
 * Its task and date pages show the salon calendar's plans (they live in the planner).
 */

export interface Book {
  readonly flashcards: Flashcards;
  readonly notes: readonly Note[];
  readonly projects: readonly Project[];
}

export const EMPTY_BOOK: Book = { flashcards: EMPTY_FLASHCARDS, notes: [], projects: [] };

/** Something in the book that matches a search, and the page it is on. */
export type SearchHit =
  | { readonly page: 'tasks'; readonly item: PlanItem }
  | { readonly page: 'dates'; readonly item: PlanItem }
  | { readonly page: 'notes'; readonly note: Note }
  | { readonly page: 'flashcards'; readonly deck: Deck; readonly card: Card | null }
  | { readonly page: 'progress'; readonly project: Project; readonly topic: Topic | null };

/** Searches need at least this many letters, so a single one does not list the whole book. */
export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_HITS = 60;

/**
 * Everything in the book whose words contain the query — case and Polish letters do not
 * matter. Grouped by page in the book's order; within a page, as the page lists them.
 */
export function searchBook(planner: Planner, book: Book, query: string): readonly SearchHit[] {
  const needle = foldForSearch(query.trim());
  if (needle.length < SEARCH_MIN_LENGTH) return [];
  const has = (...texts: readonly string[]) =>
    texts.some((text) => foldForSearch(text).includes(needle));
  const hits: SearchHit[] = [];

  const plans = [...planner.items].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  for (const item of plans)
    if (item.kind === 'task' && has(item.title)) hits.push({ page: 'tasks', item });
  for (const item of plans)
    if (isDateKind(item.kind) && has(item.title)) hits.push({ page: 'dates', item });
  for (const note of sortedNotes(book.notes))
    if (has(note.text)) hits.push({ page: 'notes', note });
  for (const deck of book.flashcards.decks) {
    if (has(deck.name)) hits.push({ page: 'flashcards', deck, card: null });
    for (const card of cardsIn(book.flashcards, deck.id)) {
      if (has(card.front, card.back)) hits.push({ page: 'flashcards', deck, card });
    }
  }
  for (const project of book.projects) {
    if (has(project.name)) hits.push({ page: 'progress', project, topic: null });
    for (const topic of project.topics) {
      if (has(topic.title)) hits.push({ page: 'progress', project, topic });
    }
  }
  return hits.slice(0, SEARCH_MAX_HITS);
}
