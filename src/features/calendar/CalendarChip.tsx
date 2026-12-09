import { dayKeyParts, type DayKey } from '../../domain/time';
import { formatCalendarDate, weekdayShort } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import styles from './CalendarChip.module.css';

interface CalendarChipProps {
  readonly today: DayKey;
  /** Things for today that are not ticked off yet. */
  readonly open: number;
  readonly onOpen: () => void;
}

/**
 * A little tear-off calendar with today's date, next to the salon greeting: it opens the
 * calendar too — on short screens the one on the mantel hides under the top bar.
 */
export function CalendarChip({ today, open, onOpen }: CalendarChipProps) {
  return (
    <button
      type="button"
      className={styles.chip}
      aria-label={pl.calendar.chipLabel(formatCalendarDate(today, today), open)}
      aria-haspopup="dialog"
      title={pl.calendar.title}
      onClick={onOpen}
    >
      <span className={styles.weekday} aria-hidden="true">
        {weekdayShort(today)}
      </span>
      <span className={styles.date} aria-hidden="true">
        {dayKeyParts(today).date}
      </span>
      {open > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {open}
        </span>
      )}
    </button>
  );
}
