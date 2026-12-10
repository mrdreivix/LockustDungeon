import { clamp, smoothstep } from '../core/math';
import type { Point } from '../core/paint';
import type { Rect } from '../core/scene';

/*
 * Things in the salon that react when the player points at them with the mouse, or taps them:
 * the fire flares up, the desk lamp shines brighter, a sprout pops out of the empty pot…
 * The screen keeps the pointing as a list of `SpotFocus` moments in the scene's props; the scene
 * works out from them how strongly, and for how long, each thing has been reacting.
 */

export type SalonSpot =
  | 'sprout'
  | 'clock'
  | 'trophy'
  | 'calendar'
  | 'portrait'
  | 'candles'
  | 'garland'
  | 'deskLamp'
  | 'books'
  | 'window'
  | 'map'
  | 'lantern'
  | 'plant'
  | 'pufek'
  | 'armchair'
  | 'fire';

/** One moment of attention: the mouse pointer over a spot, or a tap. Times are scene seconds. */
export interface SpotFocus {
  readonly spot: SalonSpot;
  /** When the pointer came over the spot, or it was tapped. */
  readonly since: number;
  /** When it ends: the pointer left, or a tap's show is over. `null` while still pointed at. */
  readonly until: number | null;
}

export interface SpotReaction {
  /** 0 … 1: eases in when the spot is pointed at, and out after the pointer leaves. */
  readonly level: number;
  /** Seconds since the reaction (re)started; `Infinity` in a still picture (reduced motion). */
  readonly age: number;
}

/** Seconds a reaction takes to build up, and to die away. */
export const REACTION_IN = 0.3;
export const REACTION_OUT = 0.8;

const NO_REACTION: SpotReaction = { level: 0, age: Infinity };

interface Oval {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}

type Area = Oval | Rect;

/**
 * Where each thing can be pointed at, measured on the painting (scene units). Where areas
 * overlap, the earlier spot wins, so small things sit before the big ones around them. The
 * calendar has no area here: it is a real button over the picture, which reports the pointer
 * itself (and Pufek still glances at it).
 */
const SPOT_AREAS: readonly (readonly [SalonSpot, readonly Area[]])[] = [
  ['sprout', [{ x: 535, y: 378, rx: 17, ry: 17 }]],
  [
    'clock',
    [
      { x: 387.5, y: 145.5, rx: 58, ry: 58 },
      { x: 387.5, y: 228, rx: 20, ry: 36 },
    ],
  ],
  ['trophy', [{ x: 202, y: 272, rx: 32, ry: 28 }]],
  ['portrait', [{ x: 111, y: 257, rx: 40, ry: 42 }]],
  [
    'candles',
    [
      { x: 25, y: 262, rx: 24, ry: 40 },
      { x: 298, y: 270, rx: 17, ry: 30 },
    ],
  ],
  [
    'garland',
    [
      { x: 55, y: 52, rx: 70, ry: 24 },
      { x: 190, y: 64, rx: 75, ry: 22 },
      { x: 305, y: 46, rx: 48, ry: 22 },
      { x: 430, y: 62, rx: 85, ry: 22 },
      { x: 570, y: 54, rx: 65, ry: 22 },
      { x: 700, y: 60, rx: 85, ry: 24 },
    ],
  ],
  [
    'deskLamp',
    [
      { x: 697, y: 410, rx: 42, ry: 34 },
      { x: 745, y: 455, rx: 16, ry: 52 },
      { x: 742, y: 504, rx: 32, ry: 13 },
    ],
  ],
  ['books', [{ x: 612, y: 465, rx: 70, ry: 44 }]],
  ['window', [{ x: 505, y: 122, width: 242, height: 272 }]],
  ['map', [{ x: 50, y: 105, width: 223, height: 157 }]],
  ['lantern', [{ x: 104, y: 762, rx: 38, ry: 74 }]],
  ['plant', [{ x: 722, y: 690, rx: 62, ry: 110 }]],
  ['pufek', [{ x: 413, y: 540, rx: 108, ry: 118 }]],
  ['armchair', [{ x: 415, y: 762, rx: 170, ry: 52 }]],
  ['fire', [{ x: 0, y: 330, width: 258, height: 362 }]],
];

