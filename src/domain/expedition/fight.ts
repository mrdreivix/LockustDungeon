import type { KeyRarity } from '../keys';
import { seeded, type Random } from './random';
import { agilityBonus, TIER, type Stars, type StashSpot } from './rooms';

/*
 * Fights are clickers: the guardian at the end of an expedition, the elite guard, a mimic. Steady
 * clicks build a combo up to ×3; more than twelve clicks a second do not count (kind to wrists,
 * useless for autoclickers). Every rarer guardian adds one mechanic: a normal one is only
 * clicked; a rare one shows weak points to hit (×5); an epic one attacks with circles to hit as
 * their ring closes, like in osu! (perfect ×8, good ×3, a miss breaks the combo — and while it
 * attacks, clicks on its body do nothing); a legendary one changes in three phases, with a shield
 * not to click (then a ×2 counter) and a finishing blow at the end. Agility widens every window
 * and slows the rings; strength (from the pets, later) is the damage of one click.
 */

export interface GuardianPlan {
  readonly key: KeyRarity;
  readonly hp: number;
  readonly durationMs: number;
  readonly weakPoints: boolean;
  readonly circles: boolean;
  readonly shield: boolean;
  /** A legendary guardian changes in three phases (by its life). */
  readonly phased: boolean;
}

const GUARDIANS: Readonly<Record<KeyRarity, Omit<GuardianPlan, 'key'>>> = {
  common: {
    hp: 1500,
    durationMs: 30_000,
    weakPoints: false,
    circles: false,
    shield: false,
    phased: false,
  },
  rare: {
    hp: 2600,
    durationMs: 40_000,
    weakPoints: true,
    circles: false,
    shield: false,
    phased: false,
  },
  epic: {
    hp: 4000,
    durationMs: 50_000,
    weakPoints: true,
    circles: true,
    shield: false,
    phased: false,
  },
  legendary: {
    hp: 6500,
    durationMs: 60_000,
    weakPoints: true,
    circles: true,
    shield: true,
    phased: true,
  },
};

export function guardianPlan(key: KeyRarity): GuardianPlan {
  return { ...GUARDIANS[key], key };
}

/** What a legendary guardian does at this much life: 1 clicks and weak points, 2 circles, 3 all. */
export function guardianPhase(plan: GuardianPlan, hp: number): 1 | 2 | 3 {
  if (!plan.phased) return 1;
  const left = hp / plan.hp;
  return left > 2 / 3 ? 1 : left > 1 / 3 ? 2 : 3;
}

/** The last tenth of a legendary guardian's life: a big "finish it" button, every hit doubled. */
export function finishing(plan: GuardianPlan, hp: number): boolean {
  return plan.phased && hp > 0 && hp / plan.hp <= 0.1;
}

/** Which mechanics are on in the fight right now. */
export function activeMechanics(
  plan: GuardianPlan,
  hp: number,
): { readonly weakPoints: boolean; readonly circles: boolean; readonly shield: boolean } {
  if (!plan.phased)
    return { weakPoints: plan.weakPoints, circles: plan.circles, shield: plan.shield };
  const phase = guardianPhase(plan, hp);
  return { weakPoints: phase !== 2, circles: phase >= 2, shield: phase === 3 };
}

/** The strength of one click before any pets (for now set by hand in the test rooms). */
export const BASE_STRENGTH = 10;

export const COMBO_MS = 500;

/** The combo after a click: it grows while clicks follow each other closely enough. */
export function nextCombo(combo: number, sinceLastMs: number, extraMs = 0): number {
  return sinceLastMs <= COMBO_MS + extraMs ? combo + 1 : 1;
}

/** ×1 for a lone click, up to ×3 after forty in a row. */
export function comboMultiplier(combo: number): number {
  return 1 + Math.min(40, Math.max(0, combo)) / 20;
}

export const MAX_CLICKS_PER_SECOND = 12;

/** Whether a click at `now` counts: no more than twelve in any second. */
export function countsClick(recentClicks: readonly number[], now: number): boolean {
  return recentClicks.filter((at) => now - at < 1000).length < MAX_CLICKS_PER_SECOND;
}

/** Damage of a click (or of `times` clicks' worth). */
export function clickDamage(strength: number, combo: number, times = 1): number {
  return Math.round(strength * comboMultiplier(combo) * times);
}

