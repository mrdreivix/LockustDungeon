import type { GuardianId } from './golemFight';
import { rollFrom } from './random';
import { agilityBonus } from './rooms';

/*
 * What a guardian does back. While its shield holds, every few seconds it makes a move, and the
 * move shows itself coming:
 *
 * - turbo: it charges a big blow, and a rune lights up over it. Drawing the rune (its glowing
 *   nodes, one after another) breaks the blow, and the guardian reels: its shield breaks. Too
 *   slow, and the blow lands: it costs seconds of the level's clock.
 * - heal: orbs of life float around it; every orb not popped in time heals it. Popping them all
 *   ends the move at once.
 * - volley: shards fly at the player one after another, each to a golden ring on the floor (one
 *   of three lanes). A tap on the ring as the shard reaches it knocks it away; a tap right on
 *   time sends it back at the guardian. A shard that gets through costs a second or two.
 * - dark: the light goes out. The lantern and the spells are dead and the weak point is hidden
 *   until a tap in the dark finds the light hiding somewhere on the screen.
 *
 * A guardian stunned (its shield broken) or frozen makes no move, and a turbo blow or a volley
 * still to come stops then. Places here are shares (0…1) of an area the screen picks: the rune's
 * area over the guardian, the orbs' area around it, the stage for the light.
 */

export type MoveKind = 'turbo' | 'heal' | 'volley' | 'dark';

export interface Spot {
  readonly x: number;
  readonly y: number;
}

export interface TurboMove {
  readonly kind: 'turbo';
  readonly from: number;
  /** When the blow lands. */
  readonly until: number;
  readonly nodes: readonly Spot[];
  /** How many nodes the player has drawn through so far, in order. */
  readonly reached: number;
  /** The time it takes off the level's clock if it lands (ms). */
  readonly cost: number;
}

export interface Orb extends Spot {
  readonly id: number;
  readonly popped: boolean;
}

export interface HealMove {
  readonly kind: 'heal';
  readonly from: number;
  /** When the orbs left go back into the guardian. */
  readonly until: number;
  readonly orbs: readonly Orb[];
}

export type ShotState = 'waiting' | 'flying' | 'blocked' | 'countered' | 'hit' | 'dropped';

/** The golden rings a shard can fly to: left, middle, right. */
export type Lane = 0 | 1 | 2;

export interface Shot {
  readonly id: number;
  readonly lane: Lane;
  readonly firedAt: number;
  /** When it reaches its ring. */
  readonly arriveAt: number;
  readonly state: ShotState;
  /** When it was knocked away, sent back, landed or dropped. */
  readonly endedAt: number | null;
}

export interface VolleyMove {
  readonly kind: 'volley';
  readonly from: number;
  readonly shots: readonly Shot[];
  /** The time a shard that gets through takes off the clock (ms). */
  readonly cost: number;
  /** A tap too early leaves the guard open until then. */
  readonly guardFrom: number;
  /** A tap from `early` before a shard arrives until `late` after it knocks it away… */
  readonly early: number;
  readonly late: number;
  /** …and one this close to the arrival sends it back. */
  readonly perfect: number;
}

export interface DarkMove {
  readonly kind: 'dark';
  readonly from: number;
  /** When the light comes back by itself. */
  readonly until: number;
  /** Where the light hides. */
  readonly light: Spot;
}

export type GuardianMove = TurboMove | HealMove | VolleyMove | DarkMove;

/** The moves of each guardian, in the order it makes them (then from the first again). */
export const GUARDIAN_MOVES: Readonly<Record<GuardianId, readonly MoveKind[]>> = {
  golem: ['turbo'],
  mushroom: ['heal', 'turbo'],
  beetle: ['volley', 'turbo'],
  forge: ['turbo', 'volley'],
  dragon: ['dark', 'volley', 'turbo'],
  // the keeper shows them all, one of each, in the order his lesson explains them
  keeper: ['turbo', 'heal', 'volley', 'dark'],
};

/** From the second round of guardians on, each also makes moves it did not have. */
const MORE_MOVES: Readonly<Record<GuardianId, readonly MoveKind[]>> = {
  golem: ['volley', 'heal'],
  mushroom: ['volley'],
  beetle: ['heal'],
  forge: ['dark'],
  dragon: ['heal'],
  keeper: [],
};

/** Levels 1–5 are the first round of guardians, 6–10 the second, then the third (the hardest). */
export function roundOf(level: number): 0 | 1 | 2 {
  const round = Math.floor((Math.max(1, level) - 1) / 5);
  return round <= 0 ? 0 : round === 1 ? 1 : 2;
}

export function guardianMoves(id: GuardianId, level: number): readonly MoveKind[] {
  return roundOf(level) === 0 ? GUARDIAN_MOVES[id] : [...GUARDIAN_MOVES[id], ...MORE_MOVES[id]];
}

