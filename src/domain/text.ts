/*
 * Tidying what the player types, so the pages of the book and the calendar stay neat and the
 * save stays small.
 */

/** One line of text: whitespace collapsed to single spaces, trimmed, cut to `maxLength`. */
export function normalizeLine(text: string, maxLength: number): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, maxLength).trim();
}

/**
 * Text that may have several lines (a note, the back of a flashcard): spaces collapsed within
 * lines, at most one empty line in a row, trimmed, cut to `maxLength`.
 */
export function normalizeText(text: string, maxLength: number): string {
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength)
    .trim();
}

/** Lines of a list typed one item per line (topics of a project): tidied, empty ones skipped. */
export function splitLines(text: string, maxLength: number): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => normalizeLine(line, maxLength))
    .filter((line) => line !== '');
}

/**
 * Text folded for searching: lower case, without Polish (and other) diacritics, so "zolw"
 * finds "Żółw".
 */
export function foldForSearch(text: string): string {
  return text.toLocaleLowerCase('pl').replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');
}