export interface TimingWindows {
  /** Within this of the beat: perfect. */
  readonly perfectMs: number;
  /** Within this: good. */
  readonly goodMs: number;
  /** How long a circle's ring takes to close. */
  readonly approachMs: number;
  /** How long a weak point glows. */
  readonly weakPointMs: number;
}

export function timingWindows(agility: number): TimingWindows {
  const wider = 1 + agilityBonus(agility);
  return {
    perfectMs: Math.round(70 * wider),
    goodMs: Math.round(150 * wider),
    approachMs: Math.round(950 * wider),
    weakPointMs: Math.round(1500 * wider),
  };
}

export type Judgement = 'perfect' | 'good' | 'miss';

/** A tap on a circle, `offsetMs` from its beat (early is negative). */
export function judge(offsetMs: number, windows: TimingWindows): Judgement {
  const off = Math.abs(offsetMs);
  return off <= windows.perfectMs ? 'perfect' : off <= windows.goodMs ? 'good' : 'miss';
}

/** Damage of a judged circle, in clicks. */
export const JUDGED_HITS: Readonly<Record<Judgement, number>> = { perfect: 8, good: 3, miss: 0 };

/** Damage of a weak point, in clicks. */
export const WEAK_POINT_HITS = 5;

/** Damage of the pet's ability (rare guardians and up), in clicks, and how often it is ready. */
export const ABILITY_HITS = 25;
export const ABILITY_COOLDOWN_MS = 12_000;

export interface Circle {
  readonly id: number;
  /** Where on the guardian, 0…1 across and down. */
  readonly x: number;
  readonly y: number;
  /** The beat: when the ring closes on the circle. */
  readonly at: number;
}

/** An attack: circles one after another, never right on top of each other. */
export function circleWave(
  random: Random,
  startAt: number,
  count: number,
  spacingMs: number,
): Circle[] {
  const circles: Circle[] = [];
  for (let i = 0; i < count; i++) {
    let x = 0.5;
    let y = 0.5;
    for (let attempt = 0; attempt < 20; attempt++) {
      x = 0.15 + random() * 0.7;
      y = 0.18 + random() * 0.64;
      const last = circles.at(-1);
      if (!last || Math.hypot(last.x - x, last.y - y) > 0.25) break;
    }
    circles.push({ id: startAt + i, x, y, at: startAt + i * spacingMs });
  }
  return circles;
}

/** Where a weak point glows, 0…1 across and down. */
export function weakPointAt(random: Random): { readonly x: number; readonly y: number } {
  return { x: 0.15 + random() * 0.7, y: 0.2 + random() * 0.6 };
}

/** Stars of a won fight by the time left: half of it or more — three, a quarter — two, any — one. */
export function fightStars(won: boolean, timeLeftMs: number, durationMs: number): Stars {
  if (!won) return 0;
  const left = timeLeftMs / durationMs;
  return left >= 0.5 ? 3 : left >= 0.25 ? 2 : 1;
}

/** A short fight: the elite guard (with a shield) or a mimic. */
export interface QuickFight {
  readonly hp: number;
  readonly durationMs: number;
  readonly shield: boolean;
}

export function eliteFight(key: KeyRarity): QuickFight {
  return { hp: [450, 650, 900, 1200][TIER[key]] ?? 650, durationMs: 15_000, shield: true };
}

export const MIMIC_FIGHT: QuickFight = { hp: 320, durationMs: 9000, shield: false };

export type ShieldState = 'down' | 'soon' | 'up';

/** A quick fight's shield: up for a second in every three, with half a second's warning. */
export function quickShield(elapsedMs: number): ShieldState {
  const cycle = ((elapsedMs % 3000) + 3000) % 3000;
  return cycle >= 2000 ? 'up' : cycle >= 1500 ? 'soon' : 'down';
}

/** The legendary guardian's shield: a warning, then up, then a counter window with double damage. */
export const SHIELD_WARNING_MS = 600;
export const SHIELD_UP_MS = 1500;
export const COUNTER_MS = 2000;

export function guardianStashes(): StashSpot[] {
  return [{ stash: 'guardianChest', needsStars: 1 }];
}

export function eliteStashes(): StashSpot[] {
  return [
    { stash: 'sack', needsStars: 0 },
    { stash: 'chest', needsStars: 1 },
  ];
}

/** A generator for the fight's own randomness (weak points, circles). */
export function fightRandom(seed: number): Random {
  return seeded(seed + 31);
}
