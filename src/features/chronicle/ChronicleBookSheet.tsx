import { useId, useMemo, useState } from 'react';
import {
  getAchievement,
  type ChronicleEntry,
  type ChronicleRecord,
} from '../../domain/achievements';
import { dayKeyOf, type DayKey } from '../../domain/time';
import { formatClockTime, formatDayHeading, formatDuration } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { useClock } from '../../state/react/gameContext';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { Sheet } from '../../ui/Sheet';
import { bookDays, type BookDay } from './bookDays';
import styles from './ChronicleBookSheet.module.css';
import { MedalIcon } from './MedalIcon';

/** Days shown at first; older ones come in pages of the same size. */
const DAYS_PER_PAGE = 14;

interface ChronicleBookSheetProps {
  readonly open: boolean;
  readonly record: ChronicleRecord;
  readonly onClose: () => void;
}

/** The book on the lectern: statistics, then every session day by day, with what it brought. */
export function ChronicleBookSheet({ open, record, onClose }: ChronicleBookSheetProps) {
  const clock = useClock();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.chronicleBook.title}
      description={pl.chronicleBook.description}
      closeLabel={pl.common.close}
    >
      {record.entries.length === 0 ? (
        <p className={styles.empty}>
          <LineIcon name="chronicle" size={22} />
          {pl.chronicleBook.empty}
        </p>
      ) : (
        <BookContent record={record} today={dayKeyOf(clock.now())} />
      )}
    </Sheet>
  );
}

function BookContent({
  record,
  today,
}: {
  readonly record: ChronicleRecord;
  readonly today: DayKey;
}) {
  const [shown, setShown] = useState(DAYS_PER_PAGE);
  const days = useMemo(() => bookDays(record.entries), [record]);
  const statsId = useId();
  const historyId = useId();
  const { stats } = record;
  const copy = pl.chronicleBook.stats;
  const tiles: readonly (readonly [string, string])[] = [
    [copy.total, formatDuration(stats.totalMs)],
    [copy.sessions, String(stats.sessions)],
    [copy.days, String(stats.studyDays)],
    [copy.streak, pl.chronicleBook.days(stats.bestStreak)],
    [copy.longest, formatDuration(stats.longestMs)],
    [copy.average, formatDuration(stats.totalMs / Math.max(1, stats.sessions))],
  ];

  return (
    <>
      <section aria-labelledby={statsId}>
        <h3 id={statsId} className={styles.sectionTitle}>
          {pl.chronicleBook.statsLabel}
        </h3>
        <dl className={styles.stats}>
          {tiles.map(([label, value]) => (
            <div key={label} className={styles.stat}>
              <dt className={styles.statLabel}>{label}</dt>
              <dd className={styles.statValue}>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby={historyId}>
        <h3 id={historyId} className={styles.sectionTitle}>
          {pl.chronicleBook.historyLabel}
        </h3>
        <ol className={styles.days}>
          {days.slice(0, shown).map((day) => (
            <BookDayCard key={day.day} day={day} today={today} />
          ))}
        </ol>
        {shown < days.length && (
          <Button block className={styles.more} onClick={() => setShown((n) => n + DAYS_PER_PAGE)}>
            {pl.chronicleBook.more}
          </Button>
        )}
      </section>
    </>
  );
}

function BookDayCard({ day, today }: { readonly day: BookDay; readonly today: DayKey }) {
  return (
    <li className={styles.day}>
      <div className={styles.dayHead}>
        <h4 className={styles.dayTitle}>{formatDayHeading(day.day, today)}</h4>
        <span className={styles.dayTotal}>{formatDuration(day.totalMs)}</span>
      </div>
      <ul className={styles.entries}>
        {day.entries.map((item) => (
          <BookEntry key={item.entry.id} item={item} />
        ))}
      </ul>
    </li>
  );
}

function BookEntry({ item }: { readonly item: ChronicleEntry }) {
  const { entry, achievements, rooms, rewards } = item;
  const rewardsText = pl.chronicleBook.rewards(rewards.skillPoints, rewards.keys);
  return (
    <li className={styles.entry}>
      <span className={styles.time}>{formatClockTime(entry.startedAt)}</span>
      <div className={styles.entryBody}>
        <p className={cx(styles.topic, entry.description === '' && styles.untitled)}>
          {entry.description || pl.chronicleBook.untitled}
        </p>
        <p className={styles.meta}>
          {formatDuration(entry.durationMs)}
          {rewardsText && ` · ${rewardsText}`}
        </p>
        {achievements.map((id) => (
          <p key={id} className={styles.event}>
            <MedalIcon group={getAchievement(id).group} earned size={24} />
            {pl.chronicleBook.achievement(pl.achievements.items[id].name)}
          </p>
        ))}
        {rooms.map((room) => (
          <p key={room} className={styles.event}>
            <LineIcon name="house" size={20} />
            {pl.chronicleBook.room(pl.rooms[room].name)}
          </p>
        ))}
      </div>
    </li>
  );
}
