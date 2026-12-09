import { weekdayShort } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { FlameIcon } from '../../ui/icons/GameIcons';
import { useStreak } from '../streak/useStreak';
import styles from './FireCard.module.css';

/** The daily streak, told through the fireplace: the longer the streak, the bigger the fire. */
export function FireCard() {
  const { streak, fireLevel, studiedToday, days, today } = useStreak();

  return (
    <div className={styles.card}>
      <FlameIcon level={fireLevel} size={46} className={styles.flame} />
      <div className={styles.body}>
        <p className={styles.title}>{pl.fire.title(streak)}</p>
        <p className={styles.text}>{pl.fire.text(streak, studiedToday)}</p>
        <ol className={styles.days} aria-label={pl.fire.weekLabel}>
          {days.map((day) => (
            <li
              key={day.day}
              className={cx(
                styles.day,
                day.counts && styles.done,
                day.day === today && styles.today,
              )}
            >
              <span className={styles.bar} aria-hidden="true" />
              <span aria-hidden="true">{weekdayShort(day.day)}</span>
              <span className="sr-only">
                {weekdayShort(day.day)}: {day.counts ? pl.fire.dayDone : pl.fire.dayMissed}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
