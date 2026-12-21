import { useEffect, useMemo, useRef, useState } from 'react';
import pufekHead from '../../assets/pufek/pufek-head.webp';
import type { Stars } from '../../domain/expedition/rooms';
import {
  HEARTS,
  JUMP_MS,
  jumpClears,
  rhythmAt,
  trapCorridor,
  trapStars,
  trapState,
  type Trap,
} from '../../domain/expedition/trapRoom';
import type { KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { useFrameClock } from './clock';
import { eventTime, useActionKeys } from './input';
import styles from './Expedition.module.css';

export interface TrapsResult {
  readonly stars: Stars;
  readonly hits: number;
  readonly passed: number;
}

/** How long the blade takes to fall, and to rise again at the end of its rhythm. */
const FALL_MS = 110;
const RISE_MS = 240;
/** How long the end is shown before the room moves on. */
const SHOW_END_MS = 1200;

/** How far down the blade is (0 up, 1 down) at a point of its rhythm. */
function bladeDrop(trap: Trap, elapsedMs: number): number {
  const t = rhythmAt(trap, elapsedMs);
  if (t < trap.upMs) return 0;
  if (t < trap.upMs + FALL_MS) return (t - trap.upMs) / FALL_MS;
  return Math.min(1, (trap.periodMs - t) / RISE_MS);
}

/**
 * The corridor: one blade at a time drops across the way in its rhythm, and Pufek waits in front
 * of it. A jump — "Jump!", a tap on the corridor, or Space/Enter — takes a moment and gets through
 * only if the blade stays up until Pufek lands; while it shakes it is too late.
 */
export function TrapsGame({
  seed,
  keyRarity,
  agility,
  onDone,
}: {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  readonly agility: number;
  readonly onDone: (result: TrapsResult) => void;
}) {
  const traps = useMemo(() => trapCorridor(seed, keyRarity, agility), [seed, keyRarity, agility]);
  const [index, setIndex] = useState(0);
  const [hits, setHits] = useState(0);
  const [jump, setJump] = useState<{ readonly at: number; readonly clean: boolean } | null>(null);
  const [flash, setFlash] = useState<{
    readonly text: string;
    readonly good: boolean;
    readonly id: number;
  } | null>(null);
  const trapStart = useRef(performance.now());
  const jumpButton = useRef<HTMLButtonElement>(null);
  const mounted = useRef(true);

  const turnedBack = hits >= HEARTS;
  const over = index >= traps.length || turnedBack;
  const now = useFrameClock();
  const trap = traps[Math.min(index, traps.length - 1)];

  const leap = (at: number) => {
    if (over || !trap || (jump && at < jump.at + JUMP_MS)) return;
    const clean = jumpClears(trap, at - trapStart.current);
    setJump({ at, clean });
    window.setTimeout(() => {
      if (!mounted.current) return;
      const hit = hits + (clean ? 0 : 1);
      const next = index + 1;
      setHits(hit);
      setIndex(next);
      trapStart.current = performance.now();
      const end = hit >= HEARTS || next >= traps.length;
      setFlash({
        text: clean
          ? end
            ? pl.lab.traps.through
            : pl.lab.traps.passed
          : hit >= HEARTS
            ? pl.lab.traps.turnBack
            : pl.lab.traps.hit,
        good: clean,
        id: performance.now(),
      });
      if (end) {
        window.setTimeout(() => {
          if (mounted.current) onDone({ stars: trapStars(hit), hits: hit, passed: next });
        }, SHOW_END_MS);
      }
    }, JUMP_MS);
  };
  const onClick = useActionKeys(leap, jumpButton);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  if (!trap) return null;
  const elapsed = now - trapStart.current;
  const state = over ? 'up' : trapState(trap, elapsed);
  const drop = over ? 0 : bladeDrop(trap, elapsed);
  const jumping = jump !== null && now < jump.at + JUMP_MS;
  const progress = jumping && jump ? (now - jump.at) / JUMP_MS : 0;
  const shown = flash && now - flash.id < 1100 ? flash : null;

  return (
    <div className={styles.game}>
      <p className={styles.gameStatus}>
        <span>{pl.lab.traps.trap(Math.min(index + 1, traps.length), traps.length)}</span>
        <span className={styles.hearts} role="img" aria-label={pl.lab.traps.hearts(HEARTS - hits)}>
          {Array.from({ length: HEARTS }, (_, i) => (
            <span key={i} aria-hidden="true" className={cx(i >= HEARTS - hits && styles.heartLost)}>
              {i >= HEARTS - hits ? '🤍' : '❤️'}
            </span>
          ))}
        </span>
      </p>
      <div
        className={cx(styles.corridor, state === 'shaking' && styles.corridorShaking)}
        onPointerDown={(event) => {
          event.preventDefault();
          leap(eventTime(event));
        }}
        aria-hidden="true"
      >
        <span className={styles.ceiling} />
        <span
          className={cx(styles.blade, state === 'shaking' && styles.bladeShaking)}
          style={{ ['--drop' as string]: drop }}
        />
        <span className={styles.floor} />
        {!over && (
          <img
            className={cx(styles.jumper, jumping && jump && !jump.clean && styles.jumperHit)}
            src={pufekHead}
            alt=""
            draggable={false}
            style={{
              left: `${8 + progress * 62}%`,
              transform: `translateY(${-Math.sin(progress * Math.PI) * 70}%)`,
            }}
          />
        )}
        {traps.slice(index + 1).length > 0 && !over && (
          <span className={styles.moreBlades}>{pl.lab.traps.more(traps.length - index - 1)}</span>
        )}
      </div>
      <p className={styles.trapState}>{over ? '' : pl.lab.traps.states[state]}</p>
      <p
        key={shown?.id ?? 0}
        className={cx(
          styles.flashLine,
          shown && !shown.good && styles.flashBad,
          shown?.good && styles.flashGood,
        )}
        role="status"
      >
        {shown?.text ?? ''}
      </p>
      <button
        ref={jumpButton}
        type="button"
        className={styles.bigButton}
        disabled={over}
        onPointerDown={(event) => {
          event.preventDefault();
          leap(eventTime(event));
        }}
        onClick={onClick}
      >
        {pl.lab.traps.jump}
      </button>
      <p className={styles.muted}>{pl.lab.traps.tip}</p>
    </div>
  );
}
