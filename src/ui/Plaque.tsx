import type { ReactNode } from 'react';
import styles from './Plaque.module.css';

interface PlaqueProps {
  /** The big line, e.g. "Zajęte: 2 z 6 miejsc". */
  readonly title: ReactNode;
  readonly text?: ReactNode;
  /** A bar under the text: how far along (0 → 1), and what it measures for screen readers. */
  readonly progress?: { readonly fraction: number; readonly label: string };
}

/**
 * The purple wooden plaque with gold corners from the framed windows (the player's design of
 * the chest): a line of news in big letters, a line of detail and, if needed, a progress bar.
 */
export function Plaque({ title, text, progress }: PlaqueProps) {
  const percent = progress ? Math.round(Math.min(1, Math.max(0, progress.fraction)) * 100) : 0;
  return (
    <div className={styles.plaque}>
      <p className={styles.title}>{title}</p>
      {text && <p className={styles.text}>{text}</p>}
      {progress && (
        <div
          className={styles.track}
          role="progressbar"
          aria-label={progress.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className={styles.fill} style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  );
}
