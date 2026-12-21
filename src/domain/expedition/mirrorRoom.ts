import type { KeyRarity } from '../keys';
import { chance, seeded } from './random';
import { TIER, type Stars, type StashSpot } from './rooms';

/*
 * The mirror room, a puzzle: light comes in from the left onto a floor of mirrors, and every
 * mirror can be turned (╱ or ╲). Turn them so that the light reaches the crystal on the edge. The
 * quicker, the more stars; a hint (from a while in) turns one wrong mirror, for a star less. A
 * rarer key brings a bigger floor.
 */

export type Mirror = 'empty' | 'slash' | 'backslash';
export type Side = 'top' | 'right' | 'bottom' | 'left';

/** A place on the edge of the floor: a side, and the row or column along it. */
export interface Exit {
  readonly side: Side;
  readonly index: number;
}

export interface MirrorPuzzle {
  readonly size: number;
  /** Row by row. */
  readonly cells: readonly Mirror[];
  /** The light comes in from the left, along this row. */
  readonly sourceRow: number;
  /** Where the crystal is. */
  readonly target: Exit;
}

export function mirrorSize(key: KeyRarity): number {
  return [3, 4, 4, 5][TIER[key]] ?? 4;
}

export function mirrorLimitMs(key: KeyRarity): number {
  return [45_000, 60_000, 50_000, 75_000][TIER[key]] ?? 60_000;
}

/** From when on a hint may be asked for. */
export const HINT_AFTER_MS = 15_000;

type Direction = 'up' | 'right' | 'down' | 'left';

const STEP: Readonly<Record<Direction, readonly [number, number]>> = {
  up: [-1, 0],
  right: [0, 1],
  down: [1, 0],
  left: [0, -1],
};

const BOUNCE: Readonly<Record<'slash' | 'backslash', Readonly<Record<Direction, Direction>>>> = {
  slash: { right: 'up', up: 'right', left: 'down', down: 'left' },
  backslash: { right: 'down', down: 'right', left: 'up', up: 'left' },
};

/** The cells the light passes, in order, how many mirrors turned it, and where it leaves the floor. */
export function traceBeam(puzzle: Pick<MirrorPuzzle, 'size' | 'cells' | 'sourceRow'>): {
  path: number[];
  bounces: number;
  exit: Exit;
} {
  const { size, cells } = puzzle;
  let row = puzzle.sourceRow;
  let column = 0;
  let direction: Direction = 'right';
  const path: number[] = [];
  let bounces = 0;
  // light that came in from an edge always leaves through one, so this never runs out
  for (let steps = 0; steps < size * size * 4; steps++) {
    const index = row * size + column;
    path.push(index);
    const cell = cells[index] ?? 'empty';
    if (cell !== 'empty') {
      direction = BOUNCE[cell][direction];
      bounces += 1;
    }
    const [down, right] = STEP[direction];
    row += down;
    column += right;
    if (row < 0) return { path, bounces, exit: { side: 'top', index: column } };
    if (row >= size) return { path, bounces, exit: { side: 'bottom', index: column } };
    if (column < 0) return { path, bounces, exit: { side: 'left', index: row } };
    if (column >= size) return { path, bounces, exit: { side: 'right', index: row } };
  }
  return { path, bounces, exit: { side: 'left', index: puzzle.sourceRow } };
}

export function solved(puzzle: MirrorPuzzle): boolean {
  const { exit } = traceBeam(puzzle);
  return exit.side === puzzle.target.side && exit.index === puzzle.target.index;
}

export function turnMirror(puzzle: MirrorPuzzle, index: number): MirrorPuzzle {
  const cell = puzzle.cells[index];
  if (cell === undefined || cell === 'empty') return puzzle;
  const cells = [...puzzle.cells];
  cells[index] = cell === 'slash' ? 'backslash' : 'slash';
  return { ...puzzle, cells };
}

/**
 * A puzzle that has a way: mirrors are set at random until the light turns at least three times
 * and leaves anywhere but where it came in; that exit gets the crystal. Then the mirrors are
 * turned at random until the light misses it.
 */
export function mirrorPuzzle(
  seed: number,
  size: number,
): { puzzle: MirrorPuzzle; solution: Mirror[] } {
  const random = seeded(seed);
  for (let attempt = 0; attempt < 400; attempt++) {
    const sourceRow = Math.floor(random() * size);
    const cells: Mirror[] = Array.from({ length: size * size }, () =>
      chance(random, 0.62) ? (chance(random, 0.5) ? 'slash' : 'backslash') : 'empty',
    );
    const { bounces, exit } = traceBeam({ size, cells, sourceRow });
    if (bounces < 3 || (exit.side === 'left' && exit.index === sourceRow)) continue;
    for (let scramble = 0; scramble < 50; scramble++) {
      const mixed = cells.map((cell) =>
        cell === 'empty' ? cell : chance(random, 0.5) ? 'slash' : 'backslash',
      );
      const puzzle: MirrorPuzzle = { size, cells: mixed, sourceRow, target: exit };
      if (!solved(puzzle)) return { puzzle, solution: cells };
    }
  }
  // a fallback that always works: one mirror sends the light up through the top
  const cells: Mirror[] = Array.from({ length: size * size }, () => 'empty');
  cells[0] = 'backslash';
  return {
    puzzle: { size, cells, sourceRow: 0, target: { side: 'top', index: 0 } },
    solution: cells.map((cell) => (cell === 'backslash' ? 'slash' : cell)),
  };
}

/** A mirror not yet turned as in the solution (to turn as a hint), or none. */
export function mirrorHint(puzzle: MirrorPuzzle, solution: readonly Mirror[]): number | null {
  const index = puzzle.cells.findIndex((cell, i) => cell !== 'empty' && cell !== solution[i]);
  return index === -1 ? null : index;
}

/** Stars by time — within a third of the limit three, two thirds two, at all one — and a star less a hint. */
export function mirrorStars(
  elapsedMs: number,
  limitMs: number,
  done: boolean,
  hints: number,
): Stars {
  if (!done) return 0;
  const byTime = elapsedMs <= limitMs / 3 ? 3 : elapsedMs <= (limitMs * 2) / 3 ? 2 : 1;
  return Math.max(1, byTime - hints) as Stars;
}

/** The stashes: a sack and a cabinet, and the crystal itself once the light has reached it. */
export function mirrorStashes(): StashSpot[] {
  return [
    { stash: 'sack', needsStars: 0 },
    { stash: 'cabinet', needsStars: 0 },
    { stash: 'crystal', needsStars: 1 },
  ];
}
