/** A duration in milliseconds. */
export type Millis = number;
/** A point in time: Unix epoch in milliseconds. */
export type EpochMs = number;
/** A local calendar day written as `YYYY-MM-DD`. */
export type DayKey = string;

export const SECOND: Millis = 1000;
export const MINUTE: Millis = 60 * SECOND;
export const HOUR: Millis = 60 * MINUTE;

/**
 * Source of the current time. Everything that needs "now" gets a clock injected,
 * so the rules can be tested (and time can be faked) without touching `Date`.
 */
export interface Clock {
  now(): EpochMs;
}

export const systemClock: Clock = { now: () => Date.now() };

/** What a wall clock shows at a moment: local hours (0–23), minutes and seconds. */
export interface ClockFace {
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
}

/** The local time of a moment, for clocks drawn in the game (the player's time zone). */
export function clockFaceAt(time: EpochMs): ClockFace {
  const date = new Date(time);
  return { hours: date.getHours(), minutes: date.getMinutes(), seconds: date.getSeconds() };
}

/** Stopwatch text: `07:05` below an hour, `1:07:05` above. Negative values show as zero. */
export function formatStopwatch(duration: Millis): string {
  const totalSeconds = Math.max(0, Math.floor(duration / SECOND));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mmss = `${pad2(minutes)}:${pad2(seconds)}`;
  return hours > 0 ? `${hours}:${mmss}` : mmss;
}

/** The local calendar day of a moment (the player's time zone decides what "today" is). */
export function dayKeyOf(time: EpochMs): DayKey {
  const date = new Date(time);
  return toDayKey(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** Moves a day forwards or backwards; month and year boundaries are handled by `Date`. */
export function addDays(day: DayKey, amount: number): DayKey {
  const [year, month, date] = parseDayKey(day);
  const shifted = new Date(year, month - 1, date + amount);
  return toDayKey(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate());
}

/** A moment on the given local day, e.g. `atLocalTime('2026-12-05', 18)` for 18:00. */
export function atLocalTime(day: DayKey, hour: number, minute = 0): EpochMs {
  const [year, month, date] = parseDayKey(day);
  return new Date(year, month - 1, date, hour, minute).getTime();
}

/** Whole days from one day to another: 1 from today to tomorrow, −1 back to yesterday. */
export function daysBetween(from: DayKey, to: DayKey): number {
  const [fromYear, fromMonth, fromDate] = parseDayKey(from);
  const [toYear, toMonth, toDate] = parseDayKey(to);
  // counted in UTC, so a change to or from summer time does not shorten or lengthen a day
  const span = Date.UTC(toYear, toMonth - 1, toDate) - Date.UTC(fromYear, fromMonth - 1, fromDate);
  return Math.round(span / (24 * HOUR));
}

/** Day of the week: 0 = Sunday … 6 = Saturday (same as `Date#getDay`). */
export function weekdayOf(day: DayKey): number {
  const [year, month, date] = parseDayKey(day);
  return new Date(year, month - 1, date).getDay();
}

/** The day key of a local date (`month` 1–12). */
export function dayKeyFrom(year: number, month: number, date: number): DayKey {
  return toDayKey(year, month, date);
}

/** Year, month (1–12) and day of the month of a day key. */
export function dayKeyParts(day: DayKey): {
  readonly year: number;
  readonly month: number;
  readonly date: number;
} {
  const [year, month, date] = parseDayKey(day);
  return { year, month, date };
}

/** True for a real calendar day written as `YYYY-MM-DD` (no 31 April), e.g. from a save. */
export function isDayKey(value: unknown): value is DayKey {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, date] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < 1000) return false;
  const local = new Date(year, month - 1, date);
  return local.getFullYear() === year && local.getMonth() === month - 1 && local.getDate() === date;
}

function parseDayKey(day: DayKey): [number, number, number] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) throw new Error(`Invalid day key: "${day}"`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function toDayKey(year: number, month: number, date: number): DayKey {
  return `${year}-${pad2(month)}-${pad2(date)}`;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}
