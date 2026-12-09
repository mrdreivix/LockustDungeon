import { chronicleOf } from './achievements';
import { dungeonProgress, type DungeonState } from './dungeon';
import type { StudyEntry } from './history';
import type { Planner } from './planner';
import { STREAK_DAILY_MINIMUM } from './streak';
import {
  addDays,
  atLocalTime,
  dayKeyOf,
  HOUR,
  MINUTE,
  type DayKey,
  type EpochMs,
  type Millis,
} from './time';

/*
 * The player's level. It grows with experience points for almost everything that is real
 * progress in learning: study time, keeping the fire going day after day, sessions long enough
 * to get into the work, describing what was studied, plans ticked off in the calendar,
 * achievements and expeditions into the dungeons.
 *
 * Like the achievements, nothing about it is saved: it is read from the history, the calendar
 * and the dungeons, so nothing can be collected twice and a change of the rules never breaks a
 * save. The rules let only real study move the level: time counts in full only up to a sensible
 * amount a day, bonuses need sessions long enough to be real study, and the small extras have
 * daily limits — a forgotten stopwatch, a hundred one-minute sessions or ticking off empty tasks
 * hardly move it. There are no rewards for levels yet.
 */

// ----- the rules -----

/** Study time: a point for every minute… */
export const XP_PER_MINUTE = 1;
/** …in full up to 6 h a day, then half a point a minute up to 10 h; more in a day gives nothing. */
export const FULL_STUDY_PER_DAY: Millis = 6 * HOUR;
export const MAX_STUDY_PER_DAY: Millis = 10 * HOUR;

/** The fire: every further day of the streak adds 5% to the points for study time, up to +50%. */
export const STREAK_BONUS_STEP = 0.05;
export const STREAK_BONUS_MAX = 0.5;

/** A long session gets a bonus for staying with the work: the biggest one it reaches. */
export const FOCUS_BONUSES: readonly { readonly minMs: Millis; readonly xp: number }[] = [
  { minMs: 90 * MINUTE, xp: 30 },
  { minMs: 50 * MINUTE, xp: 20 },
  { minMs: 25 * MINUTE, xp: 10 },
];
export const FOCUS_BONUSES_PER_DAY = 6;

/** Saying what was studied, for a session of at least 10 minutes. */
export const NOTE_XP = 5;
export const NOTE_MIN_SESSION: Millis = 10 * MINUTE;
export const NOTES_PER_DAY = 8;

/** A task or a meeting ticked off in the calendar, written down by the end of its day. */
export const PLAN_XP = 5;
export const PLANS_PER_DAY = 5;

/** Every achievement earned. */
export const ACHIEVEMENT_XP = 50;

/** Every room explored in the dungeons, and more for opening the way to a new floor. */
export const ROOM_XP = 5;
export const NEW_FLOOR_XP = 20;

// ----- levels -----

/** Points a level needs, counted from the start: 0, 100, 300, 600, 1000… (each 100 more). */
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function levelForXp(xp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  return level;
}

/** Where the points put the player: the level, and the way to the next one. */
export interface LevelProgress {
  readonly xp: number;
  readonly level: number;
  /** Points at which the current level started… */
  readonly from: number;
  /** …and at which the next one starts. */
  readonly to: number;
}

export function levelProgress(xp: number): LevelProgress {
  const level = levelForXp(xp);
  return { xp, level, from: xpForLevel(level), to: xpForLevel(level + 1) };
}

// ----- where the points come from -----

export type XpSource =
  'study' | 'streak' | 'focus' | 'notes' | 'plans' | 'achievements' | 'dungeon';

export const XP_SOURCES: readonly XpSource[] = [
  'study',
  'streak',
  'focus',
  'notes',
  'plans',
  'achievements',
  'dungeon',
];

/** Points that came from one source at one moment. */
export interface XpGain {
  readonly at: EpochMs;
  readonly source: XpSource;
  readonly xp: number;
}

/** What the level is read from: the saved history, calendar and dungeons. */
export interface LevelSources {
  readonly history: readonly StudyEntry[];
  readonly planner: Planner;
  readonly dungeon: DungeonState;
}

/** How a further minute of study counts today: in full, at half, or not any more. */
export type StudyRate = 'full' | 'half' | 'none';

export interface PlayerLevel extends LevelProgress {
  readonly bySource: Readonly<Record<XpSource, number>>;
  /** When each level from 2 up was reached, in order. */
  readonly reached: readonly { readonly level: number; readonly at: EpochMs }[];
  readonly today: {
    /** Points earned today so far. */
    readonly xp: number;
    /** Study time of today's sessions. */
    readonly studiedMs: Millis;
    readonly rate: StudyRate;
  };
}

/** Every point the player has earned, in the order it came. */
export function xpGains(sources: LevelSources, today: DayKey): XpGain[] {
  const gains = [
    ...studyGains(sources.history),
    ...planGains(sources.planner, today),
    ...[...chronicleOf(sources.history).earnedAt.values()].map((at): XpGain => ({
      at,
      source: 'achievements',
      xp: ACHIEVEMENT_XP,
    })),
    ...dungeonProgress(sources.dungeon).steps.flatMap((step): XpGain[] => [
      { at: step.at, source: 'dungeon', xp: ROOM_XP },
      ...(step.opened === null
        ? []
        : [{ at: step.at, source: 'dungeon' as const, xp: NEW_FLOOR_XP }]),
    ]),
  ];
  return gains.filter((gain) => gain.xp > 0).sort((a, b) => a.at - b.at);
}

