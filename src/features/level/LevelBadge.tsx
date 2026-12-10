import { cx } from '../../ui/cx';
import styles from './LevelBadge.module.css';

const RING = 25;
const AROUND = 2 * Math.PI * RING;

interface LevelBadgeProps {
  readonly level: number;
  /** 0 → 1 of the way to the next level: the gold arc around the number. */
  readonly progress: number;
  readonly size?: number;
  /** `hud` for the dark top bar; `medal` for parchment and cream panels. */
  readonly look?: 'hud' | 'medal';
  readonly className?: string;
}

/** Decorative: the level in a round badge, ringed by the progress to the next one. */
export function LevelBadge({
  level,
  progress,
  size = 44,
  look = 'hud',
  className,
}: LevelBadgeProps) {
  const digits = String(level).length;
  const fontSize = digits >= 3 ? 16 : digits === 2 ? 20 : 23;
  const arc = Math.min(1, Math.max(0, progress)) * AROUND;
  return (
    <svg
      className={cx(styles.badge, styles[look], className)}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <circle className={styles.rim} cx={32} cy={32} r={31} />
      <circle className={styles.track} cx={32} cy={32} r={RING} />
      {arc > 0 && (
        <circle
          className={styles.ring}
          cx={32}
          cy={32}
          r={RING}
          strokeDasharray={`${arc} ${AROUND}`}
          transform="rotate(-90 32 32)"
        />
      )}
      <circle className={styles.disc} cx={32} cy={32} r={19.5} />
      <text className={styles.number} x={32} y={32} dy="0.36em" fontSize={fontSize}>
        {level}
      </text>
    </svg>
  );
}
