import { dayKeyOf } from '../../domain/time';
import { formatDuration } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { useClock, useGameState } from '../../state/react/gameContext';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import typography from '../../ui/typography.module.css';
import { CalendarChip } from '../calendar/CalendarChip';
import { useOpenPlansToday } from '../calendar/useTodayPlans';
import { FireCard } from './FireCard';
import styles from './SalonHome.module.css';

interface SalonHomeProps {
  readonly onStartStudy: () => void;
  readonly onOpenCalendar: () => void;
}

/**
 * What the salon panel shows while Pufek rests: greeting (with today's date on a little
 * calendar that opens the big one), the big start button and the fire.
 */
export function SalonHome({ onStartStudy, onOpenCalendar }: SalonHomeProps) {
  const clock = useClock();
  const lastEntry = useGameState((state) => state.history[0]);
  const openToday = useOpenPlansToday();
  const now = clock.now();
  const hour = new Date(now).getHours();

  return (
    <div className={styles.home}>
      <div className={styles.top}>
        <div>
          <p className={typography.eyebrow}>{pl.salon.eyebrow}</p>
          <h1 className={typography.heading}>{pl.salon.greeting(hour)}</h1>
        </div>
        <CalendarChip today={dayKeyOf(now)} open={openToday} onOpen={onOpenCalendar} />
      </div>
      <p className={cx(typography.lead, styles.lead)}>{pl.salon.lead}</p>
      <Button variant="primary" size="large" block onClick={onStartStudy}>
        {pl.salon.start}
      </Button>
      <FireCard />
      {lastEntry && (
        <p className={styles.last}>
          {pl.salon.lastEntry} <strong>{lastEntry.description || pl.salon.noDescription}</strong>
          {' · '}
          {formatDuration(lastEntry.durationMs)}
        </p>
      )}
    </div>
  );
}
