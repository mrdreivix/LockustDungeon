import { useEffect, useMemo, useRef, useState } from 'react';
import {
  bestScore,
  HOLES,
  SLIME_POINTS,
  SLIME_ROOM_MS,
  slimeStars,
  slimeWave,
} from '../../domain/expedition/slimeRoom';
import type { KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { useFrameClock } from './clock';
import styles from './Expedition.module.css';

const SLIME_EMOJI = { slime: '🦠', gold: '🌟', bomb: '💣' } as const;

export interface SlimesResult {
  readonly stars: 0 | 1 | 2 | 3;
  readonly score: number;
  readonly best: number;
}

/**
 * Nine holes and twenty seconds: slimes pop up and hide again, a tap (the moment the finger goes
 * down, not when it lifts) hits one. A hit slime squishes for a moment, a bomb flashes.
 */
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
  const start = useRef(performance.now());
  const [hits, setHits] = useState<ReadonlyMap<number, number>>(new Map());
  const [score, setScore] = useState(0);
  const finished = useRef(false);
  const now = useFrameClock();
  const elapsed = now - start.current;
  const over = elapsed >= SLIME_ROOM_MS;

  useEffect(() => {
    if (!over || finished.current) return;
    finished.current = true;
    const best = bestScore(wave);
    onDone({ stars: slimeStars(score, best), score, best });
  });

  return (
    <div className={styles.game}>
      <p className={styles.gameStatus}>
        <span>{pl.lab.points(score)}</span>
        <span>{pl.lab.secondsLeft(Math.max(0, Math.ceil((SLIME_ROOM_MS - elapsed) / 1000)))}</span>
      </p>
      <div className={styles.holes}>
        {Array.from({ length: HOLES }, (_, hole) => {
          const slime = wave.find(
            (candidate) =>
              candidate.hole === hole && candidate.from <= elapsed && elapsed < candidate.until,
          );
          const hitAt = slime ? hits.get(slime.id) : undefined;
          const squished = slime !== undefined && hitAt !== undefined && now - hitAt < 250;
          const visible = slime !== undefined && (hitAt === undefined || squished);
          return (
            <button
              key={hole}
              type="button"
              className={cx(
                styles.hole,
                visible && styles.holeFull,
                squished && (slime?.kind === 'bomb' ? styles.holeBoom : styles.holeHit),
              )}
              aria-label={visible && slime ? pl.lab.slimes[slime.kind] : pl.lab.slimes.hole}
              onPointerDown={(event) => {
                event.preventDefault();
                if (!slime || hitAt !== undefined || over) return;
                setHits((before) => new Map(before).set(slime.id, performance.now()));
                setScore((before) => before + SLIME_POINTS[slime.kind]);
              }}
            >
              <span aria-hidden="true">{visible && slime ? SLIME_EMOJI[slime.kind] : ''}</span>
              {squished && slime && (
                <span className={styles.pop} aria-hidden="true">
                  {SLIME_POINTS[slime.kind] > 0
                    ? `+${SLIME_POINTS[slime.kind]}`
                    : SLIME_POINTS[slime.kind]}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
