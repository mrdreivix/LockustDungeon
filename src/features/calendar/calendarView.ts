import { monthWeeks, weekColumn, type CalendarMonth } from '../../domain/month';
import {
  dayPlans,
  NO_PLANS,
  type DayPlans,
  type PlanItem,
  type PlanKind,
} from '../../domain/planner';
import { dayKeyParts, type DayKey } from '../../domain/time';

/**
 * Under a day's number: a star for tasks (a cup once all are done), a cat for meetings, and one
 * more mark for the weightiest other date of the day — an exam, else a test, else an event.
 */
export interface DayMark {
  readonly kind: PlanKind;
  /** Everything this mark stands for is ticked off. */
  readonly done: boolean;
}

/** The other dates, the weightiest first: one mark stands for all of them. */
const EVENT_MARKS = ['exam', 'test', 'event'] as const;

export interface CalendarDay {
  readonly day: DayKey;
  readonly date: number;
  /** 0 = Monday … 6 = Sunday. */
  readonly column: number;
  readonly isToday: boolean;
  readonly isPast: boolean;
  readonly items: readonly PlanItem[];
  readonly plans: DayPlans;
  readonly marks: readonly DayMark[];
}

export interface CalendarPage {
  readonly month: CalendarMonth;
  /** Always six rows, so every page is the same size (empty cells are `null`). */
  readonly weeks: readonly (readonly (CalendarDay | null)[])[];
}

export const PAGE_ROWS = 6;
const NOTHING: readonly PlanItem[] = [];

/** One page of the calendar: the month's days with what is planned on each. */
export function calendarPage(
  month: CalendarMonth,
  byDay: ReadonlyMap<DayKey, readonly PlanItem[]>,
  today: DayKey,
): CalendarPage {
  const weeks = monthWeeks(month).map((week) =>
    week.map((day): CalendarDay | null => {
      if (day === null) return null;
      const items = byDay.get(day) ?? NOTHING;
      const plans = items.length > 0 ? dayPlans(items) : NO_PLANS;
      return {
        day,
        date: dayKeyParts(day).date,
        column: weekColumn(day),
        isToday: day === today,
        isPast: day < today,
        items,
        plans,
        marks: dayMarks(plans),
      };
    }),
  );
  while (weeks.length < PAGE_ROWS) weeks.push(Array.from({ length: 7 }, () => null));
  return { month, weeks };
}

export function dayMarks({ planned, done }: DayPlans): readonly DayMark[] {
  const marks: DayMark[] = [];
  if (planned.task > 0) marks.push({ kind: 'task', done: done.task === planned.task });
  if (planned.meeting > 0) marks.push({ kind: 'meeting', done: done.meeting === planned.meeting });
  const main = EVENT_MARKS.find((kind) => planned[kind] > 0);
  if (main) {
    const allDone = EVENT_MARKS.every((kind) => done[kind] === planned[kind]);
    marks.push({ kind: main, done: allDone });
  }
  return marks;
}

/** Which way a page turns to show `to`: forwards (1), backwards (-1) or not at all (0). */
export function turnDirection(from: CalendarMonth, to: CalendarMonth): -1 | 0 | 1 {
  const a = from.year * 12 + from.month;
  const b = to.year * 12 + to.month;
  return a === b ? 0 : b > a ? 1 : -1;
}

export type KeyStep = { readonly days: number } | { readonly months: number };

/**
 * Where a key moves the selection in the grid (`column`: the selected day's, 0 = Monday): a day
 * left or right, a week up or down, the week's start or end with Home/End, a month with Page
 * Up/Down. `null` for other keys.
 */
export function keyboardStep(key: string, column: number): KeyStep | null {
  switch (key) {
    case 'ArrowLeft':
      return { days: -1 };
    case 'ArrowRight':
      return { days: 1 };
    case 'ArrowUp':
      return { days: -7 };
    case 'ArrowDown':
      return { days: 7 };
    case 'Home':
      return { days: -column };
    case 'End':
      return { days: 6 - column };
    case 'PageUp':
      return { months: -1 };
    case 'PageDown':
      return { months: 1 };
    default:
      return null;
  }
}
