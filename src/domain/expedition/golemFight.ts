import { countsClick, fightStars } from './fight';
import {
  COUNTER_TAPS,
  FIRST_MOVE_MS,
  guardianMoves,
  HEAL_ORB_SHARE,
  makeMove,
  MOVE_GAP_MS,
  roundOf,
  shotInReach,
  WHIFF_MS,
  type GuardianMove,
  type MoveKind,
  type Shot,
} from './guardianMoves';
import { rollFrom } from './random';
import { agilityBonus, type Stars } from './rooms';

/*
 * The guardians' clicker: a fight level after level, against a new guardian on every level
 * (Mszysty Strażnik, Grzybowy troll, Kryształowy żuk, Kuźniany golem, Drzewny smok, then again,
 * stronger). A guardian stands behind a runic shield: while it holds, taps on the body barely
 * scratch it, but the weak point (a crosshair on one of its glowing spots) cracks the shield
 * fast. A broken shield staggers the guardian for a few seconds: then every tap hits in full,
 * crits come, and the combo grows. Then the shield is back.
 *
 * Hits fill the lantern, whose power pays for three spells: Iskra (a spark that cracks the
 * shield, or a sure crit while it is down), Eliksir (poison that seeps through the shield) and
 * Mróz (the clock and the guardian freeze and the shield turns brittle; once a level). A full
 * lantern can instead be unleashed whole: Blask Latarni shatters the shield at once and strikes
 * hard. Each guardian but the first has a quirk (it regrows, it is armoured, its shield is back
 * sooner, it is old and quick) and a weakness: one spell hurts it twice as much.
 *
 * The guardian fights back (guardianMoves.ts): every few seconds, while its shield holds, it
 * charges a turbo blow (broken by drawing a rune), heals with orbs (popped by taps), throws a
 * volley of shards at the player (knocked away by taps on time) or puts out the light (found by
 * taps in the dark). Blows and shards that land take seconds off the level's clock.
 *
 * Every level has more life and a stronger shield in the same time, so a run ends when the time
 * runs out — or when the player takes the loot and goes. Pure functions: the state carries its
 * own random generator.
 *
 * Klucznik, the troll who keeps the dungeons' door in the cellar, fights the same way, once, as a
 * lesson (`keeperLevel`): his moves come with the life he loses, not with time — every kind of
 * move once, one after another — and he cannot be beaten before he has shown them all.
 */

export type GolemSkill = 'spark' | 'elixir' | 'frost';

export const GOLEM_SKILLS: readonly GolemSkill[] = ['spark', 'elixir', 'frost'];

/** The five guardians of the lands, and the keeper of the dungeons' door in the cellar. */
export type GuardianId = 'golem' | 'mushroom' | 'beetle' | 'forge' | 'dragon' | 'keeper';

export interface Guardian {
  readonly id: GuardianId;
  /** Its life and shield against the level's usual ones. */
  readonly hp: number;
  readonly shield: number;
  /** How much of a tap gets through its shield. */
  readonly through: number;
  /** How long its weak point stays, and how long a broken shield leaves it open (×usual). */
  readonly weakTime: number;
  readonly staggerTime: number;
  /** The share of its life it regrows every second when nobody hits it (poison stops that). */
  readonly regrow: number;
  /** The spell that hurts it twice as much. */
  readonly weakness: GolemSkill | null;
  /** How many glowing spots its weak point jumps between. */
  readonly spots: number;
}

/** In the order they come, one a level. */
export const GUARDIANS: readonly Guardian[] = [
  {
    id: 'golem',
    hp: 1,
    shield: 1,
    through: 0.2,
    weakTime: 1,
    staggerTime: 1,
    regrow: 0,
    weakness: null,
    spots: 8,
  },
  {
    id: 'mushroom',
    hp: 0.9,
    shield: 0.9,
    through: 0.2,
    weakTime: 1,
    staggerTime: 1,
    regrow: 0.03,
    weakness: 'elixir',
    spots: 7,
  },
  {
    id: 'beetle',
    hp: 0.9,
    shield: 1.5,
    through: 0.1,
    weakTime: 1.1,
    staggerTime: 1,
    regrow: 0,
    weakness: 'spark',
    spots: 8,
  },
  {
    id: 'forge',
    hp: 1,
    shield: 1.1,
    through: 0.2,
    weakTime: 1,
    staggerTime: 0.7,
    regrow: 0,
    weakness: 'frost',
    spots: 7,
  },
  {
    id: 'dragon',
    hp: 1.2,
    shield: 1,
    through: 0.2,
    weakTime: 0.75,
    staggerTime: 1,
    regrow: 0,
    weakness: 'spark',
    spots: 8,
  },
];

export function guardianFor(level: number): Guardian {
  return GUARDIANS[(Math.max(1, level) - 1) % GUARDIANS.length] as Guardian;
}

/**
 * Klucznik, the troll who keeps the dungeons' door in the cellar shut with chains (and the key
 * ring with them) until Pufek beats him. He is not one of the lands' guardians: he fights once,
 * as a lesson — gently, but with every move a guardian has (see `keeperLevel`).
 */
