import { useState, type ReactNode, type UIEvent } from 'react';
import { cx } from '../../ui/cx';
import styles from './BookDialog.module.css';

/**
 * Two facing pages: side by side on a wide screen (each scrolls on its own), one after the
 * other on a phone. A `null` right page is left blank on a wide screen and not drawn on a
 * phone (where a chapter shows one thing at a time).
 */
export function Spread({
  left,
  right,
  pageNumber,
  className,
}: {
  readonly left: ReactNode;
  readonly right: ReactNode;
  readonly pageNumber: number;
  readonly className?: string;
}) {
  const first = 4 + pageNumber * 2;
  const spread = useScrolled();
  const leftPage = useScrolled();
  const rightPage = useScrolled();
  return (
    <div className={cx(styles.spread, className)} {...spread}>
      <div className={cx(styles.pageFrame, styles.leftPage)}>
        <div className={styles.page} {...leftPage}>
          {left}
        </div>
        <span className={styles.pageNumber} aria-hidden="true">
          {String(first).padStart(2, '0')}
        </span>
      </div>
      <div className={cx(styles.pageFrame, styles.rightPage, right === null && styles.blankPage)}>
        <div className={styles.page} {...rightPage}>
          {right}
        </div>
        <span className={styles.pageNumber} aria-hidden="true">
          {String(first + 1).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
}

/**
 * Whether what scrolls has been scrolled down: its writing then fades out at the top edge too,
 * not cut off by it.
 */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  return {
    'data-scrolled': scrolled || undefined,
    onScroll: (event: UIEvent<HTMLElement>) => setScrolled(event.currentTarget.scrollTop > 2),
  };
}
