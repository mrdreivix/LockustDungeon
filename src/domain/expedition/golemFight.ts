import { countsClick, fightStars } from './fight';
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
 * Every level has more life and a stronger shield in the same time, so a run ends when the time
 * runs out — or when the player takes the loot and goes. Pure functions: the state carries its
 * own random generator.
 */

export type GolemSkill = 'spark' | 'elixir' | 'frost';

export const GOLEM_SKILLS: readonly GolemSkill[] = ['spark', 'elixir', 'frost'];

export type GuardianId = 'golem' | 'mushroom' | 'beetle' | 'forge' | 'dragon';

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

/** What fills the lantern. */
export const LANTERN_GAIN = { tap: 0.6, weakPoint: 3, shieldBroken: 6 } as const;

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
  | { readonly kind: 'won' }
  | { readonly kind: 'lost' };

export interface GolemStep {
  readonly state: GolemState;
  readonly events: readonly GolemEvent[];
}

/** One step of mulberry32 (the same generator as random.ts, kept in the state). */
function roll(rng: number): readonly [number, number] {
  const state = (rng + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, state];
}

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

export function startGolemLevel(
  level: number,
  tuning: GolemTuning,
  seed: number,
  now: number,
  lantern = 0,
): GolemState {
  const plan = golemLevel(level);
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

/** The time left on the clock, which stands still while the guardian is frozen. */
export function golemTimeLeft(state: GolemState, now: number): number {
  if (state.result) return state.result.timeLeftMs;
  const active = now - state.startedAt - frozenMs(state, now);
  return Math.max(0, state.plan.durationMs - active);
}

/** The weak point, if it is lit right now. */
export function litWeakPoint(state: GolemState, now: number): WeakPoint | null {
  const weak = state.weak;
  if (!weak || state.brokenUntil !== null || state.result) return null;
  return now >= weak.from && now < weak.until ? weak : null;
}

export function canCast(state: GolemState, skill: GolemSkill, now: number): boolean {
  if (state.result || state.lantern < SKILL_COST[skill]) return false;
  if (skill === 'frost') return !state.frostUsed && !isFrozen(state, now);
  if (skill === 'spark') return now >= state.sparkReadyAt;
  return true;
}

function withLantern(state: GolemState, gain: number): GolemState {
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
    s = {
      ...s,
      hp: s.hp - amount,
      poison: nextAt <= s.poison.until ? { ...s.poison, nextAt } : null,
    };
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

  // the shield grows back after the stagger
  if (s.brokenUntil !== null && now >= s.brokenUntil) {
    const back = s.brokenUntil;
    events.push({ kind: 'shieldBack' });
    s = { ...s, shield: s.plan.maxShield, brokenUntil: null, weak: null };
    s = nextWeakPoint(s, back + SHIELD_BACK_GAP_MS);
  }

  // the weak point jumps to another rune when its time is up
  for (
    let guard = 0;
    guard < 50 && s.brokenUntil === null && s.weak && now >= s.weak.until;
    guard++
  ) {
    s = nextWeakPoint(s, s.weak.until + WEAK_POINT_GAP_MS);
  }

  if (golemTimeLeft(s, now) <= 0) {
    events.push({ kind: 'lost' });
    s = { ...s, result: { won: false, at: now, timeLeftMs: 0 } };
  }
  return { state: s, events };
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
    s = { ...s, rng, hp: s.hp - amount };
  } else {
    const through = Math.max(1, Math.round(base * s.plan.guardian.through));
    const onShield = Math.max(1, Math.round(base * TAP_ON_SHIELD * frostTimes(s, now)));
    events.push({ kind: 'hit', amount: through, crit: false, shielded: true });
    events.push({ kind: 'shieldHit', amount: onShield, weakPoint: false });
    s = { ...s, hp: s.hp - through, shield: s.shield - onShield };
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
      s = { ...s, hp: s.hp - amount };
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
  return state.result === null && state.lantern >= LANTERN_MAX;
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
  s = { ...s, lantern: 0, hp: s.hp - amount };
  if (!open && s.hp > 0) s = breakShield(s, now, events);
  return { state: finishIfDead(s, now, events), events };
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
