import {
  addDays,
  clockFaceAt,
  dayKeyOf,
  MINUTE,
  weekdayOf,
  type DayKey,
  type EpochMs,
  type Millis,
} from '../domain/time';

/** Non-breaking space: keeps "29" and "min" on the same line, as Polish typography expects. */
export const NBSP = '\u00A0';

/** Polish noun forms: [1 punkt, 2 punkty, 5 punktów]. */
export type PluralForms = readonly [one: string, few: string, many: string];

export function pluralPl(count: number, forms: PluralForms): string {
  const n = Math.abs(Math.trunc(count));
  if (n === 1) return forms[0];
  const lastDigit = n % 10;
  const lastTwo = n % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return forms[1];
  return forms[2];
}

/** `countLabel(3, POINTS)` → "3 punkty" (joined with a non-breaking space). */
export function countLabel(count: number, forms: PluralForms): string {
  return `${count}${NBSP}${pluralPl(count, forms)}`;
}

/** A count of points the Polish way: "980", "1240", "12 345" (groups only from five digits). */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat('pl-PL').format(value);
}

/** Human duration for summaries: "25 min", "1 h 5 min", "2 h". */
export function formatDuration(duration: Millis): string {
  if (duration < MINUTE) return 'mniej niż minuta';
  const totalMinutes = Math.floor(duration / MINUTE);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const h = `${hours}${NBSP}h`;
  const min = `${minutes}${NBSP}min`;
  if (hours === 0) return min;
  return minutes === 0 ? h : `${h} ${min}`;
}

const WEEKDAYS_SHORT = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'] as const;

export function weekdayShort(day: DayKey): string {
  return WEEKDAYS_SHORT[weekdayOf(day)] ?? '';
}

const WEEKDAYS = [
  'Niedziela',
  'Poniedziałek',
  'Wtorek',
  'Środa',
  'Czwartek',
  'Piątek',
  'Sobota',
] as const;
/** Month names as they follow a day number: "6 grudnia". */
const MONTHS_OF = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
] as const;

function dayParts(day: DayKey): { year: number; month: number; date: number } {
  const [year = '0', month = '1', date = '1'] = day.split('-');
  return { year: Number(year), month: Number(month), date: Number(date) };
}

/** "6 grudnia 2026" — a date in a sentence. */
export function formatDate(time: EpochMs): string {
  const { year, month, date } = dayParts(dayKeyOf(time));
  return `${date}${NBSP}${MONTHS_OF[month - 1] ?? ''} ${year}`;
}

/**
 * A heading for one day of the history: "Dziś", "Wczoraj", "Środa, 2 grudnia"
 * (with the year when it is not this year's).
 */
export function formatDayHeading(day: DayKey, today: DayKey): string {
  if (day === today) return 'Dziś';
  if (day === addDays(today, -1)) return 'Wczoraj';
  const { year, month, date } = dayParts(day);
  const sameYear = year === dayParts(today).year;
  const name = `${WEEKDAYS[weekdayOf(day)] ?? ''}, ${date}${NBSP}${MONTHS_OF[month - 1] ?? ''}`;
  return sameYear ? name : `${name} ${year}`;
}

/** "14:05" — the time of day of a moment. */
export function formatClockTime(time: EpochMs): string {
  const { hours, minutes } = clockFaceAt(time);
  return `${hours}:${String(minutes).padStart(2, '0')}`;
}

/** Month names on a calendar page: "Grudzień". */
const MONTHS = [
  'Styczeń',
  'Luty',
  'Marzec',
  'Kwiecień',
  'Maj',
  'Czerwiec',
  'Lipiec',
  'Sierpień',
  'Wrzesień',
  'Październik',
  'Listopad',
  'Grudzień',
] as const;

/** "Grudzień" for 12. */
export function monthName(month: number): string {
  return MONTHS[month - 1] ?? '';
}

/**
 * A day as said in a sentence, for the calendar: "wtorek, 8 grudnia" — with the year when it is
 * not this year's ("środa, 6 stycznia 2027").
 */
export function formatCalendarDay(day: DayKey, today: DayKey): string {
  const { year, month, date } = dayParts(day);
  const weekday = (WEEKDAYS[weekdayOf(day)] ?? '').toLocaleLowerCase('pl');
  const name = `${weekday}, ${date}${NBSP}${MONTHS_OF[month - 1] ?? ''}`;
  return year === dayParts(today).year ? name : `${name} ${year}`;
}

/** Just the date, as after "na" or "do": "8 grudnia" (with the year when it is not this year's). */
export function formatCalendarDate(day: DayKey, today: DayKey): string {
  const { year, month, date } = dayParts(day);
  const name = `${date}${NBSP}${MONTHS_OF[month - 1] ?? ''}`;
  return year === dayParts(today).year ? name : `${name} ${year}`;
}

/** The same, starting a heading: "Wtorek, 8 grudnia". */
export function formatCalendarHeading(day: DayKey, today: DayKey): string {
  const text = formatCalendarDay(day, today);
  return text.charAt(0).toLocaleUpperCase('pl') + text.slice(1);
}

/** "10:00–11:30", or just "10:00" when there is no end hour. */
export function formatTimeRange(time: string, endTime: string | null): string {
  return endTime ? `${time}–${endTime}` : time;
}