export const KEEPER: Guardian = {
  id: 'keeper',
  hp: 1,
  shield: 1,
  through: 0.2,
  weakTime: 1.2,
  staggerTime: 1.1,
  regrow: 0,
  weakness: null,
  spots: 8,
};

/** A regrowing guardian waits this long after the last hit, then regrows every half second. */
export const REGROW_IDLE_MS = 1500;
export const REGROW_TICK_MS = 500;
/** A weakness doubles what a spell does. */
export const WEAKNESS_TIMES = 2;

export const GOLEM_LEVEL_MS = 30_000;
/** Taps closer than this keep the combo going. */
export const GOLEM_COMBO_MS = 900;
/** How long a broken shield leaves the guardian open. */
export const STAGGER_MS = 3200;
/** How long the weak point stays on one rune. */
export const WEAK_POINT_MS = 1600;
/** The pause before the weak point lights up on the next rune. */
export const WEAK_POINT_GAP_MS = 260;
/** The pause between the shield coming back and the first weak point. */
export const SHIELD_BACK_GAP_MS = 400;
/** …and before the guardian's next move. */
export const MOVE_AFTER_STAGGER_MS = 1200;
export const POISON_MS = 6000;
export const POISON_TICK_MS = 600;
export const FROST_MS = 5000;
/** A spark cannot be cast twice in a blink. */
export const SPARK_LOCK_MS = 600;
export const CRIT_CHANCE = 0.2;
export const CRIT_TIMES = 3;
export const LANTERN_MAX = 100;
export const SKILL_COST: Readonly<Record<GolemSkill, number>> = {
  spark: 35,
  elixir: 40,
  frost: 50,
};

/**
 * Blask Latarni, the lantern's whole power at once: it shatters the shield and strikes for this
 * many taps (half as much again if the guardian is already open).
 */
export const UNLEASH_TAPS = 12;
export const UNLEASH_OPEN_TIMES = 1.5;

/** What fills the lantern (nothing does while it is dark). */
export const LANTERN_GAIN = { tap: 0.6, weakPoint: 3, shieldBroken: 6, orb: 2, light: 8 } as const;

/** Damage in taps: what cracks the shield, what spells do (what gets through is `through`). */
export const TAP_ON_SHIELD = 0.3;
export const WEAK_POINT_TAPS = 3;
export const SPARK_ON_SHIELD_TAPS = 8;
/** While the shield is down a spark is a sure crit worth ten taps. */
export const SPARK_CRIT_TAPS = 10;
export const POISON_TICK_TAPS = 1.1;
/** A frozen shield takes double damage. */
export const FROST_SHIELD_TIMES = 2;

export interface GolemLevel {
  readonly level: number;
  readonly guardian: Guardian;
  readonly maxHp: number;
  readonly maxShield: number;
  readonly durationMs: number;
  /**
   * When the guardian's first move comes, and how long it waits after every move (ms); Infinity
   * for a guardian whose moves come with its life (a lesson's).
   */
  readonly firstMoveMs: number;
  readonly moveGapMs: number;
  /**
   * A guardian that teaches (the keeper) makes its moves as it loses life: each when its life is
   * down to its share in `at` (one move each, in its order). It cannot be beaten before it has
   * shown them: its life stops at `holdHp` until the last of them is over.
   */
  readonly lesson: { readonly at: readonly number[]; readonly holdHp: number } | null;
}

/**
 * Level 1 is the guardian of the mock-up: 450 life. Every level: life ×1.5, shield ×1.35, both
 * times the guardian's own.
 */
export function golemLevel(level: number): GolemLevel {
  const guardian = guardianFor(level);
  return {
    level,
    guardian,
    maxHp: Math.round(450 * 1.5 ** (level - 1) * guardian.hp),
    maxShield: Math.round(120 * 1.35 ** (level - 1) * guardian.shield),
    durationMs: GOLEM_LEVEL_MS,
    firstMoveMs: FIRST_MOVE_MS,
    moveGapMs: MOVE_GAP_MS[roundOf(level)],
    lesson: null,
  };
}

/** The keeper's fight: more than five times level 1's life, and five times its time. */
export const KEEPER_HP = 2500;
export const KEEPER_FIGHT_MS = 150_000;
/**
 * The shares of his life at which his moves come, one each, in his order (turbo, heal, volley,
 * dark): every fifth of his life the player takes brings the next.
 */
export const KEEPER_MOVES_AT: readonly number[] = [0.8, 0.6, 0.4, 0.2];
/** The share of his life he keeps until he has shown all his moves. */
export const KEEPER_HOLD_SHARE = 0.1;
/** A lesson's move comes this long after the last one ended, at the soonest. */
export const LESSON_GAP_MS = 1500;

/**
 * Klucznik's fight in the cellar, a taste of the dungeons: the first level's shield and moves (the
 * easiest rune, the fewest orbs and shards), but every kind of move, each when he is down to its
 * share of his life, and he does not give in before he has shown them all.
 */
export function keeperLevel(): GolemLevel {
  return {
    level: 1,
    guardian: KEEPER,
    maxHp: KEEPER_HP,
    maxShield: Math.round(120 * KEEPER.shield),
    durationMs: KEEPER_FIGHT_MS,
    firstMoveMs: Infinity,
    moveGapMs: Infinity,
    lesson: { at: KEEPER_MOVES_AT, holdHp: Math.round(KEEPER_HP * KEEPER_HOLD_SHARE) },
  };
}

