import type { StudyEntry } from './history';
import { newlyUnlockedRooms, ROOMS, type RoomId } from './house';
import { rewardsBetween, type Rewards } from './rewards';
import { STREAK_DAILY_MINIMUM } from './streak';
import {
  addDays,
  clockFaceAt,
  dayKeyOf,
  HOUR,
  MINUTE,
  weekdayOf,
  type DayKey,
  type EpochMs,
  type Millis,
} from './time';

/*
 * Achievements are earned by studying. Nothing about them is saved: they are read from the
 * study history, session by session in the order they ended, so the Chronicle also knows
 * when each one was reached and what every session brought (achievements, rooms, rewards).
 */

export type AchievementGroup = 'start' | 'time' | 'sessions' | 'focus' | 'streak' | 'special';

export type AchievementId =
  | 'firstSpark'
  | 'firstKey'
  | 'allRooms'
  | 'hour1'
  | 'hours5'
  | 'hours10'
  | 'hours25'
  | 'hours50'
  | 'hours100'
  | 'sessions10'
  | 'sessions50'
  | 'sessions100'
  | 'focus25'
  | 'focus60'
  | 'focus120'
  | 'streak3'
  | 'streak7'
  | 'streak30'
  | 'nightOwl'
  | 'earlyBird'
  | 'weekend'
  | 'diary'
  | 'topics';

/** A time of the week some achievements ask for. */
export type Moment = 'night' | 'morning' | 'weekend';

/** What an achievement asks for, measured on the study history. */
export type Goal =
  | { readonly kind: 'totalStudy'; readonly ms: Millis }
  | { readonly kind: 'sessions'; readonly count: number }
  | { readonly kind: 'longestSession'; readonly ms: Millis }
  | { readonly kind: 'streak'; readonly days: number }
  | { readonly kind: 'described'; readonly count: number }
  | { readonly kind: 'topics'; readonly count: number }
  | { readonly kind: 'moment'; readonly moment: Moment };

export interface AchievementDefinition {
  readonly id: AchievementId;
  readonly group: AchievementGroup;
  readonly goal: Goal;
}

/** Study time after which every room of the house is open. */
const ALL_ROOMS_MS: Millis = Math.max(
  ...ROOMS.filter((room) => room.implemented).map((room) => room.unlock?.minMs ?? 0),
);

/** Every achievement, grouped and in the order the Chronicle lists them. */
export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  { id: 'firstSpark', group: 'start', goal: { kind: 'sessions', count: 1 } },
  { id: 'firstKey', group: 'start', goal: { kind: 'totalStudy', ms: 30 * MINUTE } },
  { id: 'allRooms', group: 'start', goal: { kind: 'totalStudy', ms: ALL_ROOMS_MS } },
  { id: 'hour1', group: 'time', goal: { kind: 'totalStudy', ms: HOUR } },
  { id: 'hours5', group: 'time', goal: { kind: 'totalStudy', ms: 5 * HOUR } },
  { id: 'hours10', group: 'time', goal: { kind: 'totalStudy', ms: 10 * HOUR } },
  { id: 'hours25', group: 'time', goal: { kind: 'totalStudy', ms: 25 * HOUR } },
  { id: 'hours50', group: 'time', goal: { kind: 'totalStudy', ms: 50 * HOUR } },
  { id: 'hours100', group: 'time', goal: { kind: 'totalStudy', ms: 100 * HOUR } },
  { id: 'sessions10', group: 'sessions', goal: { kind: 'sessions', count: 10 } },
  { id: 'sessions50', group: 'sessions', goal: { kind: 'sessions', count: 50 } },
  { id: 'sessions100', group: 'sessions', goal: { kind: 'sessions', count: 100 } },
  { id: 'focus25', group: 'focus', goal: { kind: 'longestSession', ms: 25 * MINUTE } },
  { id: 'focus60', group: 'focus', goal: { kind: 'longestSession', ms: HOUR } },
  { id: 'focus120', group: 'focus', goal: { kind: 'longestSession', ms: 2 * HOUR } },
  { id: 'streak3', group: 'streak', goal: { kind: 'streak', days: 3 } },
  { id: 'streak7', group: 'streak', goal: { kind: 'streak', days: 7 } },
  { id: 'streak30', group: 'streak', goal: { kind: 'streak', days: 30 } },
  { id: 'nightOwl', group: 'special', goal: { kind: 'moment', moment: 'night' } },
  { id: 'earlyBird', group: 'special', goal: { kind: 'moment', moment: 'morning' } },
  { id: 'weekend', group: 'special', goal: { kind: 'moment', moment: 'weekend' } },
  { id: 'diary', group: 'special', goal: { kind: 'described', count: 10 } },
  { id: 'topics', group: 'special', goal: { kind: 'topics', count: 5 } },
];

export function getAchievement(id: AchievementId): AchievementDefinition {
  const achievement = ACHIEVEMENTS.find((candidate) => candidate.id === id);
  if (!achievement) throw new Error(`Unknown achievement: ${id}`);
  return achievement;
}

export const ACHIEVEMENT_GROUPS: readonly AchievementGroup[] = [
  'start',
  'time',
  'sessions',
  'focus',
  'streak',
  'special',
];

/** Everything the achievements are measured on, for the history so far. */
export interface StudyStats {
  readonly totalMs: Millis;
  readonly sessions: number;
  readonly longestMs: Millis;
  /** The longest run of days in a row with enough study (as for the fireplace). */
  readonly bestStreak: number;
  /** Days with any saved study. */
  readonly studyDays: number;
  /** Sessions the player described. */
  readonly described: number;
  /** Different descriptions (topics), ignoring letter case. */
  readonly topics: number;
  readonly moments: ReadonlySet<Moment>;
}

