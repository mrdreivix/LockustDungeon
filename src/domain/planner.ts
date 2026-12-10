import { normalizeLine } from './text';
import { daysBetween, isDayKey, type DayKey, type EpochMs } from './time';

/*
 * The salon calendar and the alchemist's book share these plans: tasks to do on a day, and
 * dates to remember — meetings, exams, tests and other events. The player writes them down and
 * ticks them off when they are done. Nothing here gives rewards (the level counts plans ticked
 * off, with its own rules).
 */

/** A task to do (homework, revision…), or a date to remember. */
export type PlanKind = 'task' | 'meeting' | 'exam' | 'test' | 'event';

export const PLAN_KINDS: readonly PlanKind[] = ['task', 'meeting', 'exam', 'test', 'event'];

/** The dates to remember — everything but tasks (the book's "Terminy"). */
export type DateKind = Exclude<PlanKind, 'task'>;

/** In the order the book offers them: what students most often need to remember first. */
export const DATE_KINDS: readonly DateKind[] = ['exam', 'test', 'meeting', 'event'];

/** How much a task matters; the book lists open tasks under these three headings. */
export type PlanPriority = 'high' | 'normal' | 'low';

/** From the most important down. */
export const PLAN_PRIORITIES: readonly PlanPriority[] = ['high', 'normal', 'low'];

export interface PlanItem {
  readonly id: string;
  readonly day: DayKey;
  readonly kind: PlanKind;
  readonly title: string;
  /** The hour as `HH:MM`, or `null` when it is for the whole day. */
  readonly time: string | null;
  /** When it ends (`HH:MM`, later than `time`), or `null` — only with a start hour. */
  readonly endTime: string | null;
  /** How much a task matters; other kinds are always `normal`. */
  readonly priority: PlanPriority;
  readonly done: boolean;
  /** When it was written down: keeps the order of things without an hour. */
  readonly createdAt: EpochMs;
}

/** What the player fills in; the game adds the rest. */
export interface PlanDraft {
  readonly day: DayKey;
  readonly kind: PlanKind;
  readonly title: string;
  readonly time: string | null;
  readonly endTime?: string | null;
  /** Only tasks keep it; `normal` when left out. */
  readonly priority?: PlanPriority;
}

export interface Planner {
  readonly items: readonly PlanItem[];
}

export const EMPTY_PLANNER: Planner = { items: [] };

export const PLAN_TITLE_MAX_LENGTH = 80;
/** Enough for years of plans, and the save stays small. */
export const PLAN_ITEMS_MAX = 1000;

/** How a day looks on the calendar page: how many plans of each kind, and how many are done. */
export interface DayPlans {
  readonly planned: Readonly<Record<PlanKind, number>>;
  readonly done: Readonly<Record<PlanKind, number>>;
}

const NONE: Readonly<Record<PlanKind, number>> = {
  task: 0,
  meeting: 0,
  exam: 0,
  test: 0,
  event: 0,
};

export const NO_PLANS: DayPlans = { planned: NONE, done: NONE };

/** Collapses whitespace and limits the length, so titles stay tidy on the page. */
export function normalizePlanTitle(text: string): string {
  return normalizeLine(text, PLAN_TITLE_MAX_LENGTH);
}

export function isPlanKind(value: unknown): value is PlanKind {
  return PLAN_KINDS.includes(value as PlanKind);
}

export function isDateKind(kind: PlanKind): kind is DateKind {
  return kind !== 'task';
}

export function isPlanPriority(value: unknown): value is PlanPriority {
  return PLAN_PRIORITIES.includes(value as PlanPriority);
}

/** An hour of the day written as `HH:MM` (what a time field gives). */
export function isPlanTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/** An end hour fits a plan when it comes after the start (and there is a start). */
export function isEndTimeFor(time: string | null, endTime: unknown): endTime is string {
  return time !== null && isPlanTime(endTime) && endTime > time;
}

/** The plan a draft describes, or `null` when there is nothing to write down. */
function fromDraft(draft: PlanDraft): Omit<PlanItem, 'id' | 'done' | 'createdAt'> | null {
  const title = normalizePlanTitle(draft.title);
  const endTime = draft.endTime ?? null;
  if (
    title === '' ||
    !isDayKey(draft.day) ||
    !isPlanKind(draft.kind) ||
    (draft.time !== null && !isPlanTime(draft.time)) ||
    (endTime !== null && !isEndTimeFor(draft.time, endTime))
  ) {
    return null;
  }
  const priority = draft.kind === 'task' && draft.priority ? draft.priority : 'normal';
  if (!isPlanPriority(priority)) return null;
  return { day: draft.day, kind: draft.kind, title, time: draft.time, endTime, priority };
}

/**
 * Writes a plan down. `null` when there is nothing to write (an empty title, a day or hour that
 * does not exist, an end before the start) or the calendar is full.
 */
export function addPlan(
  planner: Planner,
  draft: PlanDraft,
  id: string,
  now: EpochMs,
): { readonly planner: Planner; readonly item: PlanItem } | null {
  const plan = fromDraft(draft);
  if (!plan || planner.items.length >= PLAN_ITEMS_MAX) return null;
  const item: PlanItem = { id, ...plan, done: false, createdAt: now };
  return { planner: { items: [...planner.items, item] }, item };
}

/**
 * Rewrites a plan (a new title, day, hour, kind or importance); it stays ticked off or not.
 * `null` when the plan is gone or the draft has nothing to write.
 */
export function editPlan(planner: Planner, id: string, draft: PlanDraft): Planner | null {
  const plan = fromDraft(draft);
  if (!plan || !planner.items.some((item) => item.id === id)) return null;
  return { items: planner.items.map((item) => (item.id === id ? { ...item, ...plan } : item)) };
}