export interface GolemTuning {
  /** The damage of one tap comes from it (×1.2: 12 at the base strength of 10). */
  readonly strength: number;
  /** Keeps the weak point longer and the guardian open longer. */
  readonly agility: number;
  /** Extra time between taps that still keeps the combo (from the campfire and such). */
  readonly comboMs: number;
}

export interface WeakPoint {
  readonly rune: number;
  /** When it lights up. */
  readonly from: number;
  /** When it jumps away. */
  readonly until: number;
}

export interface GolemResult {
  readonly won: boolean;
  readonly at: number;
  readonly timeLeftMs: number;
}

export interface GolemState {
  readonly plan: GolemLevel;
  readonly tuning: GolemTuning;
  /** The random generator's state (mulberry32). */
  readonly rng: number;
  readonly startedAt: number;
  readonly hp: number;
  readonly shield: number;
  /** Until when the shield is broken; null while it holds. */
  readonly brokenUntil: number | null;
  readonly weak: WeakPoint | null;
  readonly combo: number;
  readonly lastHitAt: number;
  readonly recentTaps: readonly number[];
  readonly lantern: number;
  /** `times` is 2 against a guardian weak to the spell. */
  readonly poison: {
    readonly until: number;
    readonly nextAt: number;
    readonly times: number;
  } | null;
  readonly frost: { readonly from: number; readonly until: number; readonly times: number } | null;
  /** When a regrowing guardian next regrows (if nobody hits it). */
  readonly regrowAt: number;
  /** Frozen time of the frosts before the last one. */
  readonly frozenBankMs: number;
  /** Mróz works once a level. */
  readonly frostUsed: boolean;
  readonly sparkReadyAt: number;
  /** Time the guardian's blows and shards took off the clock. */
  readonly penaltyMs: number;
  /** The guardian's move going on. */
  readonly move: GuardianMove | null;
  /** When it may make its next move (if its shield holds and it is not frozen). */
  readonly nextMoveAt: number;
  /** How many moves it has made in this level (they come in its own order). */
  readonly movesMade: number;
  /**
   * When the turn going on began: the level's start, the guardian's move, or the end of its last
   * move (guardianTurns.ts counts the turns from it).
   */
  readonly turnFrom: number;
  /** A level without the guardian's moves (the tests of everything else use it). */
  readonly calm: boolean;
  readonly result: GolemResult | null;
}

export type GolemEvent =
  | {
      readonly kind: 'hit';
      readonly amount: number;
      readonly crit: boolean;
      /** The shield took most of it. */
      readonly shielded: boolean;
    }
  | { readonly kind: 'shieldHit'; readonly amount: number; readonly weakPoint: boolean }
  | { readonly kind: 'shieldBroken' }
  | { readonly kind: 'shieldBack' }
  | { readonly kind: 'poison'; readonly amount: number }
  | { readonly kind: 'heal'; readonly amount: number }
  | {
      readonly kind: 'spark';
      readonly amount: number;
      readonly onShield: boolean;
    }
  /** `weak`: the guardian is weak to it, so it does twice as much. */
  | { readonly kind: 'cast'; readonly skill: GolemSkill; readonly weak: boolean }
  /** Blask Latarni: the lantern's whole power at once. */
  | { readonly kind: 'unleash'; readonly amount: number }
  /** The guardian begins a move. */
  | { readonly kind: 'move'; readonly move: MoveKind }
  /** A node of the rune drawn through (in order). */
  | { readonly kind: 'runeNode'; readonly index: number }
  /** The finger left the rune before it was done: it starts from the first node again. */
  | { readonly kind: 'runeFizzle' }
  /** The rune is drawn: the turbo blow is broken (and the shield with it). */
  | { readonly kind: 'turboBroken' }
  /** A stunned or frozen guardian lets its blow go. */
  | { readonly kind: 'turboStopped'; readonly by: 'stagger' | 'frost' }
  /** The blow lands: `cost` ms off the clock. */
  | { readonly kind: 'turboHit'; readonly cost: number }
  | { readonly kind: 'orbPopped'; readonly id: number }
  /** An orb left goes back into the guardian (`amount` 0 when it is whole already). */
  | { readonly kind: 'orbHeal'; readonly id: number; readonly amount: number }
  | { readonly kind: 'shotFired'; readonly id: number }
  /** A shard knocked away, or sent back at the guardian (`counter`). */
  | { readonly kind: 'shotDeflected'; readonly id: number; readonly counter: boolean }
  /** What a shard sent back does to the guardian. */
  | { readonly kind: 'counter'; readonly amount: number; readonly onShield: boolean }
  /** A tap with no shard in reach: the guard stays open for a moment. */
  | { readonly kind: 'whiff' }
  /** A shard got through: `cost` ms off the clock. */
  | { readonly kind: 'shotHit'; readonly id: number; readonly cost: number }
  /** The light is back: found in the dark, or by itself. */
  | { readonly kind: 'light'; readonly found: boolean }
  /** A move is over; `clean` when the player stopped all of it. */
  | { readonly kind: 'moveDone'; readonly move: MoveKind; readonly clean: boolean }
  | { readonly kind: 'won' }
  /** The clock ran out. */
  | { readonly kind: 'lost' };

