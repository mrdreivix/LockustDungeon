import { createContext, useContext, useSyncExternalStore } from 'react';
import type { DateKind } from '../../domain/planner';
import type { DayKey } from '../../domain/time';

/** The chapters of the alchemist's book, in the order of their bookmarks. */
export type BookTab = 'today' | 'flashcards' | 'tasks' | 'notes' | 'dates' | 'progress';

export const BOOK_TABS: readonly BookTab[] = [
  'today',
  'flashcards',
  'tasks',
  'notes',
  'dates',
  'progress',
];

/**
 * What a chapter is asked to do as it opens: start writing something new, show one thing
 * (found by the search or picked on the first page), open a deck or a project, or start a
 * flashcards review.
 */
export type PageRequest =
  | {
      readonly kind: 'add';
      /** For dates: which kind to start with. */
      readonly dateKind?: DateKind;
      /** For notes: pinned from the start. */
      readonly pinned?: boolean;
      /** For flashcards: a new card (into the newest deck) rather than a new deck. */
      readonly card?: boolean;
    }
  | { readonly kind: 'show'; readonly id: string }
  | { readonly kind: 'open'; readonly id: string; readonly show?: string }
  | { readonly kind: 'review'; readonly deckId: string | null };

/** A request with a number, so asking for the same thing twice still counts. */
export type BookRequest = PageRequest & { readonly nonce: number };

/** What every chapter page gets from the book. */
export interface ChapterProps {
  /** What the page is asked to do as it opens, if anything. */
  readonly request: BookRequest | null;
  /** Which spread of the book this is, for the page numbers. */
  readonly pageNumber: number;
}

export interface BookNavigation {
  readonly today: DayKey;
  /** Turns to a chapter, optionally asking it to do something. */
  go(tab: BookTab, request?: PageRequest): void;
  /** Shows "removed … — undo" for a while; `restore` puts the thing back. */
  offerUndo(message: string, restore: () => void, fromKeyboard: boolean): void;
}

export const BookContext = createContext<BookNavigation | null>(null);

export function useBook(): BookNavigation {
  const book = useContext(BookContext);
  if (!book) throw new Error('useBook() must be used inside the alchemist’s book');
  return book;
}

/** The width from which the book lies open on two pages instead of one. */
export const WIDE_BOOK_QUERY = '(min-width: 860px)';

function subscribeWide(onChange: () => void): () => void {
  const query = window.matchMedia(WIDE_BOOK_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** True while the book shows two pages side by side (the screen is wide enough). */
export function useWideBook(): boolean {
  return useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_BOOK_QUERY).matches,
    () => false,
  );
}