/** The player's level, read from the history, the calendar and the dungeons. */
export function playerLevel(sources: LevelSources, today: DayKey): PlayerLevel {
  const bySource = Object.fromEntries(XP_SOURCES.map((source) => [source, 0])) as Record<
    XpSource,
    number
  >;
  const reached: { level: number; at: EpochMs }[] = [];
  let xp = 0;
  let level = 1;
  let todayXp = 0;
  for (const gain of xpGains(sources, today)) {
    xp += gain.xp;
    bySource[gain.source] += gain.xp;
    if (dayKeyOf(gain.at) === today) todayXp += gain.xp;
    while (xpForLevel(level + 1) <= xp) {
      level++;
      reached.push({ level, at: gain.at });
    }
  }
  const studiedMs = sources.history
    .filter((entry) => dayKeyOf(entry.endedAt) === today)
    .reduce((sum, entry) => sum + entry.durationMs, 0);
  return {
    ...levelProgress(xp),
    bySource,
    reached,
    today: { xp: todayXp, studiedMs, rate: studyRate(studiedMs) },
  };
}

export function studyRate(studiedToday: Millis): StudyRate {
  if (studiedToday < FULL_STUDY_PER_DAY) return 'full';
  return studiedToday < MAX_STUDY_PER_DAY ? 'half' : 'none';
}

/** The extra share the streak adds on its `run`-th day in a row (0 on a day that breaks it). */
export function streakBonus(run: number): number {
  return run < 1 ? 0 : Math.min(STREAK_BONUS_MAX, STREAK_BONUS_STEP * (run - 1));
}

/** The focus bonus of a session this long: the biggest one it reaches, or none. */
export function focusBonus(durationMs: Millis): number {
  return FOCUS_BONUSES.find((bonus) => durationMs >= bonus.minMs)?.xp ?? 0;
}

/**
 * Study time, the streak, focus and notes, session by session in the order they ended. A session
 * belongs to the day it ended, as for the fireplace.
 */
function studyGains(history: readonly StudyEntry[]): XpGain[] {
  const sessions = [...history].sort((a, b) => a.endedAt - b.endedAt);

  // the streak: how many days in a row (with enough study) end with each day
  const studied = new Map<DayKey, Millis>();
  for (const session of sessions) {
    const day = dayKeyOf(session.endedAt);
    studied.set(day, (studied.get(day) ?? 0) + session.durationMs);
  }
  const runs = new Map<DayKey, number>();
  for (const day of [...studied.keys()].sort()) {
    const counts = (studied.get(day) ?? 0) >= STREAK_DAILY_MINIMUM;
    runs.set(day, counts ? (runs.get(addDays(day, -1)) ?? 0) + 1 : 0);
  }

  const days = new Map<DayKey, { studied: Millis; focus: number; notes: number }>();
  const gains: XpGain[] = [];
  for (const session of sessions) {
    const day = dayKeyOf(session.endedAt);
    const soFar = days.get(day) ?? { studied: 0, focus: 0, notes: 0 };
    const at = session.endedAt;
    const length = Math.max(0, session.durationMs);

    // time: in full up to the daily limit, then at half up to the most a day can count
    const before = soFar.studied;
    const after = before + length;
    const full = Math.max(0, Math.min(after, FULL_STUDY_PER_DAY) - before);
    const half = Math.max(
      0,
      Math.min(after, MAX_STUDY_PER_DAY) - Math.max(before, FULL_STUDY_PER_DAY),
    );
    const points = ((full + half / 2) / MINUTE) * XP_PER_MINUTE;
    gains.push({ at, source: 'study', xp: Math.round(points) });
    gains.push({ at, source: 'streak', xp: Math.round(points * streakBonus(runs.get(day) ?? 0)) });

    const focus = focusBonus(length);
    if (focus > 0 && soFar.focus < FOCUS_BONUSES_PER_DAY) {
      gains.push({ at, source: 'focus', xp: focus });
      soFar.focus++;
    }
    if (session.description !== '' && length >= NOTE_MIN_SESSION && soFar.notes < NOTES_PER_DAY) {
      gains.push({ at, source: 'notes', xp: NOTE_XP });
      soFar.notes++;
    }
    soFar.studied = after;
    days.set(day, soFar);
  }
  return gains;
}

/**
 * Plans ticked off: only for days that have come, only what was written down by the end of its
 * day (not afterwards, to collect points), and at most a few a day. The calendar keeps no time
 * of the tick, so the points count at the end of the plan's day.
 */
function planGains(planner: Planner, today: DayKey): XpGain[] {
  const perDay = new Map<DayKey, number>();
  const gains: XpGain[] = [];
  for (const item of [...planner.items].sort((a, b) => a.createdAt - b.createdAt)) {
    if (!item.done || item.day > today) continue;
    if (item.createdAt >= atLocalTime(addDays(item.day, 1), 0)) continue;
    const count = perDay.get(item.day) ?? 0;
    if (count >= PLANS_PER_DAY) continue;
    perDay.set(item.day, count + 1);
    gains.push({ at: atLocalTime(item.day, 23, 59), source: 'plans', xp: PLAN_XP });
  }
  return gains;
}