export interface GolemStep {
  readonly state: GolemState;
  readonly events: readonly GolemEvent[];
}

/** One step of mulberry32 (the same generator as random.ts, kept in the state). */
const roll = rollFrom;

export function tapBase(strength: number): number {
  return strength * 1.2;
}

/** ×1 for a lone tap, then +1% for every tap in a row, up to ×1.5. */
export function golemComboBonus(combo: number): number {
  return 1 + Math.min(50, Math.max(0, combo - 1)) / 100;
}

export function weakPointMs(agility: number, guardian: Guardian = guardianFor(1)): number {
  return Math.round(WEAK_POINT_MS * guardian.weakTime * (1 + agilityBonus(agility)));
}

export function staggerMs(agility: number, guardian: Guardian = guardianFor(1)): number {
  return Math.round(STAGGER_MS * guardian.staggerTime * (1 + agilityBonus(agility) / 2));
}

export function poisonTick(strength: number): number {
  return Math.max(1, Math.round(tapBase(strength) * POISON_TICK_TAPS));
}

/** A new weak point on a rune other than the last one, lit from `from`. */
function nextWeakPoint(state: GolemState, from: number): GolemState {
  const [value, rng] = roll(state.rng);
  const last = state.weak?.rune ?? -1;
  const spots = state.plan.guardian.spots;
  let rune = Math.floor(value * (spots - (last >= 0 ? 1 : 0)));
  if (last >= 0 && rune >= last) rune += 1;
  let until = from + weakPointMs(state.tuning.agility, state.plan.guardian);
  // a frozen guardian keeps its weak point until the frost is over
  if (state.frost && from < state.frost.until) until = Math.max(until, state.frost.until + 300);
  return { ...state, rng, weak: { rune, from, until } };
}

/** What a level starts with, carried over from the last one. */
export interface LevelStart {
  readonly lantern?: number;
  /** Without the guardian's moves. */
  readonly calm?: boolean;
}

export function startGolemLevel(
  level: number,
  tuning: GolemTuning,
  seed: number,
  now: number,
  start: LevelStart = {},
): GolemState {
  return startGolemFight(golemLevel(level), tuning, seed, now, start);
}

/** A fight to a plan of its own (the keeper's), or a level's. */
export function startGolemFight(
  plan: GolemLevel,
  tuning: GolemTuning,
  seed: number,
  now: number,
  { lantern = 0, calm = false }: LevelStart = {},
): GolemState {
  const state: GolemState = {
    plan,
    tuning,
    rng: seed >>> 0,
    startedAt: now,
    hp: plan.maxHp,
    shield: plan.maxShield,
    brokenUntil: null,
    weak: null,
    combo: 0,
    lastHitAt: -Infinity,
    recentTaps: [],
    lantern: Math.min(LANTERN_MAX, Math.max(0, lantern)),
    poison: null,
    frost: null,
    regrowAt: now + REGROW_TICK_MS,
    frozenBankMs: 0,
    frostUsed: false,
    sparkReadyAt: 0,
    penaltyMs: 0,
    move: null,
    nextMoveAt: calm ? Infinity : now + plan.firstMoveMs,
    movesMade: 0,
    turnFrom: now,
    calm,
    result: null,
  };
  return nextWeakPoint(state, now + 600);
}

export function frozenMs(state: GolemState, now: number): number {
  const current = state.frost
    ? Math.max(0, Math.min(now, state.frost.until) - state.frost.from)
    : 0;
  return state.frozenBankMs + current;
}

export function isFrozen(state: GolemState, now: number): boolean {
  return state.frost !== null && now >= state.frost.from && now < state.frost.until;
}

export function isBroken(state: GolemState, now: number): boolean {
  return state.brokenUntil !== null && now < state.brokenUntil;
}

export function isPoisoned(state: GolemState, now: number): boolean {
  return state.poison !== null && now < state.poison.until;
}

/** The light is out: no lantern, no spells, no weak point to be seen. */
export function isDark(state: GolemState): boolean {
  return state.move?.kind === 'dark';
}

/**
 * The time left on the clock, which stands still while the guardian is frozen (less what its
 * blows and shards took).
 */
export function golemTimeLeft(state: GolemState, now: number): number {
  if (state.result) return state.result.timeLeftMs;
  const active = now - state.startedAt - frozenMs(state, now);
  return Math.max(0, state.plan.durationMs - active - state.penaltyMs);
}

/**
 * The weak point, if it is lit right now. It hides in the dark, and while the guardian charges a
 * turbo blow (its runes glow for the blow then, and the rune is the way to stop it).
 */
export function litWeakPoint(state: GolemState, now: number): WeakPoint | null {
  const weak = state.weak;
  if (!weak || state.brokenUntil !== null || state.result) return null;
  if (isDark(state) || state.move?.kind === 'turbo') return null;
  return now >= weak.from && now < weak.until ? weak : null;
}

export function canCast(state: GolemState, skill: GolemSkill, now: number): boolean {
  if (state.result || isDark(state) || state.lantern < SKILL_COST[skill]) return false;
  if (skill === 'frost') return !state.frostUsed && !isFrozen(state, now);
  if (skill === 'spark') return now >= state.sparkReadyAt;
  return true;
}

