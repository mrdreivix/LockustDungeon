import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Stars } from '../../domain/expedition/rooms';
import {
  pressRune,
  RUNE_GAP_MS,
  runeOrder,
  runeShownAt,
  runeStars,
  runeWall,
  showLengthMs,
} from '../../domain/expedition/runeRoom';
import type { KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { useFrameClock } from './clock';
import styles from './Expedition.module.css';

export interface RunesResult {
  readonly stars: Stars;
  readonly won: number;
}

/*
 * The runes are drawn with lines (24×32), so they look the same everywhere, carved into stone
 * and glowing in their own colour: fire, water, wind, earth, and with six runes stars and moon.
 */
const RUNES: readonly { readonly path: string; readonly color: string }[] = [
  { path: 'M12 4V28M12 4L5 12M12 4L19 12', color: '#ff7a3d' },
  { path: 'M9 4V28M9 4L18 12', color: '#4aa8ff' },
  { path: 'M16 4L7 13L17 19L8 28', color: '#5fe0c8' },
  { path: 'M12 5L19 16L12 27L5 16Z', color: '#7bd35a' },
  { path: 'M12 28V4M12 14L5 6M12 14L19 6', color: '#ffd25a' },
  { path: 'M17 5A11 11 0 0 0 17 27A14 14 0 0 1 17 5Z', color: '#c79bff' },
];

/** The pause before the first order shows. */
const FIRST_PAUSE_MS = 900;
/** After a round: its result, then the next order. */
const BETWEEN_MS = 1600;
/** How long a tapped rune glows. */
const PRESS_GLOW_MS = 260;
/** How long the wall is shown at the end before the room moves on. */
const SHOW_END_MS = 1400;

type Phase = 'wait' | 'show' | 'input' | 'end';

/**
 * The rune wall: the order lights up rune by rune, then the player taps the runes (or presses
 * their numbers) in the same order. A slip ends the round, and the rune that was right blinks.
 */
export function RuneGame({
  seed,
  keyRarity,
  onDone,
}: {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  readonly onDone: (result: RunesResult) => void;
}) {
  const wall = useMemo(() => runeWall(seed, keyRarity), [seed, keyRarity]);
  const [round, setRound] = useState(0);
  const [entered, setEntered] = useState<readonly number[]>([]);
  const [results, setResults] = useState<readonly boolean[]>([]);
  const [pressed, setPressed] = useState<{
    readonly rune: number;
    readonly at: number;
    readonly right: boolean;
  } | null>(null);
  const [hint, setHint] = useState<{ readonly rune: number; readonly until: number } | null>(null);
  const [flash, setFlash] = useState<{
    readonly text: string;
    readonly good: boolean;
    readonly id: number;
  } | null>(null);
  const showFrom = useRef(performance.now() + FIRST_PAUSE_MS);
  const latestPress = useRef<(rune: number) => void>(() => {});
  const mounted = useRef(true);
  const now = useFrameClock();

  const over = results.length >= wall.rounds.length;
  const current = wall.rounds[Math.min(round, wall.rounds.length - 1)];
  const phaseAt = (at: number): Phase => {
    if (over || !current) return 'end';
    if (at < showFrom.current) return 'wait';
    return at < showFrom.current + showLengthMs(wall, current) ? 'show' : 'input';
  };

  const press = (rune: number) => {
    const at = performance.now();
    if (!current || phaseAt(at) !== 'input') return;
    const result = pressRune(current, entered, rune);
    setPressed({ rune, at, right: result !== 'wrong' });
    if (result === 'next') {
      setEntered([...entered, rune]);
      return;
    }
    const right = result === 'done';
    if (!right)
      setHint({ rune: runeOrder(current)[entered.length] ?? rune, until: at + BETWEEN_MS - 200 });
    const all = [...results, right];
    const won = all.filter(Boolean).length;
    setResults(all);
    setFlash({
      text: right
        ? won === wall.rounds.length
          ? pl.lab.runes.allLit
          : pl.lab.runes.right
        : pl.lab.runes.wrong,
      good: right,
      id: at,
    });
    if (all.length >= wall.rounds.length) {
      setEntered(right ? [...entered, rune] : entered);
      window.setTimeout(() => {
        if (mounted.current) onDone({ stars: runeStars(won), won });
      }, SHOW_END_MS);
    } else {
      showFrom.current = at + BETWEEN_MS;
      setEntered([]);
      setRound(round + 1);
    }
  };
  latestPress.current = press;

  // on a keyboard the runes are also their numbers, 1–4 (or 1–6)
  useEffect(() => {
    mounted.current = true;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      const rune = Number(event.key) - 1;
      if (!Number.isInteger(rune) || rune < 0 || rune >= wall.count) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, select, textarea'))
        return;
      event.preventDefault();
      latestPress.current(rune);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      mounted.current = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [wall.count]);

  if (!current) return null;
  const phase = phaseAt(now);
  const since = now - showFrom.current;
  const shown = phase === 'show' ? runeShownAt(wall, current, since) : undefined;
  const shownSoFar = phase === 'show' ? Math.floor(since / (wall.showMs + RUNE_GAP_MS)) + 1 : 0;
  const glow =
    pressed && now - pressed.at < PRESS_GLOW_MS * (pressed.right ? 1 : 2) ? pressed : null;
  const hinted = hint && now < hint.until ? hint.rune : undefined;
  const allLit = over && results.every(Boolean);
  // a round's result stays up until the next order starts to show
  const flashText = flash && now - flash.id < BETWEEN_MS ? flash.text : '';
  const order = runeOrder(current);
  const phaseText =
    phase === 'input'
      ? current.backwards
        ? pl.lab.runes.repeatBackwards
        : pl.lab.runes.repeat
      : phase === 'end'
        ? ''
        : current.backwards
          ? pl.lab.runes.watchBackwards
          : pl.lab.runes.watch;

  return (
    <div className={styles.game}>
      <p className={styles.gameStatus}>
        <span>
          {pl.lab.runes.round(Math.min(round + 1, wall.rounds.length), wall.rounds.length)}
        </span>
        <span
          className={styles.seals}
          role="img"
          aria-label={pl.lab.runes.sealsLabel(results.filter(Boolean).length, wall.rounds.length)}
        >
          {wall.rounds.map((_, i) => (
            <span
              key={i}
              className={cx(
                styles.seal,
                results[i] === true && styles.sealWon,
                results[i] === false && styles.sealLost,
                i === round && !over && styles.sealNow,
              )}
            />
          ))}
        </span>
      </p>
      <p
        className={cx(
          styles.runePhase,
          current.backwards && phase !== 'end' && styles.runePhaseBackwards,
        )}
      >
        {phaseText}
      </p>
      <div className={styles.runeDots} aria-hidden="true">
        {current.runes.map((_, i) => {
          const done = phase === 'show' ? i < shownSoFar : i < entered.length;
          const color = phase === 'show' ? undefined : RUNES[order[i] ?? 0]?.color;
          return (
            <span
              key={i}
              className={cx(styles.runeDot, done && styles.runeDotOn)}
              style={done && color ? { ['--rune' as string]: color } : undefined}
            />
          );
        })}
      </div>
      <div className={cx(styles.runeWall, wall.count > 4 && styles.runeWallSix)}>
        {RUNES.slice(0, wall.count).map((rune, i) => (
          <button
            key={i}
            type="button"
            className={cx(
              styles.runeStone,
              (shown === i || allLit || (glow?.rune === i && glow.right)) && styles.runeLit,
              glow?.rune === i && !glow.right && styles.runeWrong,
              hinted === i && styles.runeHint,
            )}
            style={{ ['--rune' as string]: rune.color } as CSSProperties}
            aria-label={pl.lab.runes.names[i]}
            aria-disabled={phase !== 'input'}
            onClick={() => press(i)}
          >
            <svg viewBox="0 0 24 32" aria-hidden="true">
              <path d={rune.path} />
            </svg>
            <span className={styles.runeKey} aria-hidden="true">
              {i + 1}
            </span>
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown !== undefined ? pl.lab.runes.names[shown] : ''}
      </p>
      <p
        key={flash?.id ?? 0}
        className={cx(
          styles.flashLine,
          flash?.good === false && styles.flashBad,
          flash?.good && styles.flashGood,
        )}
        role="status"
      >
        {flashText}
      </p>
    </div>
  );
}
