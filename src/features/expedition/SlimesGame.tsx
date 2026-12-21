import { useEffect, useMemo, useRef, useState } from 'react';
import {
  GOLD_POINTS,
  GOLD_ROOM_MS,
  goldBest,
  goldWave,
  type GoldKind,
} from '../../domain/expedition/goldRoom';
import type { Stars } from '../../domain/expedition/rooms';
import {
  bestScore,
  HOLES,
  SLIME_POINTS,
  SLIME_ROOM_MS,
  slimeStars,
  slimeWave,
  type Popup,
  type SlimeKind,
} from '../../domain/expedition/slimeRoom';
import type { KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { useFrameClock } from './clock';
import styles from './Expedition.module.css';

const SLIME_EMOJI: Readonly<Record<SlimeKind, string>> = { slime: '🦠', gold: '🌟', bomb: '💣' };
const GOLD_EMOJI: Readonly<Record<GoldKind, string>> = { coin: '🪙', gem: '💎', bomb: '💣' };

export interface SlimesResult {
  readonly stars: Stars;
  readonly score: number;
  readonly best: number;
}

/**
 * Nine holes and a few seconds: things pop up and hide again, a tap (the moment the finger goes
 * down, not when it lifts) catches one. A caught thing squishes for a moment, a bomb flashes.
 */
function HolesGame<K extends string>({
  wave,
  durationMs,
  points,
  emoji,
  labels,
  scoreText,
  onDone,
}: {
  readonly wave: readonly Popup<K>[];
  readonly durationMs: number;
  readonly points: Readonly<Record<K, number>>;
  readonly emoji: Readonly<Record<K, string>>;
  readonly labels: Readonly<Record<K, string>>;
  readonly scoreText: (score: number) => string;
  readonly onDone: (score: number) => void;
}) {
  const start = useRef(performance.now());
  const [hits, setHits] = useState<ReadonlyMap<number, number>>(new Map());
  const [score, setScore] = useState(0);
  const finished = useRef(false);
  const now = useFrameClock();
  const elapsed = now - start.current;
  const over = elapsed >= durationMs;

  useEffect(() => {
    if (!over || finished.current) return;
    finished.current = true;
    onDone(score);
  });

  return (
    <div className={styles.game}>
      <p className={styles.gameStatus}>
        <span>{scoreText(score)}</span>
        <span>{pl.lab.secondsLeft(Math.max(0, Math.ceil((durationMs - elapsed) / 1000)))}</span>
      </p>
      <div className={styles.holes}>
        {Array.from({ length: HOLES }, (_, hole) => {
          const popup = wave.find(
            (candidate) =>
              candidate.hole === hole && candidate.from <= elapsed && elapsed < candidate.until,
          );
          const hitAt = popup ? hits.get(popup.id) : undefined;
          const squished = popup !== undefined && hitAt !== undefined && now - hitAt < 250;
          const visible = popup !== undefined && (hitAt === undefined || squished);
          const worth = popup ? points[popup.kind] : 0;
          return (
            <button
              key={hole}
              type="button"
              className={cx(
                styles.hole,
                visible && styles.holeFull,
                squished && (worth < 0 ? styles.holeBoom : styles.holeHit),
              )}
              aria-label={visible && popup ? labels[popup.kind] : pl.lab.slimes.hole}
              onPointerDown={(event) => {
                event.preventDefault();
                if (!popup || hitAt !== undefined || over) return;
                setHits((before) => new Map(before).set(popup.id, performance.now()));
                setScore((before) => before + worth);
              }}
            >
              <span aria-hidden="true">{visible && popup ? emoji[popup.kind] : ''}</span>
              {squished && popup && (
                <span className={styles.pop} aria-hidden="true">
                  {worth > 0 ? `+${worth}` : worth}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The slime room: twenty seconds of slimes (a golden one is three points, a bomb takes five). */
export function SlimesGame({
  seed,
  keyRarity,
  onDone,
}: {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  readonly onDone: (result: SlimesResult) => void;
}) {
  const wave = useMemo(() => slimeWave(seed, keyRarity), [seed, keyRarity]);
  return (
    <HolesGame
      wave={wave}
      durationMs={SLIME_ROOM_MS}
      points={SLIME_POINTS}
      emoji={SLIME_EMOJI}
      labels={pl.lab.slimes}
      scoreText={pl.lab.points}
      onDone={(score) => {
        const best = bestScore(wave);
        onDone({ stars: slimeStars(score, best), score, best });
      }}
    />
  );
}

/** The golden room: fifteen seconds of coins and gems (and bombs that blow gold away). */
export function GoldRushGame({
  seed,
  keyRarity,
  onDone,
}: {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  readonly onDone: (result: { readonly score: number; readonly best: number }) => void;
}) {
  const wave = useMemo(() => goldWave(seed, keyRarity), [seed, keyRarity]);
  return (
    <HolesGame
      wave={wave}
      durationMs={GOLD_ROOM_MS}
      points={GOLD_POINTS}
      emoji={GOLD_EMOJI}
      labels={pl.lab.goldRush.things}
      scoreText={pl.lab.goldRush.caught}
      onDone={(score) => onDone({ score, best: goldBest(wave) })}
    />
  );
}