function withLantern(state: GolemState, gain: number): GolemState {
  if (isDark(state)) return state;
  return { ...state, lantern: Math.min(LANTERN_MAX, state.lantern + gain) };
}

function frostTimes(state: GolemState, now: number): number {
  return isFrozen(state, now) ? FROST_SHIELD_TIMES * (state.frost?.times ?? 1) : 1;
}

/** The shield gives way: the guardian is open, longer if it is frozen. */
function breakShield(state: GolemState, now: number, events: GolemEvent[]): GolemState {
  let until = now + staggerMs(state.tuning.agility, state.plan.guardian);
  if (state.frost && now < state.frost.until) until += state.frost.until - now;
  events.push({ kind: 'shieldBroken' });
  return withLantern(
    { ...state, shield: 0, brokenUntil: until, weak: null },
    LANTERN_GAIN.shieldBroken,
  );
}

/**
 * Whether a teaching guardian still keeps its last life: until it has made all the moves of its
 * lesson and the last one is over.
 */
export function lessonHolds(state: GolemState): boolean {
  const lesson = state.plan.lesson;
  if (!lesson) return false;
  const moves = lesson.at.length;
  return state.movesMade < moves || (state.movesMade === moves && state.move !== null);
}

/**
 * A teaching guardian's moves come with the life it loses: once its life is down to the share of
 * its next move, that move is due (a moment after the last one ended, at the soonest).
 */
function cueLessonMove(state: GolemState, now: number): GolemState {
  const cue = state.plan.lesson?.at[state.movesMade];
  if (cue === undefined || state.calm || state.move || Number.isFinite(state.nextMoveAt)) {
    return state;
  }
  if (state.hp > state.plan.maxHp * cue) return state;
  return { ...state, nextMoveAt: Math.max(now, state.turnFrom + LESSON_GAP_MS) };
}

/** Takes life off the guardian; one with a lesson to give keeps its last life meanwhile. */
function hurt(state: GolemState, amount: number): GolemState {
  const hold = lessonHolds(state) ? (state.plan.lesson?.holdHp ?? 0) : 0;
  return { ...state, hp: Math.max(Math.min(state.hp, hold), state.hp - amount) };
}

function finishIfDead(state: GolemState, now: number, events: GolemEvent[]): GolemState {
  if (state.result || state.hp > 0) return state;
  events.push({ kind: 'won' });
  return {
    ...state,
    hp: 0,
    result: { won: true, at: now, timeLeftMs: golemTimeLeft(state, now) },
  };
}

/** Everything that happens with time alone: poison, the shield coming back, the weak point
 * jumping, the clock running out. */
export function golemAdvance(state: GolemState, now: number): GolemStep {
  if (state.result) return { state, events: [] };
  const events: GolemEvent[] = [];
  let s = state;

  // poison ticks, through the shield
  while (s.poison && s.poison.nextAt <= now && s.poison.nextAt <= s.poison.until) {
    const at = s.poison.nextAt;
    const amount = poisonTick(s.tuning.strength) * s.poison.times;
    events.push({ kind: 'poison', amount });
    const nextAt = at + POISON_TICK_MS;
    s = hurt({ ...s, poison: nextAt <= s.poison.until ? { ...s.poison, nextAt } : null }, amount);
    s = finishIfDead(s, at, events);
    if (s.result) return { state: s, events };
  }
  if (s.poison && now >= s.poison.until && s.poison.nextAt > s.poison.until)
    s = { ...s, poison: null };

  // a regrowing guardian left alone (and not poisoned) grows its life back
  const regrow = s.plan.guardian.regrow;
  for (let guard = 0; guard < 200 && s.regrowAt <= now; guard++) {
    const at = s.regrowAt;
    const alone = at - s.lastHitAt >= REGROW_IDLE_MS;
    const poisoned = s.poison !== null && at < s.poison.until;
    if (regrow > 0 && alone && !poisoned && s.hp < s.plan.maxHp) {
      const amount = Math.min(
        s.plan.maxHp - s.hp,
        Math.max(1, Math.round((s.plan.maxHp * regrow * REGROW_TICK_MS) / 1000)),
      );
      events.push({ kind: 'heal', amount });
      s = { ...s, hp: s.hp + amount };
    }
    s = { ...s, regrowAt: at + REGROW_TICK_MS };
  }

  // a teaching guardian down to its next move's share of life: the move is due
  s = cueLessonMove(s, now);

  // the shield grows back after the stagger — or at once when a teaching guardian's next move is
  // due: it shakes the stun off and makes the move, so its lesson keeps its pace however fast the
  // player breaks the shield (a stunned guardian makes no moves)
  const due = lessonHolds(s) && s.move === null && now >= s.nextMoveAt && !isFrozen(s, now);
  if (s.brokenUntil !== null && (now >= s.brokenUntil || due)) {
    const back = Math.min(now, s.brokenUntil);
    events.push({ kind: 'shieldBack' });
    s = { ...s, shield: s.plan.maxShield, brokenUntil: null, weak: null };
    s = nextWeakPoint(s, back + SHIELD_BACK_GAP_MS);
    // a guardian back on its feet gathers itself a moment before its next move
    if (!due) s = { ...s, nextMoveAt: Math.max(s.nextMoveAt, back + MOVE_AFTER_STAGGER_MS) };
  }

  // the weak point jumps to another rune when its time is up
  for (
    let guard = 0;
    guard < 50 && s.brokenUntil === null && s.weak && now >= s.weak.until;
    guard++
  ) {
    s = nextWeakPoint(s, s.weak.until + WEAK_POINT_GAP_MS);
  }

  // the guardian's move: what time alone settles (a blow or a shard may take some time)
  s = settleMove(s, now, events);

  if (golemTimeLeft(s, now) <= 0) {
    events.push({ kind: 'lost' });
    s = { ...s, move: null, result: { won: false, at: now, timeLeftMs: 0 } };
    return { state: s, events };
  }
  return { state: startMove(s, now, events), events };
}

