import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  LOCKPICKS,
  lockPins,
  lockStars,
  needleAt,
  pickTap,
  type PickResult,
} from '../../domain/expedition/lockRoom';
import type { Stars } from '../../domain/expedition/rooms';
import type { KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { useFrameClock } from './clock';
import styles from './Expedition.module.css';

export interface LockResult {
  readonly stars: Stars;
  readonly misses: number;
  readonly perfects: number;
  readonly opened: boolean;
}

/** How long the open (or shut) door is shown before the room moves on. */
const SHOW_END_MS = 1100;

/** When an input event happened (the browser's own time of it, if it is a sane one). */
function eventTime(event: { readonly timeStamp: number }): number {
  const now = performance.now();
  return event.timeStamp > 0 && Math.abs(now - event.timeStamp) < 1000 ? event.timeStamp : now;
}

/** Whether a key press belongs to another control (the leave button, say) rather than the lock. */
function forAnotherControl(
  target: EventTarget | null,
  nowButton: HTMLButtonElement | null,
): boolean {
  return (
    target instanceof HTMLElement &&
    target !== nowButton &&
    target.closest('button, input, select, textarea, a, label') !== null
  );
}

/**
 * The lock: its pins, a bar with the green field (and its golden middle) and a needle sweeping
 * along it there and back. A pick is a tap on the bar or on "Now!" — counted the moment the finger
 * goes down, not when it lifts — or Space/Enter anywhere in the room.
 */
export function LockGame({
  seed,
  keyRarity,
  agility,
  onDone,
}: {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  readonly agility: number;
  readonly onDone: (result: LockResult) => void;
}) {
  const pins = useMemo(() => lockPins(seed, keyRarity, agility), [seed, keyRarity, agility]);
  const [pin, setPin] = useState(0);
  const [misses, setMisses] = useState(0);
  const [perfects, setPerfects] = useState(0);
  const [flash, setFlash] = useState<{ readonly kind: PickResult; readonly id: number } | null>(
    null,
  );
  const pinStart = useRef(performance.now());
  const nowButton = useRef<HTMLButtonElement>(null);
  const keys = useRef({ down: false, upAt: -Infinity });
  const latestTap = useRef<(at: number) => void>(() => {});
  const mounted = useRef(true);

  const opened = pin >= pins.length;
  const broken = misses >= LOCKPICKS;
  const over = opened || broken;
  const now = useFrameClock(!over);
  const current = pins[Math.min(pin, pins.length - 1)];

  const finish = (result: LockResult) => {
    window.setTimeout(() => {
      if (mounted.current) onDone(result);
    }, SHOW_END_MS);
  };

  /** A pick at `at` (the time of the tap). */
  const tap = (at: number) => {
    if (over || !current) return;
    const result = pickTap(at - pinStart.current, current);
    setFlash({ kind: result, id: at });
    if (result === 'miss') {
      const missed = misses + 1;
      setMisses(missed);
      if (missed >= LOCKPICKS) finish({ stars: 0, misses: missed, perfects, opened: false });
      return;
    }
    const perfect = perfects + (result === 'perfect' ? 1 : 0);
    setPerfects(perfect);
    pinStart.current = at;
    const next = pin + 1;
    setPin(next);
    if (next >= pins.length)
      finish({ stars: lockStars(misses), misses, perfects: perfect, opened: true });
  };
  latestTap.current = tap;

  // Space or Enter picks wherever the focus is, unless it is on another control of the room
  useEffect(() => {
    mounted.current = true;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      if (forAnotherControl(event.target, nowButton.current)) return;
      event.preventDefault();
      if (event.repeat) return;
      keys.current.down = true;
      latestTap.current(eventTime(event));
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      keys.current = { down: false, upAt: performance.now() };
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      mounted.current = false;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // A click with no pointer and no key behind it (a screen reader) picks too; taps went on pointerdown
  // and keys on keydown, so the click those still fire afterwards is skipped.
  const onClick = (event: MouseEvent) => {
    const fromKey = keys.current.down || performance.now() - keys.current.upAt < 80;
    if (event.detail === 0 && !fromKey) tap(eventTime(event));
  };

  if (!current) return null;
  const position = needleAt(now - pinStart.current, current.periodMs);
  const message = opened
    ? pl.lab.lock.opened
    : broken
      ? pl.lab.lock.broken
      : flash?.kind === 'perfect'
        ? pl.lab.lock.perfect
        : flash?.kind === 'set'
          ? pl.lab.lock.set
          : flash?.kind === 'miss'
            ? pl.lab.lock.miss
            : pl.lab.lock.ready;

  return (
    <div className={styles.game}>
      <p className={styles.gameStatus}>
        <span>{pl.lab.lock.pin(Math.min(pin + 1, pins.length), pins.length)}</span>
        <span
          className={styles.lockpicks}
          role="img"
          aria-label={pl.lab.lock.picksLeft(LOCKPICKS - misses)}
        >
          {Array.from({ length: LOCKPICKS }, (_, i) => (
            <span
              key={i}
              className={cx(styles.lockpick, i >= LOCKPICKS - misses && styles.lockpickBroken)}
            />
          ))}
        </span>
      </p>
      <div
        key={broken ? 'shut' : 'lock'}
        className={cx(styles.lock, opened && styles.lockOpen, broken && styles.lockShut)}
        aria-hidden="true"
      >
        <span className={styles.lockBody}>{opened ? '🔓' : '🔒'}</span>
        <span className={styles.pins}>
          {pins.map((_, i) => (
            <span
              key={i}
              className={cx(
                styles.pinSlot,
                i < pin && styles.pinSet,
                i === pin && !over && styles.pinNow,
              )}
            />
          ))}
        </span>
      </div>
      <div
        className={cx(styles.lockBar, over && styles.lockBarDone)}
        onPointerDown={(event) => {
          event.preventDefault();
          tap(eventTime(event));
        }}
        aria-hidden="true"
      >
        <span
          className={styles.lockField}
          style={{ left: `${current.from * 100}%`, width: `${(current.to - current.from) * 100}%` }}
        />
        <span
          className={styles.lockPerfect}
          style={{
            left: `${current.perfectFrom * 100}%`,
            width: `${(current.perfectTo - current.perfectFrom) * 100}%`,
          }}
        />
        {!over && <span className={styles.needle} style={{ left: `${position * 100}%` }} />}
      </div>
      <p
        key={flash?.id ?? 0}
        className={cx(
          styles.flashLine,
          (flash?.kind === 'miss' || broken) && styles.flashBad,
          (flash?.kind === 'perfect' || opened) && styles.flashGood,
        )}
        role="status"
      >
        {message}
      </p>
      <button
        ref={nowButton}
        type="button"
        className={styles.bigButton}
        disabled={over}
        onPointerDown={(event) => {
          event.preventDefault();
          tap(eventTime(event));
        }}
        onClick={onClick}
      >
        {pl.lab.lock.now}
      </button>
    </div>
  );
}
