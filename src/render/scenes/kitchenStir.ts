import { clamp, smoothstep, TAU } from '../core/math';
import type { Point } from '../core/paint';

/*
 * How Pufek stirs the potion — the moves alone, without the pictures (those are in
 * `kitchenPufek.ts`). The two paintings the stirring was made from are its two ends: at the
 * start of each turn the spoon leans far to the left and Pufek frowns at the potion
 * (`docs/kuchnia-mieszanie-1.jpg`); half a turn later it leans to the right and he smiles
 * (`docs/kuchnia-mieszanie-2.jpg`). In between, the bowl goes round in the potion and the
 * handle sweeps across, coming towards us on the way right and going away on the way back.
 */

/** Seconds for one turn of the spoon. */
export const STIR_SECONDS = 2.6;
/** How far the spoon turns from its far-left to its far-right lean (radians, clockwise). */
export const STIR_SWING = (44 * Math.PI) / 180;
/** How far the bowl goes along and across the potion (scene units). */
const BOWL_ALONG = 7;
const BOWL_ACROSS = 2.4;
/**
 * How much shorter the spoon looks halfway across, leaning towards us or away: enough for its
 * handle to pass below his face, not in front of his eyes.
 */
const LEAN_SQUASH = 0.32;

export interface StirPose {
  /** 0…1 through the turn: 0 far left (as painted), 0.5 far right. */
  readonly turn: number;
  /** The spoon's turn from its painted lean, clockwise (radians). */
  readonly angle: number;
  /** How far the bowl has moved from its painted place (scene units). */
  readonly shift: Point;
  /** The spoon's height against its painted height (below 1 when it leans to or from us). */
  readonly squash: number;
  /** Sideways speed of the bowl, −1 (to the left, fastest) … 1 (to the right, fastest). */
  readonly sweep: number;
}

export function stirPose(t: number): StirPose {
  const turn = (((t / STIR_SECONDS) % 1) + 1) % 1;
  const a = TAU * turn;
  // 0 at the far left, 1 at the far right; the same speed all the way round
  const side = (1 - Math.cos(a)) / 2;
  return {
    turn,
    angle: STIR_SWING * side,
    shift: [BOWL_ALONG * side, BOWL_ACROSS * Math.sin(a)],
    squash: 1 - LEAN_SQUASH * Math.abs(Math.sin(a)),
    sweep: Math.sin(a),
  };
}

/** Turns in one round of faces: he frowns at the potion through one of them, smiles in the rest. */
const FACE_TURNS = 3;
const FACE_ROUND = FACE_TURNS * STIR_SECONDS;
/**
 * When he frowns (seconds into the round): from just before the second turn begins (so the
 * spoon is far left, as in the first painting) until it is three quarters through.
 */
export const FROWN_FROM = 0.9 * STIR_SECONDS;
export const FROWN_TO = 1.75 * STIR_SECONDS;
/** How long one face takes to turn into the other (seconds), with his eyes shut meanwhile. */
const FACE_CHANGE = 0.12;

const inRound = (t: number) => ((t % FACE_ROUND) + FACE_ROUND) % FACE_ROUND;

/** 0 = the focused face of the first painting (a little frown), 1 = the smile of the second. */
export function smileAt(t: number): number {
  const k = inRound(t);
  const frown =
    smoothstep((k - FROWN_FROM + FACE_CHANGE / 2) / FACE_CHANGE) *
    smoothstep((FROWN_TO + FACE_CHANGE / 2 - k) / FACE_CHANGE);
  return clamp(1 - frown);
}

/**
 * Blinks (seconds into the round, and how long the eyes stay shut): a slow one each time the
 * face changes, so the change happens behind closed eyes, and a quick one now and then.
 */
const BLINKS: readonly (readonly [at: number, shut: number])[] = [
  [FROWN_FROM, 0.2],
  [FROWN_TO, 0.2],
  [0.95, 0.06],
  [6.1, 0.06],
];
/** Seconds the eyelids take to close (and to open again). */
const LID = 0.06;

/** How shut his eyes are: 0 open … 1 shut. */
export function eyesShutAt(t: number): number {
  const k = inRound(t);
  let shut = 0;
  for (const [at, hold] of BLINKS) {
    for (const c of [at - FACE_ROUND, at, at + FACE_ROUND]) {
      const d = Math.abs(k - c) - hold / 2;
      shut = Math.max(shut, d <= 0 ? 1 : smoothstep(1 - d / LID));
    }
  }
  return shut;
}