/** Moves come in the guardian's order, one at a time, never while it is stunned or frozen. */
function startMove(state: GolemState, now: number, events: GolemEvent[]): GolemState {
  if (state.move || state.calm || state.result || now < state.nextMoveAt) return state;
  if (isBroken(state, now) || isFrozen(state, now)) return state;
  const kinds = guardianMoves(state.plan.guardian.id, state.plan.level);
  const kind = kinds[state.movesMade % kinds.length] ?? 'turbo';
  const [move, rng] = makeMove(kind, {
    level: state.plan.level,
    now,
    agility: state.tuning.agility,
    rng: state.rng,
  });
  events.push({ kind: 'move', move: kind });
  return { ...state, rng, move, movesMade: state.movesMade + 1, turnFrom: now };
}

/** The move is over (`clean` when the player stopped all of it); the next one waits its gap. */
function endMove(state: GolemState, now: number, events: GolemEvent[], clean: boolean): GolemState {
  if (state.move) events.push({ kind: 'moveDone', move: state.move.kind, clean });
  return {
    ...state,
    move: null,
    nextMoveAt: now + state.plan.moveGapMs,
    turnFrom: now,
  };
}

/** What time alone does to the move going on. */
function settleMove(state: GolemState, now: number, events: GolemEvent[]): GolemState {
  const move = state.move;
  if (!move) return state;
  const stopped = isBroken(state, now) || isFrozen(state, now);
  switch (move.kind) {
    case 'turbo':
      if (stopped) {
        events.push({ kind: 'turboStopped', by: isFrozen(state, now) ? 'frost' : 'stagger' });
        return endMove(state, now, events, true);
      }
      if (now < move.until) return state;
      events.push({ kind: 'turboHit', cost: move.cost });
      return endMove({ ...state, penaltyMs: state.penaltyMs + move.cost }, now, events, false);
    case 'heal': {
      if (now < move.until) return state;
      let hp = state.hp;
      for (const orb of move.orbs) {
        if (orb.popped) continue;
        const amount = Math.max(
          0,
          Math.min(state.plan.maxHp - hp, Math.round(state.plan.maxHp * HEAL_ORB_SHARE)),
        );
        events.push({ kind: 'orbHeal', id: orb.id, amount });
        hp += amount;
      }
      return endMove({ ...state, hp }, now, events, false);
    }
    case 'volley': {
      let penaltyMs = state.penaltyMs;
      const shots = move.shots.map((shot): Shot => {
        let next = shot;
        if (next.state === 'waiting') {
          // a stunned or frozen guardian throws no more
          if (stopped) return { ...next, state: 'dropped', endedAt: now };
          if (now < next.firedAt) return next;
          events.push({ kind: 'shotFired', id: next.id });
          next = { ...next, state: 'flying' };
        }
        if (next.state === 'flying' && now > next.arriveAt + move.late) {
          events.push({ kind: 'shotHit', id: next.id, cost: move.cost });
          penaltyMs += move.cost;
          return { ...next, state: 'hit', endedAt: next.arriveAt + move.late };
        }
        return next;
      });
      const next = { ...state, penaltyMs, move: { ...move, shots } };
      return volleyOver(shots) ? endMove(next, now, events, volleyClean(shots)) : next;
    }
    case 'dark':
      if (now < move.until) return state;
      events.push({ kind: 'light', found: false });
      return endMove(state, now, events, false);
  }
}

function volleyOver(shots: readonly Shot[]): boolean {
  return shots.every((shot) => shot.state !== 'waiting' && shot.state !== 'flying');
}

/** No shard got through. */
function volleyClean(shots: readonly Shot[]): boolean {
  return shots.every((shot) => shot.state !== 'hit');
}