/** The first move comes this long into a level; the next ones this long after the last ended. */
export const FIRST_MOVE_MS = 6000;
export const MOVE_GAP_MS = [9000, 7500, 6500] as const;

/** A turbo blow gives this long, and as much again for every node of its rune. */
export const TURBO_BASE_MS = 1200;
export const TURBO_NODE_MS = [700, 600, 520] as const;
/** What a blow that lands takes off the clock. */
export const TURBO_COST_MS = [5000, 6000, 7000] as const;

export const HEAL_MS = [3400, 3000, 2700] as const;
export const HEAL_ORBS = [4, 5, 6] as const;
/** Every orb left heals this share of the guardian's life. */
export const HEAL_ORB_SHARE = 0.07;

export const VOLLEY_SHOTS = [3, 4, 5] as const;
/** Between two shards, and how long one flies. */
export const VOLLEY_GAP_MS = [950, 820, 700] as const;
export const VOLLEY_FLIGHT_MS = [1350, 1150, 1000] as const;
/** What a shard that gets through takes off the clock. */
export const SHOT_COST_MS = 2000;
export const GUARD_EARLY_MS = 240;
export const GUARD_LATE_MS = 90;
export const GUARD_PERFECT_MS = 70;
export const WHIFF_MS = 350;
/** A shard sent back strikes for this many taps. */
export const COUNTER_TAPS = 4;

export const DARK_MS = [12000, 11000, 10000] as const;

export type RuneSize = 3 | 4 | 5 | 6;

/**
 * The runes a turbo blow is broken with, by the number of their nodes, in a unit square: a V and
 * its kin first, then Z, N, a lightning bolt and a C, then W, M and spirals, then double zigzags.
 * Each can also come mirrored or the other way round.
 */
export const RUNES: Readonly<Record<RuneSize, readonly (readonly Spot[])[]>> = {
  3: [
    [
      { x: 0.1, y: 0.15 },
      { x: 0.5, y: 0.85 },
      { x: 0.9, y: 0.15 },
    ],
    [
      { x: 0.1, y: 0.85 },
      { x: 0.5, y: 0.15 },
      { x: 0.9, y: 0.85 },
    ],
    [
      { x: 0.15, y: 0.1 },
      { x: 0.15, y: 0.9 },
      { x: 0.85, y: 0.9 },
    ],
    [
      { x: 0.1, y: 0.75 },
      { x: 0.85, y: 0.8 },
      { x: 0.55, y: 0.15 },
    ],
  ],
  4: [
    [
      { x: 0.1, y: 0.15 },
      { x: 0.9, y: 0.15 },
      { x: 0.1, y: 0.85 },
      { x: 0.9, y: 0.85 },
    ],
    [
      { x: 0.1, y: 0.85 },
      { x: 0.1, y: 0.15 },
      { x: 0.9, y: 0.85 },
      { x: 0.9, y: 0.15 },
    ],
    [
      { x: 0.8, y: 0.05 },
      { x: 0.2, y: 0.38 },
      { x: 0.8, y: 0.62 },
      { x: 0.2, y: 0.95 },
    ],
    [
      { x: 0.9, y: 0.15 },
      { x: 0.15, y: 0.15 },
      { x: 0.15, y: 0.85 },
      { x: 0.9, y: 0.85 },
    ],
  ],
  5: [
    [
      { x: 0.05, y: 0.15 },
      { x: 0.28, y: 0.85 },
      { x: 0.5, y: 0.3 },
      { x: 0.72, y: 0.85 },
      { x: 0.95, y: 0.15 },
    ],
    [
      { x: 0.05, y: 0.85 },
      { x: 0.28, y: 0.15 },
      { x: 0.5, y: 0.7 },
      { x: 0.72, y: 0.15 },
      { x: 0.95, y: 0.85 },
    ],
    [
      { x: 0.15, y: 0.1 },
      { x: 0.85, y: 0.1 },
      { x: 0.85, y: 0.5 },
      { x: 0.15, y: 0.5 },
      { x: 0.15, y: 0.95 },
    ],
    [
      { x: 0.5, y: 0.05 },
      { x: 0.1, y: 0.45 },
      { x: 0.5, y: 0.95 },
      { x: 0.9, y: 0.45 },
      { x: 0.5, y: 0.5 },
    ],
  ],
  6: [
    [
      { x: 0.1, y: 0.05 },
      { x: 0.9, y: 0.05 },
      { x: 0.1, y: 0.5 },
      { x: 0.9, y: 0.5 },
      { x: 0.1, y: 0.95 },
      { x: 0.9, y: 0.95 },
    ],
    [
      { x: 0.05, y: 0.9 },
      { x: 0.05, y: 0.1 },
      { x: 0.5, y: 0.6 },
      { x: 0.95, y: 0.1 },
      { x: 0.95, y: 0.9 },
      { x: 0.5, y: 0.95 },
    ],
    [
      { x: 0.5, y: 0.05 },
      { x: 0.92, y: 0.35 },
      { x: 0.76, y: 0.92 },
      { x: 0.24, y: 0.92 },
      { x: 0.08, y: 0.35 },
      { x: 0.5, y: 0.5 },
    ],
    [
      { x: 0.08, y: 0.1 },
      { x: 0.36, y: 0.9 },
      { x: 0.64, y: 0.1 },
      { x: 0.92, y: 0.9 },
      { x: 0.92, y: 0.4 },
      { x: 0.55, y: 0.55 },
    ],
  ],
};

