import type { ReactNode } from 'react';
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
  return (
    <div className={cx(styles.spread, className)}>
      <div className={cx(styles.pageFrame, styles.leftPage)}>
        <div className={styles.page}>{left}</div>
        <Flourish className={styles.flourishLeft} />
        <InkAndQuill className={styles.ink} />
        <span className={styles.pageNumber} aria-hidden="true">
          {String(first).padStart(2, '0')}
        </span>
      </div>
      <div className={cx(styles.pageFrame, styles.rightPage, right === null && styles.blankPage)}>
        <div className={styles.page}>{right}</div>
        <Flourish className={styles.flourishRight} />
        <span className={styles.pageNumber} aria-hidden="true">
          {String(first + 1).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
}

/** Leaves drawn in the corner of a page. */
function Flourish({ className }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 40" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path d="M4 36C14 20 30 10 60 6" />
        <path d="M18 24c-2-6 1-11 6-13-1 6-2 10-6 13zM30 16c0-6 4-10 9-11-2 5-4 9-9 11zM44 10c2-5 7-7 12-7-3 4-7 6-12 7z" />
        <path d="M14 28c-5-1-9 1-11 5 5 1 8 0 11-5zM26 19c-5 0-8 3-9 7 5 0 7-2 9-7zM39 12c-5 1-7 4-8 8 4-1 7-3 8-8z" />
      </g>
    </svg>
  );
}

/** An inkwell with a quill, at the foot of the left page. */
function InkAndQuill({ className }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 40" aria-hidden="true">
      <path
        d="M24 6C30 4 40 2 46 1 42 6 36 13 29 19l-4 6"
        fill="#f4ead6"
        stroke="#6b4a2b"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M44 3 26 22M36 6l1 5M31 10l1 5" stroke="#6b4a2b" strokeWidth="1" fill="none" />
      <path
        d="M6 26h16l2 4v7H4v-7z"
        fill="#3f4a5e"
        stroke="#2b2230"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M8 22h12v4H8z" fill="#5c6a84" stroke="#2b2230" strokeWidth="1.3" />
      <path d="M7 31h14" stroke="#8b9bb8" strokeWidth="1.2" />
    </svg>
  );
}