/** A tap on the guardian's body, or on its weak point (if it is lit). */
export function golemTap(state: GolemState, now: number, onWeakPoint = false): GolemStep {
  const advanced = golemAdvance(state, now);
  let s = advanced.state;
  const events: GolemEvent[] = [...advanced.events];
  if (s.result || !countsClick(s.recentTaps, now)) return { state: s, events };

  const recentTaps = [...s.recentTaps.filter((at) => now - at < 1000), now];
  const combo = now - s.lastHitAt <= GOLEM_COMBO_MS + s.tuning.comboMs ? s.combo + 1 : 1;
  s = { ...s, recentTaps, combo, lastHitAt: now };
  const base = tapBase(s.tuning.strength) * golemComboBonus(combo);
  const weak = onWeakPoint ? litWeakPoint(s, now) : null;

  if (weak) {
    const amount = Math.max(1, Math.round(base * WEAK_POINT_TAPS * frostTimes(s, now)));
    events.push({ kind: 'shieldHit', amount, weakPoint: true });
    s = withLantern({ ...s, shield: s.shield - amount }, LANTERN_GAIN.weakPoint);
    s = s.shield <= 0 ? breakShield(s, now, events) : nextWeakPoint(s, now + WEAK_POINT_GAP_MS);
    return { state: s, events };
  }

  s = withLantern(s, LANTERN_GAIN.tap);
  if (isBroken(s, now)) {
    const [value, rng] = roll(s.rng);
    const crit = value < CRIT_CHANCE;
    const amount = Math.max(1, Math.round(base * (crit ? CRIT_TIMES : 1)));
    events.push({ kind: 'hit', amount, crit, shielded: false });
    s = hurt({ ...s, rng }, amount);
  } else {
    const through = Math.max(1, Math.round(base * s.plan.guardian.through));
    const onShield = Math.max(1, Math.round(base * TAP_ON_SHIELD * frostTimes(s, now)));
    events.push({ kind: 'hit', amount: through, crit: false, shielded: true });
    events.push({ kind: 'shieldHit', amount: onShield, weakPoint: false });
    s = hurt({ ...s, shield: s.shield - onShield }, through);
    if (s.shield <= 0 && s.hp > 0) s = breakShield(s, now, events);
  }
  return { state: finishIfDead(s, now, events), events };
}

/** A spell paid with the lantern's power. Does nothing when it cannot be cast. */
export function golemCast(state: GolemState, skill: GolemSkill, now: number): GolemStep {
  const advanced = golemAdvance(state, now);
  let s = advanced.state;
  const events: GolemEvent[] = [...advanced.events];
  if (!canCast(s, skill, now)) return { state: s, events };
  s = { ...s, lantern: s.lantern - SKILL_COST[skill] };
  const weak = s.plan.guardian.weakness === skill;
  const times = weak ? WEAKNESS_TIMES : 1;
  events.push({ kind: 'cast', skill, weak });
  const base = tapBase(s.tuning.strength) * times;

  if (skill === 'spark') {
    s = { ...s, sparkReadyAt: now + SPARK_LOCK_MS };
    if (isBroken(s, now)) {
      const amount = Math.round(base * SPARK_CRIT_TAPS * golemComboBonus(s.combo));
      events.push({ kind: 'spark', amount, onShield: false });
      s = hurt(s, amount);
    } else {
      const amount = Math.round(base * SPARK_ON_SHIELD_TAPS * frostTimes(s, now));
      events.push({ kind: 'spark', amount, onShield: true });
      s = { ...s, shield: s.shield - amount };
      if (s.shield <= 0) s = breakShield(s, now, events);
    }
  } else if (skill === 'elixir') {
    const nextAt = s.poison && now < s.poison.until ? s.poison.nextAt : now + POISON_TICK_MS;
    s = { ...s, poison: { until: now + POISON_MS, nextAt, times } };
  } else {
    const bank = s.frost ? s.frozenBankMs + (s.frost.until - s.frost.from) : s.frozenBankMs;
    const frost = { from: now, until: now + FROST_MS, times };
    s = { ...s, frozenBankMs: bank, frost, frostUsed: true };
    if (s.brokenUntil !== null && now < s.brokenUntil) {
      s = { ...s, brokenUntil: s.brokenUntil + FROST_MS };
    }
    if (s.weak && now < s.weak.until) {
      s = { ...s, weak: { ...s.weak, until: Math.max(s.weak.until, frost.until + 300) } };
    }
  }
  return { state: finishIfDead(s, now, events), events };
}

/** Whether the lantern is full, so its light can be unleashed. */
export function canUnleash(state: GolemState): boolean {
  return state.result === null && !isDark(state) && state.lantern >= LANTERN_MAX;
}

/** Blask Latarni: all of the lantern's power; the shield shatters, the guardian takes a big hit. */
export function golemUnleash(state: GolemState, now: number): GolemStep {
  const advanced = golemAdvance(state, now);
  let s = advanced.state;
  const events: GolemEvent[] = [...advanced.events];
  if (!canUnleash(s)) return { state: s, events };
  const open = isBroken(s, now);
  const amount = Math.round(
    tapBase(s.tuning.strength) *
      UNLEASH_TAPS *
      golemComboBonus(s.combo) *
      (open ? UNLEASH_OPEN_TIMES : 1),
  );
  events.push({ kind: 'unleash', amount });
  s = hurt({ ...s, lantern: 0 }, amount);
  if (!open && s.hp > 0) s = breakShield(s, now, events);
  return { state: finishIfDead(s, now, events), events };
}

/**
 * The finger reaches a node of the turbo rune. Only the next node in order counts; the last one
 * breaks the blow, and the guardian reels: its shield breaks.
 */