/** Level 1 has the three-node runes; then four, five in the second round, six in the third. */
export function runeSize(level: number): RuneSize {
  if (level <= 1) return 3;
  const round = roundOf(level);
  return round === 0 ? 4 : round === 1 ? 5 : 6;
}

export interface MoveContext {
  readonly level: number;
  readonly now: number;
  readonly agility: number;
  /** The fight's random generator; the move comes back with the next state of it. */
  readonly rng: number;
}

/** A new move, and the generator's next state. */
export function makeMove(kind: MoveKind, context: MoveContext): readonly [GuardianMove, number] {
  const round = roundOf(context.level);
  // the player's own windows widen with agility
  const wider = 1 + agilityBonus(context.agility);
  let rng = context.rng;
  const draw = (): number => {
    const [value, next] = rollFrom(rng);
    rng = next;
    return value;
  };
  const { now } = context;
  switch (kind) {
    case 'turbo': {
      const size = runeSize(context.level);
      const shapes = RUNES[size];
      let nodes = shapes[Math.floor(draw() * shapes.length)] ?? shapes[0] ?? [];
      if (draw() < 0.5) nodes = nodes.map((node) => ({ x: 1 - node.x, y: node.y }));
      if (draw() < 0.5) nodes = [...nodes].reverse();
      const ms = (TURBO_BASE_MS + TURBO_NODE_MS[round] * nodes.length) * wider;
      return [
        {
          kind,
          from: now,
          until: now + Math.round(ms),
          nodes,
          reached: 0,
          cost: TURBO_COST_MS[round],
        },
        rng,
      ];
    }
    case 'heal': {
      const spots = scattered(HEAL_ORBS[round], 0.3, draw);
      return [
        {
          kind,
          from: now,
          until: now + Math.round(HEAL_MS[round] * wider),
          orbs: spots.map((spot, id) => ({ ...spot, id, popped: false })),
        },
        rng,
      ];
    }
    case 'volley': {
      const gap = VOLLEY_GAP_MS[round];
      const flight = VOLLEY_FLIGHT_MS[round];
      // each shard to a lane, never the same one twice in a row
      let lane: Lane = Math.floor(draw() * 3) as Lane;
      const shots: Shot[] = Array.from({ length: VOLLEY_SHOTS[round] }, (_, id) => {
        if (id > 0) lane = ((lane + 1 + Math.floor(draw() * 2)) % 3) as Lane;
        const firedAt = now + 450 + Math.round(id * gap);
        return {
          id,
          lane,
          firedAt,
          arriveAt: firedAt + Math.round(flight),
          state: 'waiting',
          endedAt: null,
        };
      });
      return [
        {
          kind,
          from: now,
          shots,
          cost: SHOT_COST_MS,
          guardFrom: now,
          early: Math.round(GUARD_EARLY_MS * wider),
          late: Math.round(GUARD_LATE_MS * wider),
          perfect: Math.round(GUARD_PERFECT_MS * wider),
        },
        rng,
      ];
    }
    case 'dark':
      return [
        {
          kind,
          from: now,
          until: now + Math.round(DARK_MS[round] * wider),
          light: { x: 0.08 + draw() * 0.84, y: 0.08 + draw() * 0.84 },
        },
        rng,
      ];
  }
}

/** `count` places in a unit square, at least `apart` from each other (as far as they fit). */
function scattered(count: number, apart: number, draw: () => number): Spot[] {
  const spots: Spot[] = [];
  let distance = apart;
  for (let tries = 0; spots.length < count && tries < 400; tries++) {
    if (tries > 0 && tries % 80 === 0) distance *= 0.85;
    const spot = { x: 0.06 + draw() * 0.88, y: 0.06 + draw() * 0.88 };
    if (spots.every((other) => Math.hypot(other.x - spot.x, other.y - spot.y) >= distance)) {
      spots.push(spot);
    }
  }
  return spots;
}

/** The shard of a volley a guard would meet right now, if any. */
export function shotInReach(move: VolleyMove, now: number): Shot | null {
  return (
    move.shots.find(
      (shot) =>
        shot.state === 'flying' &&
        now >= shot.arriveAt - move.early &&
        now <= shot.arriveAt + move.late,
    ) ?? null
  );
}