/** One saved session and what it brought. */
export interface ChronicleEntry {
  readonly entry: StudyEntry;
  /** Achievements first reached with this session. */
  readonly achievements: readonly AchievementId[];
  /** Rooms of the house that opened with it. */
  readonly rooms: readonly RoomId[];
  readonly rewards: Rewards;
}

export interface ChronicleRecord {
  /** Every saved session with what it brought, newest first. */
  readonly entries: readonly ChronicleEntry[];
  readonly stats: StudyStats;
  /** When each earned achievement was reached: the end of the session that did it. */
  readonly earnedAt: ReadonlyMap<AchievementId, EpochMs>;
}

export interface GoalProgress {
  readonly current: number;
  readonly target: number;
}

/** Reads the history (in any order) session by session, oldest first. */
export function chronicleOf(history: readonly StudyEntry[]): ChronicleRecord {
  const ordered = [...history].sort((a, b) => a.endedAt - b.endedAt);
  const tally = new Tally();
  const earnedAt = new Map<AchievementId, EpochMs>();
  const entries: ChronicleEntry[] = [];
  for (const entry of ordered) {
    const totalBefore = tally.totalMs;
    tally.add(entry);
    const stats = tally.stats();
    const achievements = ACHIEVEMENTS.filter(
      ({ id, goal }) => !earnedAt.has(id) && isReached(goal, stats),
    ).map(({ id }) => id);
    for (const id of achievements) earnedAt.set(id, entry.endedAt);
    entries.push({
      entry,
      achievements,
      rooms: newlyUnlockedRooms({ totalStudyMs: totalBefore }, { totalStudyMs: tally.totalMs }),
      rewards: rewardsBetween(totalBefore, tally.totalMs),
    });
  }
  return { entries: entries.reverse(), stats: tally.stats(), earnedAt };
}

/** How far the player is with a goal; reached when `current` gets to `target`. */
export function goalProgress(goal: Goal, stats: StudyStats): GoalProgress {
  switch (goal.kind) {
    case 'totalStudy':
      return { current: stats.totalMs, target: goal.ms };
    case 'sessions':
      return { current: stats.sessions, target: goal.count };
    case 'longestSession':
      return { current: stats.longestMs, target: goal.ms };
    case 'streak':
      return { current: stats.bestStreak, target: goal.days };
    case 'described':
      return { current: stats.described, target: goal.count };
    case 'topics':
      return { current: stats.topics, target: goal.count };
    case 'moment':
      return { current: stats.moments.has(goal.moment) ? 1 : 0, target: 1 };
  }
}

export function isReached(goal: Goal, stats: StudyStats): boolean {
  const { current, target } = goalProgress(goal, stats);
  return current >= target;
}

/** The medals hanging on the board in the Chronicle. */
export const BOARD_MEDALS = 6;

/**
 * How many medals on the board shine: the first with the first achievement, all six only
 * when every achievement is earned; in between, in step with the share earned.
 */
export function medalsOnBoard(earned: number, total = ACHIEVEMENTS.length): number {
  if (earned <= 0 || total <= 0) return 0;
  if (earned >= total) return BOARD_MEDALS;
  return Math.min(BOARD_MEDALS - 1, Math.max(1, Math.floor((earned / total) * BOARD_MEDALS)));
}

/** The moments of the week a session falls in: late at night, early in the morning, a weekend. */
export function momentsOf(entry: StudyEntry): Moment[] {
  const moments: Moment[] = [];
  const endHour = clockFaceAt(entry.endedAt).hours;
  const startHour = clockFaceAt(entry.startedAt).hours;
  if (endHour >= 22 || endHour < 4) moments.push('night');
  if (startHour >= 4 && startHour < 8) moments.push('morning');
  const weekday = weekdayOf(dayKeyOf(entry.endedAt));
  if (weekday === 0 || weekday === 6) moments.push('weekend');
  return moments;
}

/** Running totals while the history is read, oldest session first. */
class Tally {
  totalMs: Millis = 0;
  private sessions = 0;
  private longestMs: Millis = 0;
  private bestStreak = 0;
  private described = 0;
  private readonly topics = new Set<string>();
  private readonly moments = new Set<Moment>();
  private readonly byDay = new Map<DayKey, Millis>();

  add(entry: StudyEntry): void {
    this.totalMs += entry.durationMs;
    this.sessions += 1;
    this.longestMs = Math.max(this.longestMs, entry.durationMs);
    if (entry.description !== '') {
      this.described += 1;
      this.topics.add(entry.description.toLocaleLowerCase('pl'));
    }
    for (const moment of momentsOf(entry)) this.moments.add(moment);

    const day = dayKeyOf(entry.endedAt);
    const before = this.byDay.get(day) ?? 0;
    this.byDay.set(day, before + entry.durationMs);
    if (before < STREAK_DAILY_MINIMUM && before + entry.durationMs >= STREAK_DAILY_MINIMUM) {
      // the day has just started to count: the run of days ending with it
      let run = 0;
      for (let d = day; (this.byDay.get(d) ?? 0) >= STREAK_DAILY_MINIMUM; d = addDays(d, -1)) {
        run += 1;
      }
      this.bestStreak = Math.max(this.bestStreak, run);
    }
  }

  stats(): StudyStats {
    return {
      totalMs: this.totalMs,
      sessions: this.sessions,
      longestMs: this.longestMs,
      bestStreak: this.bestStreak,
      studyDays: this.byDay.size,
      described: this.described,
      topics: this.topics.size,
      moments: new Set(this.moments),
    };
  }
}
