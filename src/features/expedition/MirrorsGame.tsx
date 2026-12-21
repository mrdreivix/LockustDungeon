import { useEffect, useMemo, useRef, useState } from 'react';
import {
  HINT_AFTER_MS,
  mirrorHint,
  mirrorLimitMs,
  mirrorPuzzle,
  mirrorSize,
  mirrorStars,
  solved,
  traceBeam,
  turnMirror,
  type Exit,
  type MirrorPuzzle,
} from '../../domain/expedition/mirrorRoom';
import type { Stars } from '../../domain/expedition/rooms';
import type { KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { useFrameClock } from './clock';
import styles from './Expedition.module.css';

export interface MirrorsResult {
  readonly stars: Stars;
  readonly solved: boolean;
  readonly seconds: number;
  readonly hints: number;
}

/** How long the lit crystal is shown before the room moves on. */
const SHOW_END_MS = 1300;

/** The middle of a place on the edge, in cells of the board with its border (size + 2 across). */
function edgePoint(exit: Exit, size: number): readonly [number, number] {
  if (exit.side === 'top') return [exit.index + 1.5, 0.5];
  if (exit.side === 'bottom') return [exit.index + 1.5, size + 1.5];
  if (exit.side === 'left') return [0.5, exit.index + 1.5];
  return [size + 1.5, exit.index + 1.5];
}

/** The light's way as points: from the lamp through the middles of the cells it passes, out to the edge. */
function beamPoints(puzzle: MirrorPuzzle): string {
  const { path, exit } = traceBeam(puzzle);
  const points: (readonly [number, number])[] = [
    [0.5, puzzle.sourceRow + 1.5],
    ...path.map(
      (index) => [(index % puzzle.size) + 1.5, Math.floor(index / puzzle.size) + 1.5] as const,
    ),
    edgePoint(exit, puzzle.size),
  ];
  return points.map(([x, y]) => `${x},${y}`).join(' ');
}

/**
 * The mirror floor: the lamp on the left edge, the crystal somewhere on the edge, and mirrors to
 * turn with a tap. The light is drawn as it goes, so every turn shows where it leads now.
 */
export function MirrorsGame({
  seed,
  keyRarity,
  onDone,
}: {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  readonly onDone: (result: MirrorsResult) => void;
}) {
  const size = mirrorSize(keyRarity);
  const limitMs = mirrorLimitMs(keyRarity);
  const made = useMemo(() => mirrorPuzzle(seed, size), [seed, size]);
  const [puzzle, setPuzzle] = useState<MirrorPuzzle>(made.puzzle);
  const [hints, setHints] = useState(0);
  const [end, setEnd] = useState<{ readonly at: number; readonly solved: boolean } | null>(null);
  const start = useRef(performance.now());
  const mounted = useRef(true);
  const now = useFrameClock(end === null);
  const elapsed = (end?.at ?? now) - start.current;
  const lit = solved(puzzle);
  const target = edgePoint(puzzle.target, size);
  const across = size + 2;

  const finish = (done: boolean) => {
    const hintsUsed = hints;
    if (end) return;
    const at = performance.now();
    setEnd({ at, solved: done });
    const taken = at - start.current;
    window.setTimeout(
      () => {
        if (mounted.current) {
          onDone({
            stars: mirrorStars(taken, limitMs, done, hintsUsed),
            solved: done,
            seconds: Math.round(taken / 1000),
            hints: hintsUsed,
          });
        }
      },
      done ? SHOW_END_MS : 600,
    );
  };

  // every turn builds on the floor as it is by then, even two taps in one moment
  const turn = (index: number) => {
    if (end) return;
    setPuzzle((before) => turnMirror(before, index));
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // the light reaches the crystal, or the time runs out
  useEffect(() => {
    if (end) return;
    if (lit) finish(true);
    else if (elapsed >= limitMs) finish(false);
  });

  const hintReady = !end && elapsed >= HINT_AFTER_MS;
  return (
    <div className={styles.game}>
      <p className={styles.gameStatus}>
        <span>
          {end ? (end.solved ? pl.lab.mirrors.solved : pl.lab.mirrors.dark) : pl.lab.mirrors.rule}
        </span>
        <span>{pl.lab.secondsLeft(Math.max(0, Math.ceil((limitMs - elapsed) / 1000)))}</span>
      </p>
      <div
        className={cx(styles.mirrorFloor, lit && styles.mirrorFloorLit)}
        style={{ ['--across' as string]: across }}
      >
        {Array.from({ length: across * across }, (_, cell) => {
          const row = Math.floor(cell / across);
          const column = cell % across;
          const inside = row > 0 && column > 0 && row <= size && column <= size;
          if (!inside) {
            const lamp = column === 0 && row === puzzle.sourceRow + 1;
            const crystal = column + 0.5 === target[0] && row + 0.5 === target[1];
            return (
              <span key={cell} className={styles.mirrorEdge}>
                {lamp && (
                  <span className={styles.lamp} role="img" aria-label={pl.lab.mirrors.lamp}>
                    🔦
                  </span>
                )}
                {crystal && (
                  <span
                    className={cx(styles.crystal, lit && styles.crystalLit)}
                    role="img"
                    aria-label={pl.lab.mirrors.crystal}
                  >
                    💎
                  </span>
                )}
              </span>
            );
          }
          const index = (row - 1) * size + (column - 1);
          const mirror = puzzle.cells[index] ?? 'empty';
          if (mirror === 'empty') return <span key={cell} className={styles.mirrorTile} />;
          return (
            <button
              key={cell}
              type="button"
              className={cx(styles.mirrorTile, styles.mirror)}
              style={{ ['--turn' as string]: mirror === 'slash' ? '-45deg' : '45deg' }}
              aria-label={pl.lab.mirrors.turn(row, column, mirror === 'slash' ? '╱' : '╲')}
              disabled={end !== null}
              onClick={() => turn(index)}
            />
          );
        })}
        <svg className={styles.beam} viewBox={`0 0 ${across} ${across}`} aria-hidden="true">
          <polyline points={beamPoints(puzzle)} />
        </svg>
      </div>
      <div className={styles.row}>
        <button
          type="button"
          disabled={!hintReady}
          onClick={() => {
            const hint = mirrorHint(puzzle, made.solution);
            if (hint === null) return;
            setHints((before) => before + 1);
            turn(hint);
          }}
        >
          {hintReady || end
            ? pl.lab.mirrors.hint
            : pl.lab.mirrors.hintIn(Math.ceil((HINT_AFTER_MS - elapsed) / 1000))}
        </button>
        <button type="button" disabled={end !== null} onClick={() => finish(false)}>
          {pl.lab.mirrors.giveUp}
        </button>
      </div>
      <p className={styles.muted}>
        {pl.lab.mirrors.starsRule(Math.round(limitMs / 3000), Math.round((limitMs * 2) / 3000))}
      </p>
    </div>
  );
}
