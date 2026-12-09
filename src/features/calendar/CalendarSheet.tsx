import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  addMonths,
  monthOf,
  sameDayMonthsLater,
  sameMonth,
  type CalendarMonth,
} from '../../domain/month';
import { plansByDay } from '../../domain/planner';
import { addDays, dayKeyOf, type DayKey } from '../../domain/time';
import { monthName } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { useClock, useGameActions, useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { useSounds } from '../sound/soundContext';
import { usePrefersReducedMotion } from '../../ui/hooks/usePrefersReducedMotion';
import { LineIcon } from '../../ui/icons/LineIcon';
import { Sheet } from '../../ui/Sheet';
import { CalendarPage } from './CalendarPage';
import { calendarPage, keyboardStep, turnDirection, type CalendarDay } from './calendarView';
import { DayPanel } from './DayPanel';
import styles from './CalendarSheet.module.css';

interface CalendarSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** The salon calendar, opened from the mantel: month pages to leaf through, and plans per day. */
export function CalendarSheet({ open, onClose }: CalendarSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={pl.calendar.title} closeLabel={pl.calendar.close}>
      <Calendar />
    </Sheet>
  );
}

/** A page turning away: the month it showed, and which way it goes. */
interface Turn {
  readonly id: number;
  readonly from: CalendarMonth;
  readonly direction: 1 | -1;
}

interface View {
  readonly month: CalendarMonth;
  /** Always a day of `month`. */
  readonly selected: DayKey;
  readonly turn: Turn | null;
}

/** A finger has to travel this far sideways to turn a page. */
const SWIPE_PX = 46;
const TURN_MS = 540;
const TURN_EASING = 'cubic-bezier(0.42, 0.05, 0.36, 1)';

function Calendar() {
  const clock = useClock();
  const actions = useGameActions();
  const planner = useGameState((state) => state.planner);
  const today = dayKeyOf(clock.now());
  const reducedMotion = usePrefersReducedMotion();
  const { salon: sounds } = useSounds();
  const [view, setView] = useState<View>(() => ({
    month: monthOf(today),
    selected: today,
    turn: null,
  }));
  const liveRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  /** Focus follows the selected day after a keyboard move (also onto a new page). */
  const focusDay = useRef(false);
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);

  const byDay = useMemo(() => plansByDay(planner), [planner]);
  const page = useMemo(() => calendarPage(view.month, byDay, today), [view.month, byDay, today]);
  const ghost = useMemo(
    () => (view.turn ? calendarPage(view.turn.from, byDay, today) : null),
    [view.turn, byDay, today],
  );
  const selectedItems = byDay.get(view.selected) ?? [];

  /** Shows `day`, turning pages if it is in another month. */
  const goTo = (day: DayKey) =>
    setView((current) => {
      const month = monthOf(day);
      const direction = turnDirection(current.month, month);
      if (direction === 0) return { ...current, selected: day };
      return {
        month,
        selected: day,
        turn: { id: (current.turn?.id ?? 0) + 1, from: current.month, direction },
      };
    });

  /** Turns `amount` pages; today is chosen on its own month, else the same day of the month. */
  const turnBy = (amount: number) => {
    const month = addMonths(view.month, amount);
    goTo(sameMonth(month, monthOf(today)) ? today : sameDayMonthsLater(view.selected, amount));
  };

  // the page turns over the rings: forwards it flips up and away, backwards the earlier page
  // comes down over the top
  useLayoutEffect(() => {
    const turn = view.turn;
    if (!turn) return;
    sounds?.play(turn.direction === 1 ? 'pageTurn1' : 'pageTurn2', { volume: 0.5 });
    const done = () =>
      setView((current) => (current.turn?.id === turn.id ? { ...current, turn: null } : current));
    const turning = turn.direction === 1 ? ghostRef.current : liveRef.current;
    if (reducedMotion || !turning || typeof turning.animate !== 'function') {
      done();
      return;
    }
    const flat = { transform: 'rotateX(0deg)', filter: 'brightness(1)' };
    const over = { transform: 'rotateX(118deg)', filter: 'brightness(0.72)' };
    const animation = turning.animate(turn.direction === 1 ? [flat, over] : [over, flat], {
      duration: TURN_MS,
      easing: TURN_EASING,
    });
    animation.onfinish = done;
    return () => animation.cancel();
  }, [view.turn, reducedMotion, sounds]);

  useLayoutEffect(() => {
    if (!focusDay.current) return;
    focusDay.current = false;
    liveRef.current?.querySelector<HTMLElement>(`[data-day="${view.selected}"]`)?.focus();
  }, [view.selected]);

  const onGridKey = (event: KeyboardEvent<HTMLButtonElement>, day: CalendarDay) => {
    const step = keyboardStep(event.key, day.column);
    if (!step) return;
    event.preventDefault();
    focusDay.current = true;
    if ('days' in step) goTo(addDays(day.day, step.days));
    else goTo(sameDayMonthsLater(day.day, step.months));
  };

  const startSwipe = (event: PointerEvent<HTMLDivElement>) => {
    swiped.current = false;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    swipe.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  };
  const endSwipe = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < 1.4 * Math.abs(dy)) return;
    // the click that may follow is not a choice of day
    swiped.current = true;
    window.setTimeout(() => (swiped.current = false), 350);
    turnBy(dx < 0 ? 1 : -1);
  };

  const onToday = sameMonth(view.month, monthOf(today)) && view.selected === today;
  const previous = addMonths(view.month, -1);
  const next = addMonths(view.month, 1);
  const turning = view.turn ? (view.turn.direction === 1 ? 'forward' : 'backward') : undefined;

  return (
    <div className={styles.calendar}>
      <div
        className={styles.board}
        onPointerDown={startSwipe}
        onPointerUp={endSwipe}
        onPointerCancel={() => (swipe.current = null)}
      >
        <div className={styles.stack} data-turn={turning}>
          <CalendarPage
            ref={liveRef}
            className={styles.live}
            page={page}
            today={today}
            selected={view.selected}
            onSelect={(day) => {
              if (swiped.current) {
                swiped.current = false;
                return;
              }
              goTo(day);
            }}
            onGridKey={onGridKey}
          />
          {ghost && view.turn && (
            <CalendarPage
              key={view.turn.id}
              ref={ghostRef}
              className={styles.ghost}
              page={ghost}
              today={today}
              selected={null}
              still
            />
          )}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {pl.calendar.gridLabel(monthName(view.month.month), view.month.year)}
      </p>

      <div className={styles.nav}>
        <button type="button" className={styles.turn} onClick={() => turnBy(-1)}>
          <LineIcon name="chevron" size={18} />
          <span className="sr-only">{pl.calendar.previous}: </span>
          {monthName(previous.month)}
        </button>
        <button
          type="button"
          className={cx(styles.turn, styles.today)}
          onClick={() => goTo(today)}
          disabled={onToday}
          title={pl.calendar.backToToday}
        >
          {pl.calendar.today}
        </button>
        <button type="button" className={cx(styles.turn, styles.next)} onClick={() => turnBy(1)}>
          <span className="sr-only">{pl.calendar.next}: </span>
          {monthName(next.month)}
          <LineIcon name="chevron" size={18} />
        </button>
      </div>

      <DayPanel
        day={view.selected}
        today={today}
        items={selectedItems}
        onAdd={actions.addPlan}
        onToggle={actions.togglePlan}
        onRemove={actions.removePlan}
        onRestore={actions.restorePlan}
      />
    </div>
  );
}