/** Where Pufek glances when something reacts (he himself has no entry: he looks at the player). */
export const SPOT_GAZE: Readonly<Record<Exclude<SalonSpot, 'pufek'>, Point>> = {
  sprout: [535, 372],
  clock: [387, 150],
  trophy: [202, 270],
  calendar: [257, 278],
  portrait: [111, 257],
  candles: [150, 262],
  garland: [400, 55],
  deskLamp: [697, 415],
  books: [612, 465],
  window: [626, 258],
  map: [160, 183],
  lantern: [104, 762],
  plant: [722, 690],
  armchair: [440, 805],
  fire: [128, 575],
};

/**
 * The tappable place around the books on the shelf, which open the alchemist's book (scene
 * units): the painted books and a little more, for fingers.
 */
export const SALON_BOOKS_SPOT: Rect = { x: 522, y: 420, width: 154, height: 96 };

/** Where its tag goes (fractions of the spot): under the shelf, clear of Pufek's hat. */
export const SALON_BOOKS_TAG: readonly [number, number] = [0.68, 1.08];

/** Pufek at the desk, while he studies: he comes before the books and the lamp around him. */
const PUFEK_AT_DESK: Area = { x: 622, y: 500, rx: 62, ry: 100 };

/** The spot under a point of the scene, if any; `atDesk` while Pufek studies at the desk. */
export function salonSpotAt([x, y]: Point, atDesk = false): SalonSpot | null {
  if (atDesk && contains(PUFEK_AT_DESK, x, y)) return 'pufek';
  for (const [spot, areas] of SPOT_AREAS) {
    if (atDesk && spot === 'pufek') continue;
    if (areas.some((area) => contains(area, x, y))) return spot;
  }
  return null;
}

function contains(area: Area, x: number, y: number): boolean {
  if ('rx' in area) {
    const dx = (x - area.x) / area.rx;
    const dy = (y - area.y) / area.ry;
    return dx * dx + dy * dy <= 1;
  }
  return x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height;
}

/**
 * How a spot reacts at time `t`: as strongly as its strongest moment of attention, timed from
 * the latest one (a new tap starts the little show over without dimming it).
 */
export function spotReaction(
  focuses: readonly SpotFocus[] | undefined,
  spot: SalonSpot,
  t: number,
): SpotReaction {
  let level = 0;
  let since = -Infinity;
  let found = false;
  for (const focus of focuses ?? []) {
    if (focus.spot !== spot) continue;
    found = true;
    level = Math.max(level, focusLevel(focus, t));
    since = Math.max(since, focus.since);
  }
  if (!found || level <= 0) return NO_REACTION;
  return { level, age: Math.max(0, t - since) };
}

/**
 * What Pufek looks at: the thing pointed at or tapped last, while it still reacts (`level`
 * says how much — his gaze follows it in and out).
 */
export function lookedAtSpot(
  focuses: readonly SpotFocus[] | undefined,
  t: number,
): { readonly spot: SalonSpot; readonly level: number } | null {
  let latest: { spot: SalonSpot; level: number; since: number } | null = null;
  for (const focus of focuses ?? []) {
    const level = focusLevel(focus, t);
    if (level > 0 && focus.since >= (latest?.since ?? -Infinity)) {
      latest = { spot: focus.spot, level, since: focus.since };
    }
  }
  return latest && { spot: latest.spot, level: latest.level };
}

function focusLevel(focus: SpotFocus, t: number): number {
  const rise = smoothstep((t - focus.since) / REACTION_IN);
  const fall = focus.until === null ? 0 : smoothstep((t - focus.until) / REACTION_OUT);
  return rise * (1 - fall);
}

/** 0 … 1 through a repeating show of `period` seconds; `still` in a still picture. */
export function showPhase(age: number, period: number, still = 0.5): number {
  return Number.isFinite(age) ? (age % period) / period : still;
}

/** 0 … 1 through a one-off show of `duration` seconds (finished in a still picture). */
export function showOnce(age: number, duration: number): number {
  return Number.isFinite(age) ? clamp(age / duration) : 1;
}
