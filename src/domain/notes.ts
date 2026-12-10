import { normalizeText } from './text';
import type { EpochMs } from './time';

/*
 * Short notes in the alchemist's book: things to remember, on sticky notes of a few colours.
 * A pinned note stays on top; the one pinned last is the quick note on the book's first page.
 */

export type NoteColor = 'yellow' | 'pink' | 'green' | 'blue';

export const NOTE_COLORS: readonly NoteColor[] = ['yellow', 'pink', 'green', 'blue'];

export interface Note {
  readonly id: string;
  readonly text: string;
  readonly color: NoteColor;
  /** When it was pinned, or `null` when it is not. */
  readonly pinnedAt: EpochMs | null;
  readonly createdAt: EpochMs;
  readonly updatedAt: EpochMs;
}

export interface NoteDraft {
  readonly text: string;
  readonly color: NoteColor;
  readonly pinned: boolean;
}

export const NOTE_TEXT_MAX_LENGTH = 400;
export const NOTES_MAX = 500;

export function normalizeNoteText(text: string): string {
  return normalizeText(text, NOTE_TEXT_MAX_LENGTH);
}

export function isNoteColor(value: unknown): value is NoteColor {
  return NOTE_COLORS.includes(value as NoteColor);
}

export function addNote(
  notes: readonly Note[],
  draft: NoteDraft,
  id: string,
  now: EpochMs,
): { readonly notes: readonly Note[]; readonly note: Note } | null {
  const text = normalizeNoteText(draft.text);
  if (text === '' || !isNoteColor(draft.color) || notes.length >= NOTES_MAX) return null;
  const note: Note = {
    id,
    text,
    color: draft.color,
    pinnedAt: draft.pinned ? now : null,
    createdAt: now,
    updatedAt: now,
  };
  return { notes: [...notes, note], note };
}

/**
 * New words or colour for a note. A note that stays pinned keeps its place among the pinned
 * ones. `null` when the note is gone or the text empty.
 */
export function editNote(
  notes: readonly Note[],
  id: string,
  draft: NoteDraft,
  now: EpochMs,
): readonly Note[] | null {
  const text = normalizeNoteText(draft.text);
  if (text === '' || !isNoteColor(draft.color) || !notes.some((note) => note.id === id)) {
    return null;
  }
  return notes.map((note) => {
    if (note.id !== id) return note;
    const pinnedAt = draft.pinned ? (note.pinnedAt ?? now) : null;
    return { ...note, text, color: draft.color, pinnedAt, updatedAt: now };
  });
}

export function toggleNotePin(notes: readonly Note[], id: string, now: EpochMs): readonly Note[] {
  if (!notes.some((note) => note.id === id)) return notes;
  return notes.map((note) =>
    note.id === id ? { ...note, pinnedAt: note.pinnedAt === null ? now : null } : note,
  );
}

export interface RemovedNote {
  readonly note: Note;
  readonly index: number;
}

export function removeNote(
  notes: readonly Note[],
  id: string,
): { readonly notes: readonly Note[]; readonly removed: RemovedNote } | null {
  const index = notes.findIndex((note) => note.id === id);
  const note = notes[index];
  if (!note) return null;
  return { notes: notes.filter((candidate) => candidate !== note), removed: { note, index } };
}

/** Puts a note back where it was (undo). */
export function restoreNote(notes: readonly Note[], removed: RemovedNote): readonly Note[] {
  if (notes.some((note) => note.id === removed.note.id) || notes.length >= NOTES_MAX) return notes;
  const restored = [...notes];
  restored.splice(Math.min(removed.index, restored.length), 0, removed.note);
  return restored;
}

/** As the notes lie in the book: pinned ones first (the latest pin on top), then the freshest. */
export function sortedNotes(notes: readonly Note[]): readonly Note[] {
  return [...notes].sort((a, b) => {
    if ((a.pinnedAt === null) !== (b.pinnedAt === null)) return a.pinnedAt === null ? 1 : -1;
    if (a.pinnedAt !== null && b.pinnedAt !== null && a.pinnedAt !== b.pinnedAt) {
      return b.pinnedAt - a.pinnedAt;
    }
    return b.updatedAt - a.updatedAt;
  });
}

/** The note pinned last: the quick note on the book's first page. */
export function quickNote(notes: readonly Note[]): Note | null {
  let latest: Note | null = null;
  for (const note of notes) {
    if (note.pinnedAt !== null && (latest === null || note.pinnedAt > (latest.pinnedAt ?? 0))) {
      latest = note;
    }
  }
  return latest;
}