/** Ticks a plan off, or back on. */
export function togglePlan(planner: Planner, id: string): Planner {
  if (!planner.items.some((item) => item.id === id)) return planner;
  return {
    items: planner.items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
  };
}

/** Crosses a plan out; returns it too, so it can be put back. */
export function removePlan(
  planner: Planner,
  id: string,
): { readonly planner: Planner; readonly item: PlanItem } | null {
  const item = planner.items.find((candidate) => candidate.id === id);
  if (!item) return null;
  return { planner: { items: planner.items.filter((candidate) => candidate !== item) }, item };
}

/** Puts back something crossed out a moment ago (undo). */
export function restorePlan(planner: Planner, item: PlanItem): Planner {
  if (planner.items.some((candidate) => candidate.id === item.id)) return planner;
  if (planner.items.length >= PLAN_ITEMS_MAX) return planner;
  return { items: [...planner.items, item] };
}

/**
 * What is planned for each day, in the order it is listed: things for the whole day first (as
 * they were written down), then the rest by the hour.
 */
export function plansByDay(planner: Planner): ReadonlyMap<DayKey, readonly PlanItem[]> {
  const days = new Map<DayKey, PlanItem[]>();
  for (const item of planner.items) {
    const list = days.get(item.day);
    if (list) list.push(item);
    else days.set(item.day, [item]);
  }
  for (const list of days.values()) list.sort(byListOrder);
  return days;
}

export function plansOn(planner: Planner, day: DayKey): readonly PlanItem[] {
  return planner.items.filter((item) => item.day === day).sort(byListOrder);
}

export function dayPlans(items: readonly PlanItem[]): DayPlans {
  const planned = { ...NONE };
  const done = { ...NONE };
  for (const item of items) {
    planned[item.kind] += 1;
    if (item.done) done[item.kind] += 1;
  }
  return { planned, done };
}

/** Things for the day that are not ticked off yet. */
export function openPlans(plans: DayPlans): number {
  return PLAN_KINDS.reduce((open, kind) => open + plans.planned[kind] - plans.done[kind], 0);
}

/** Open tasks under the book's three headings, each the nearest first (overdue ones on top). */
export type TasksByPriority = Readonly<Record<PlanPriority, readonly PlanItem[]>>;

export function openTasksByPriority(planner: Planner): TasksByPriority {
  const groups: Record<PlanPriority, PlanItem[]> = { high: [], normal: [], low: [] };
  for (const item of planner.items) {
    if (item.kind === 'task' && !item.done) groups[item.priority].push(item);
  }
  for (const list of Object.values(groups)) list.sort(byDate);
  return groups;
}

/** Tasks already ticked off, the most recent day first. */
export function doneTasks(planner: Planner): readonly PlanItem[] {
  return planner.items
    .filter((item) => item.kind === 'task' && item.done)
    .sort((a, b) => byDate(b, a));
}

/**
 * The tasks of a day, for "today" in the book: the most important first, then as the calendar
 * lists them.
 */
export function tasksOn(planner: Planner, day: DayKey): readonly PlanItem[] {
  // the sort is stable, so things of the same importance keep the calendar's order
  return plansOn(planner, day)
    .filter((item) => item.kind === 'task')
    .sort((a, b) => PLAN_PRIORITIES.indexOf(a.priority) - PLAN_PRIORITIES.indexOf(b.priority));
}

/** Tasks from days gone by that were never ticked off, the oldest first. */
export function overdueTasks(planner: Planner, today: DayKey): readonly PlanItem[] {
  return planner.items
    .filter((item) => item.kind === 'task' && !item.done && item.day < today)
    .sort(byDate);
}

/** The dates to remember (not tasks) of one day, by the hour. */
export function datesOn(planner: Planner, day: DayKey): readonly PlanItem[] {
  return plansOn(planner, day).filter((item) => isDateKind(item.kind));
}

/** Dates to remember, split by when they are: the coming week, later on, and gone by. */
export interface DatesAhead {
  /** Today and the next six days, the nearest first. */
  readonly week: readonly PlanItem[];
  /** After that, the nearest first. */
  readonly later: readonly PlanItem[];
  /** Before today, the most recent first. */
  readonly past: readonly PlanItem[];
}

export const WEEK_AHEAD_DAYS = 7;

export function datesAhead(planner: Planner, today: DayKey): DatesAhead {
  const week: PlanItem[] = [];
  const later: PlanItem[] = [];
  const past: PlanItem[] = [];
  for (const item of planner.items) {
    if (!isDateKind(item.kind)) continue;
    const away = daysBetween(today, item.day);
    if (away < 0) past.push(item);
    else if (away < WEEK_AHEAD_DAYS) week.push(item);
    else later.push(item);
  }
  week.sort(byDate);
  later.sort(byDate);
  past.sort((a, b) => byDate(b, a));
  return { week, later, past };
}

/** The next dates to remember after today, the nearest first. */
export function upcomingDates(planner: Planner, today: DayKey, count: number): readonly PlanItem[] {
  return planner.items
    .filter((item) => isDateKind(item.kind) && item.day > today)
    .sort(byDate)
    .slice(0, count);
}

/** By day, then as a day's list is ordered. */
function byDate(a: PlanItem, b: PlanItem): number {
  if (a.day !== b.day) return a.day < b.day ? -1 : 1;
  return byListOrder(a, b);
}

function byListOrder(a: PlanItem, b: PlanItem): number {
  if (a.time !== b.time) {
    if (a.time === null) return -1;
    if (b.time === null) return 1;
    return a.time < b.time ? -1 : 1;
  }
  return a.createdAt - b.createdAt;
}
