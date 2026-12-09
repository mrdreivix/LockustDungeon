import { KEY_EVERY, SKILL_POINT_EVERY } from '../../domain/rewards';
import { MINUTE } from '../../domain/time';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { KeyIcon, StarIcon } from '../../ui/icons/GameIcons';
import styles from './KeyProgress.module.css';

/** Milestones on the way to a key: a star for every skill point, the key at the end. */
const MILESTONES = KEY_EVERY / SKILL_POINT_EVERY;
const CYCLE_MINUTES = KEY_EVERY / MINUTE;

interface KeyProgressProps {
  /** 0 → 1 progress towards the next key. */
  readonly fraction: number;
}

export function KeyProgress({ fraction }: KeyProgressProps) {
  const minutes = Math.floor(fraction * CYCLE_MINUTES);
  return (
    <div
      className={styles.progress}
      role="progressbar"
      aria-label={pl.study.keyProgressLabel}
      aria-valuemin={0}
      aria-valuemax={CYCLE_MINUTES}
      aria-valuenow={minutes}
      aria-valuetext={pl.study.keyProgressText(minutes, CYCLE_MINUTES)}
    >
      <div className={styles.track}>
        <div className={styles.rail}>
          <div className={styles.fill} style={{ width: `${fraction * 100}%` }} />
        </div>
        {Array.from({ length: MILESTONES }, (_, index) => {
          const at = (index + 1) / MILESTONES;
          const isKey = index === MILESTONES - 1;
          return (
            <span
              key={at}
              className={cx(styles.marker, fraction >= at && styles.reached)}
              style={{ left: `${at * 100}%` }}
            >
              {isKey ? <KeyIcon size={28} /> : <StarIcon size={24} />}
            </span>
          );
        })}
      </div>
    </div>
  );
}
