import { daysBetween, dayKeyParts, type DayKey } from '../../domain/time';
import { weekdayShort } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import styles from './BookLists.module.css';

/** A leaf torn from a calendar: the month, the day's number and the day of the week. */
export function DateLeaf({ day }: { readonly day: DayKey }) {
  const { month, date } = dayKeyParts(day);
  return (
    <span className={styles.leaf} aria-hidden="true">
      <span className={styles.leafMonth}>{pl.book.monthsShort[month - 1]}</span>
      <span className={styles.leafDay}>{date}</span>
      <span className={styles.leafWeekday}>{weekdayShort(day)}</span>
    </span>
  );
}

/** "jutro", "za 5 dni", "3 dni temu" in a little pill — red when it is very close. */
export function Countdown({ day, today }: { readonly day: DayKey; readonly today: DayKey }) {
  const days = daysBetween(today, day);
  return (
    <span
      className={cx(
        styles.soon,
        days >= 0 && days <= 2 && styles.soonHot,
        days < 0 && styles.soonPast,
      )}
    >
      {pl.book.countdown(day, today)}
    </span>
  );
}
