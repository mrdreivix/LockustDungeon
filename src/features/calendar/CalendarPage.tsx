import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import type { PlanItem } from '../../domain/planner';
import type { DayKey } from '../../domain/time';
import { formatCalendarDay, formatCalendarHeading, monthName } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import type { CalendarDay, CalendarPage as Page } from './calendarView';
import {
  CatDoodle,
  CupDoodle,
  PageCurl,
  Ring,
  StarDoodle,
  TodayRing,
  Underline,
} from './Doodles';
import { PlanKindDoodle } from './PlanKindDoodle';
import styles from './CalendarPage.module.css';

/** How many plans the little note under the pointer lists before "and N more". */
const NOTE_ITEMS = 4;
/** The note's width (it is placed in code, so it stays on the page). */
const NOTE_WIDTH = 214;

interface CalendarPageProps {
  readonly page: Page;
  readonly today: DayKey;
  /** The day shown below the page; it takes the keyboard focus in the grid. */
  readonly selected: DayKey | null;
  /** A page that is just turning away: drawn, but not for pointing or reading. */
  readonly still?: boolean;
  readonly onSelect?: (day: DayKey) => void;
  readonly onGridKey?: (event: KeyboardEvent<HTMLButtonElement>, day: CalendarDay) => void;
  readonly className?: string;
  readonly ref?: RefObject<HTMLDivElement | null>;
}

/** The day under the mouse pointer and where its cell is in the grid. */
interface Hover {
  readonly day: DayKey;
  readonly row: number;
  readonly x: number;
  readonly top: number;
  readonly bottom: number;
}

/**
 * One page of the calendar in the style of the player's design: cream paper with a spiral
 * binding, the month's name written by hand, and the days with little doodles for what is
 * planned. Pointing at a day with the mouse shows a note with its plans.
 */
export function CalendarPage({
  page,
  today,
  selected,
  still = false,
  onSelect,
  onGridKey,
  className,
  ref,
}: CalendarPageProps) {
  const titleId = useId();
  const gridRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const { month, year } = page.month;
  // the pointer may rest on a cell while the page turns: the note is for the day there now
  const hovered = hover && page.weeks[hover.row]?.find((day) => day?.day === hover.day);

  const pointAt = (event: PointerEvent<HTMLButtonElement>, day: CalendarDay, row: number) => {
    if (event.pointerType !== 'mouse' || !gridRef.current) return;
    const box = gridRef.current.getBoundingClientRect();
    const cell = event.currentTarget.getBoundingClientRect();
    setHover({
      day: day.day,
      row,
      x: cell.left - box.left + cell.width / 2,
      top: cell.top - box.top,
      bottom: cell.bottom - box.top,
    });
  };

  return (
    <div
      ref={ref}
      className={cx(styles.page, className)}
      aria-hidden={still || undefined}
      inert={still || undefined}
    >
      <div className={styles.rings} aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <Ring key={index} className={styles.ring} />
        ))}
      </div>
      <h3 id={titleId} className={styles.title}>
        <span className={styles.month}>{monthName(month)}</span>{' '}
        <span className={styles.year}>{year}</span>
      </h3>
      <Underline className={styles.underline} />
      <div ref={gridRef} className={styles.gridBox} onPointerLeave={() => setHover(null)}>
        <table className={styles.grid} role="grid" aria-labelledby={titleId}>
          <thead>
            <tr>
              {pl.calendar.weekdays.map((name, column) => (
                <th
                  key={name}
                  scope="col"
                  abbr={pl.calendar.weekdayNames[column]}
                  className={cx(styles.weekday, column === 6 && styles.sunday)}
                >
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {page.weeks.map((week, row) => (
              <tr key={row}>
                {week.map((day, column) =>
                  day ? (
                    <td
                      key={day.day}
                      role="gridcell"
                      aria-selected={day.day === selected}
                      className={styles.cell}
                    >
                      <button
                        type="button"
                        className={cx(
                          styles.day,
                          day.isToday && styles.today,
                          day.isPast && styles.past,
                          day.column === 6 && styles.sunday,
                          day.day === selected && styles.selected,
                        )}
                        tabIndex={day.day === selected ? 0 : -1}
                        data-day={day.day}
                        aria-label={pl.calendar.dayLabel(
                          formatCalendarDay(day.day, today),
                          day.plans,
                          day.isToday,
                        )}
                        aria-current={day.isToday ? 'date' : undefined}
                        onClick={() => onSelect?.(day.day)}
                        onKeyDown={(event) => onGridKey?.(event, day)}
                        onPointerEnter={(event) => pointAt(event, day, row)}
                      >
                        {day.isToday && <TodayRing className={styles.todayRing} />}
                        <span className={styles.date}>{day.date}</span>
                        <span className={styles.marks}>
                          {day.marks.map((mark) =>
                            mark.kind === 'task' ? (
                              mark.done ? (
                                <CupDoodle key="task" className={styles.mark} />
                              ) : (
                                <StarDoodle key="task" className={styles.mark} />
                              )
                            ) : (
                              <CatDoodle
                                key="meeting"
                                className={cx(styles.mark, mark.done && styles.markDone)}
                              />
                            ),
                          )}
                        </span>
                      </button>
                    </td>
                  ) : (
                    <td key={`empty-${column}`} className={styles.cell} />
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {hover && hovered && !still && (
          <DayNote
            day={hovered}
            hover={hover}
            today={today}
            width={gridRef.current?.clientWidth ?? NOTE_WIDTH}
          />
        )}
      </div>
      <PageCurl className={styles.curl} />
    </div>
  );
}

/** The little note that shows what is planned on the day under the mouse pointer. */
function DayNote({
  day,
  hover,
  today,
  width,
}: {
  readonly day: CalendarDay;
  readonly hover: Hover;
  readonly today: DayKey;
  readonly width: number;
}) {  const noteWidth = Math.min(NOTE_WIDTH, width - 8);
  const left = Math.min(Math.max(4, hover.x - noteWidth / 2), width - noteWidth - 4);
  const below = hover.row < 3;
  const shown: readonly PlanItem[] = day.items.slice(0, NOTE_ITEMS);
  return (
    <div
      className={cx(styles.note, below ? styles.noteBelow : styles.noteAbove)}
      style={{
        left,
        width: noteWidth,
        ...(below ? { top: hover.bottom + 2 } : { bottom: `calc(100% - ${hover.top - 2}px)` }),
      }}
      aria-hidden="true"
    >
      <p className={styles.noteDay}>
        {day.isToday ? `${pl.calendar.today} · ` : ''}
        {formatCalendarHeading(day.day, today)}
      </p>
      {shown.length === 0 ? (
        <p className={styles.noteEmpty}>{pl.calendar.nothingPlanned}</p>
      ) : (
        <ul className={styles.noteList}>
          {shown.map((item) => (
            <li key={item.id} className={cx(styles.noteItem, item.done && styles.noteDone)}>
              <PlanKindDoodle kind={item.kind} done={item.done} size={15} />
              {item.time && <span className={styles.noteTime}>{item.time}</span>}
              <span className={styles.noteTitle}>{item.title}</span>
            </li>
          ))}
        </ul>
      )}
      {day.items.length > NOTE_ITEMS && (
        <p className={styles.noteMore}>{pl.calendar.more(day.items.length - NOTE_ITEMS)}</p>
      )}
    </div>
  );
}
