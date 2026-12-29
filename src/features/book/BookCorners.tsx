import { cx } from '../../ui/cx';
import styles from './BookDialog.module.css';

/*
 * The ornaments in the outer corners of the pages (a gem in a frame with sprigs of leaves), drawn
 * over what is written on the pages: the book's picture drawn again over the pages, exactly as
 * under them, and cut out by a mask of their strokes (art/v49). At rest they cannot be told from
 * the page; a banner lies under their sprigs as on the design, and what scrolls up fades out
 * under them (the writing never passes under their sides: see .pages).
 */
export function BookCorners() {
  return <div className={cx(styles.art, styles.cornerLayer, styles.strokes)} aria-hidden="true" />;
}
