import { dayKeyFrom, dayKeyParts, weekdayOf, type DayKey } from './time';

/** A month of the calendar; `month` is 1 (January) … 12 (December). */
export interface CalendarMonth {
  readonly year: number;
  readonly month: number;
}

/** One row of a calendar page, Monday to Sunday; `null` where the week runs out of the month. */
export type CalendarWeek = readonly (DayKey | null)[];

/** The month a day belongs to. */
export function monthOf(day: DayKey): CalendarMonth {
  const { year, month } = dayKeyParts(day);
  return { year, month };
}

/** Moves a month forwards or backwards, across years. */
export function addMonths(month: CalendarMonth, amount: number): CalendarMonth {
  const index = month.year * 12 + (month.month - 1) + amount;
  return { year: Math.floor(index / 12), month: (((index % 12) + 12) % 12) + 1 };
}

/** How many months lead from `from` to `to`: negative when `to` comes first. */
export function monthsBetween(from: CalendarMonth, to: CalendarMonth): number {
  return to.year * 12 + to.month - (from.year * 12 + from.month);
}

export function sameMonth(a: CalendarMonth, b: CalendarMonth): boolean {
  return a.year === b.year && a.month === b.month;
}

export function daysInMonth({ year, month }: CalendarMonth): number {
  return new Date(year, month, 0).getDate();
}

/** The day `date` (1 …) of the month. */
export function dayInMonth({ year, month }: CalendarMonth, date: number): DayKey {
  return dayKeyFrom(year, month, date);
}

/** Column of a day on a Polish calendar page: 0 = Monday … 6 = Sunday. */
export function weekColumn(day: DayKey): number {
  return (weekdayOf(day) + 6) % 7;
}

/** The month as a calendar page: its weeks, each from Monday to Sunday. */
export function monthWeeks(month: CalendarMonth): readonly CalendarWeek[] {
  const lead = weekColumn(dayInMonth(month, 1));
  const length = daysInMonth(month);
  const weeks: (DayKey | null)[][] = [];
  for (let cell = 0; cell < lead + length; cell += 7) {
    weeks.push(
      Array.from({ length: 7 }, (_, column) => {
        const date = cell + column - lead + 1;
        return date >= 1 && date <= length ? dayInMonth(month, date) : null;
      }),
    );
  }
  return weeks;
}

/**
 * The day a calendar keeps selected when its page turns by `amount` months: the same day of
 * the month, or the month's last day when it is shorter (31 January → 28 February).
 */
export function sameDayMonthsLater(day: DayKey, amount: number): DayKey {
  const { date } = dayKeyParts(day);
  const target = addMonths(monthOf(day), amount);
  return dayInMonth(target, Math.min(date, daysInMonth(target)));
}
