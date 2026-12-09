import { isDayKey, type DayKey, type EpochMs } from './time';

/*
 * The salon calendar: tasks and meetings the player writes on its pages, day by day, and ticks
 * off when they are done. It is a plain notebook — nothing here gives rewards.
 */

/** A task to do that day (homework, revision…) or a meeting with someone. */
export type PlanKind = 'task' | 'meeting';

export const PLAN_KINDS: readonly PlanKind[] = ['task', 'meeting'];

export interface PlanItem {
  readonly id: string;
  readonly day: DayKey;
  readonly kind: PlanKind;
  readonly title: string;
  /** The hour as `HH:MM`, or `null` when it is for the whole day. */
  readonly time: string | null;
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
}

export interface Planner {
  readonly items: readonly PlanItem[];
}

export const EMPTY_PLANNER: Planner = { items: [] };

export const PLAN_TITLE_MAX_LENGTH = 80;
/** Enough for years of plans, and the save stays small. */
export const PLAN_ITEMS_MAX = 1000;

/** How a day looks on the calendar page. */
export interface DayPlans {
  readonly tasks: number;
  readonly tasksDone: number;
  readonly meetings: number;
  readonly meetingsDone: number;
}

export const NO_PLANS: DayPlans = { tasks: 0, tasksDone: 0, meetings: 0, meetingsDone: 0 };

/** Collapses whitespace and limits the length, so titles stay tidy on the page. */
export function normalizePlanTitle(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, PLAN_TITLE_MAX_LENGTH);
}

export function isPlanKind(value: unknown): value is PlanKind {
  return value === 'task' || value === 'meeting';
}

/** An hour of the day written as `HH:MM` (what a time field gives). */
export function isPlanTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/**
 * Writes a task or a meeting into the calendar. `null` when there is nothing to write (an empty
 * title, a day or hour that does not exist) or the calendar is full.
 */
export function addPlan(
  planner: Planner,
  draft: PlanDraft,
  id: string,
  now: EpochMs,
): { readonly planner: Planner; readonly item: PlanItem } | null {
  const title = normalizePlanTitle(draft.title);
  if (
    title === '' ||
    !isDayKey(draft.day) ||
    !isPlanKind(draft.kind) ||
    (draft.time !== null && !isPlanTime(draft.time)) ||
    planner.items.length >= PLAN_ITEMS_MAX
  ) {
    return null;
  }
  const item: PlanItem = {
    id,
    day: draft.day,
    kind: draft.kind,
    title,
    time: draft.time,
    done: false,
    createdAt: now,
  };
  return { planner: { items: [...planner.items, item] }, item };
}

/** Ticks a task or a meeting off, or back on. */
export function togglePlan(planner: Planner, id: string): Planner {
  if (!planner.items.some((item) => item.id === id)) return planner;
  return {
    items: planner.items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)),
  };
}

/** Crosses a task or a meeting out; returns it too, so it can be put back. */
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
  let tasks = 0;
  let tasksDone = 0;
  let meetings = 0;
  let meetingsDone = 0;
  for (const item of items) {
    if (item.kind === 'task') {
      tasks += 1;
      if (item.done) tasksDone += 1;
    } else {
      meetings += 1;
      if (item.done) meetingsDone += 1;
    }
  }
  return { tasks, tasksDone, meetings, meetingsDone };
}

/** Things for the day that are not ticked off yet. */
export function openPlans(plans: DayPlans): number {
  return plans.tasks - plans.tasksDone + (plans.meetings - plans.meetingsDone);
}

function byListOrder(a: PlanItem, b: PlanItem): number {
  if (a.time !== b.time) {
    if (a.time === null) return -1;
    if (b.time === null) return 1;
    return a.time < b.time ? -1 : 1;
  }
  return a.createdAt - b.createdAt;
}