export function golemTrace(state: GolemState, node: number, now: number): GolemStep {
  const advanced = golemAdvance(state, now);
  let s = advanced.state;
  const events: GolemEvent[] = [...advanced.events];
  const move = s.move;
  if (s.result || move?.kind !== 'turbo' || node !== move.reached) return { state: s, events };
  events.push({ kind: 'runeNode', index: node });
  const reached = move.reached + 1;
  if (reached < move.nodes.length) return { state: { ...s, move: { ...move, reached } }, events };
  events.push({ kind: 'turboBroken' });
  s = endMove(s, now, events, true);
  if (!isBroken(s, now)) s = breakShield(s, now, events);
  return { state: s, events };
}

/** The finger lifts before the rune is done: it has to be drawn from its first node again. */
export function golemTraceLift(state: GolemState, now: number): GolemStep {
  const advanced = golemAdvance(state, now);
  const s = advanced.state;
  const events: GolemEvent[] = [...advanced.events];
  if (s.move?.kind !== 'turbo' || s.move.reached === 0) return { state: s, events };
  events.push({ kind: 'runeFizzle' });
  return { state: { ...s, move: { ...s.move, reached: 0 } }, events };
}

/**
 * A tap on a healing orb pops it (and its light goes into the lantern). The last one ends the
 * move at once: nothing is left to heal the guardian.
 */
export function golemPopOrb(state: GolemState, id: number, now: number): GolemStep {
  const advanced = golemAdvance(state, now);
  let s = advanced.state;
  const events: GolemEvent[] = [...advanced.events];
  const move = s.move;
  if (s.result || move?.kind !== 'heal') return { state: s, events };
  const orb = move.orbs.find((one) => one.id === id);
  if (!orb || orb.popped) return { state: s, events };
  events.push({ kind: 'orbPopped', id });
  const orbs = move.orbs.map((one) => (one.id === id ? { ...one, popped: true } : one));
  s = withLantern({ ...s, move: { ...move, orbs } }, LANTERN_GAIN.orb);
  if (orbs.every((one) => one.popped)) s = endMove(s, now, events, true);
  return { state: s, events };
}

/**
 * The guard against a volley: a tap on a shard's ring as it gets there knocks it away, one right
 * on time sends it back at the guardian. With `shotId` only that shard's ring counts. A tap with
 * no shard in reach leaves the guard open a moment.
 */
export function golemGuard(state: GolemState, now: number, shotId?: number): GolemStep {
  const advanced = golemAdvance(state, now);
  let s = advanced.state;
  const events: GolemEvent[] = [...advanced.events];
  const move = s.move;
  if (s.result || move?.kind !== 'volley' || now < move.guardFrom) return { state: s, events };
  const inReach = shotInReach(move, now);
  const shot = shotId === undefined || inReach?.id === shotId ? inReach : null;
  if (!shot) {
    events.push({ kind: 'whiff' });
    return { state: { ...s, move: { ...move, guardFrom: now + WHIFF_MS } }, events };
  }
  const counter = Math.abs(now - shot.arriveAt) <= move.perfect;
  events.push({ kind: 'shotDeflected', id: shot.id, counter });
  const shots = move.shots.map((one): Shot =>
    one.id === shot.id ? { ...one, state: counter ? 'countered' : 'blocked', endedAt: now } : one,
  );
  s = { ...s, move: { ...move, shots } };
  if (counter) s = counterHit(s, now, events);
  if (s.move?.kind === 'volley' && volleyOver(s.move.shots)) {
    s = endMove(s, now, events, volleyClean(s.move.shots));
  }
  return { state: finishIfDead(s, now, events), events };
}

/** A shard sent back: it cracks the shield, or strikes an open guardian. */
function counterHit(state: GolemState, now: number, events: GolemEvent[]): GolemState {
  const amount = Math.max(1, Math.round(tapBase(state.tuning.strength) * COUNTER_TAPS));
  if (isBroken(state, now)) {
    events.push({ kind: 'counter', amount, onShield: false });
    return hurt(state, amount);
  }
  events.push({ kind: 'counter', amount, onShield: true });
  const next = { ...state, shield: state.shield - amount };
  return next.shield <= 0 ? breakShield(next, now, events) : next;
}

/** A tap in the dark that finds the hidden light: it is bright again, and the lantern glows. */
export function golemFindLight(state: GolemState, now: number): GolemStep {
  const advanced = golemAdvance(state, now);
  let s = advanced.state;
  const events: GolemEvent[] = [...advanced.events];
  if (s.result || !isDark(s)) return { state: s, events };
  events.push({ kind: 'light', found: true });
  s = withLantern(endMove(s, now, events, true), LANTERN_GAIN.light);
  return { state: s, events };
}

/** Stars of one level, by the time left (as in the other fights). */
export function golemLevelStars(result: GolemResult, plan: GolemLevel): Stars {
  return fightStars(result.won, result.timeLeftMs, plan.durationMs);
}

/** Gold for a won level: more for deeper levels and for stars. */
export function golemLevelGold(level: number, stars: Stars): number {
  return stars === 0 ? 0 : 4 + 3 * level + 2 * stars;
}

/** Stars of a whole run: one for the first level, two for the third, three for the fifth. */
export function golemRunStars(levelsWon: number): Stars {
  return levelsWon >= 5 ? 3 : levelsWon >= 3 ? 2 : levelsWon >= 1 ? 1 : 0;
}
