import { cx } from '../../ui/cx';
import styles from './BookDialog.module.css';

/*
 * The ornaments in the outer corners of the pages (a gem in a frame with sprigs of leaves), drawn
 * over what is written on the pages: what scrolls goes under them, never over them. They are the
 * book's picture drawn again over the pages, exactly as under them, and cut out by masks
 * (art/v49): so at rest they cannot be told from the page. Their strokes are always on top; while
 * a page is scrolled, a patch of the page round them too, which hides what passes beneath.
 */
export function BookCorners() {
  return (
    <>
      <div
        className={cx(styles.art, styles.cornerLayer, styles.patches, styles.leftPatches)}
        aria-hidden="true"
      />
      <div
        className={cx(styles.art, styles.cornerLayer, styles.patches, styles.rightPatches)}
        aria-hidden="true"
      />
      <div className={cx(styles.art, styles.cornerLayer, styles.strokes)} aria-hidden="true" />
    </>
  );
}
