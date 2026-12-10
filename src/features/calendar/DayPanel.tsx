import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  PLAN_KINDS,
  PLAN_TITLE_MAX_LENGTH,
  type PlanDraft,
  type PlanItem,
  type PlanKind,
} from '../../domain/planner';
import type { DayKey } from '../../domain/time';
import {
  formatCalendarDate,
  formatCalendarDay,
  formatCalendarHeading,
  formatTimeRange,
} from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { PlanKindDoodle } from './PlanKindDoodle';
import styles from './DayPanel.module.css';

/** How long "crossed out — undo" stays. */
const UNDO_MS = 7000;

interface DayPanelProps {
  readonly day: DayKey;
  readonly today: DayKey;
  readonly items: readonly PlanItem[];
  /** `null` when nothing could be written (an empty title, or a full calendar). */
  readonly onAdd: (draft: PlanDraft) => PlanItem | null;
  readonly onToggle: (id: string) => void;
  readonly onRemove: (id: string) => PlanItem | null;
  readonly onRestore: (item: PlanItem) => void;
}

/**
 * The chosen day under the calendar page: what is planned, with boxes to tick things off and a
 * way to cross them out (with undo), and a short form to write down something new.
 */
export function DayPanel({
  day,
  today,
  items,
  onAdd,
  onToggle,
  onRemove,
  onRestore,
}: DayPanelProps) {
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [removed, setRemoved] = useState<PlanItem | null>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const focusAfterRestore = useRef<string | null>(null);
  const checkboxes = useRef(new Map<string, HTMLInputElement>());

  // "undo" is about the day on screen, and only for a moment
  useEffect(() => setRemoved(null), [day]);
  useEffect(() => {
    if (!removed) return;
    const timer = window.setTimeout(() => {
      // the undo button goes away: keep the keyboard focus in the panel
      if (document.activeElement === undoRef.current) headingRef.current?.focus();
      setRemoved(null);
    }, UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [removed]);
  useEffect(() => {
    if (removed) undoRef.current?.focus();
  }, [removed]);
  useEffect(() => {
    const id = focusAfterRestore.current;
    if (id === null) return;
    focusAfterRestore.current = null;
    checkboxes.current.get(id)?.focus();
  }, [items]);

  const heading =
    day === today
      ? `${pl.calendar.today} · ${formatCalendarDay(day, today)}`
      : formatCalendarHeading(day, today);

  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <h3 ref={headingRef} id={headingId} className={styles.heading} tabIndex={-1}>
        {heading}
      </h3>

      {items.length === 0 ? (
        <p className={styles.empty}>{pl.calendar.emptyDay}</p>
      ) : (
        <ul
          className={styles.list}
          aria-label={pl.calendar.listLabel(formatCalendarDate(day, today))}
        >
          {items.map((item) => (
            <li key={item.id} className={cx(styles.item, item.done && styles.done)}>
              <label className={styles.check}>
                <input
                  ref={(input: HTMLInputElement | null) => {
                    if (input) checkboxes.current.set(item.id, input);
                    else checkboxes.current.delete(item.id);
                  }}
                  type="checkbox"
                  className={styles.box}
                  checked={item.done}
                  onChange={() => onToggle(item.id)}
                />
                <PlanKindDoodle
                  kind={item.kind}
                  done={item.done}
                  size={20}
                  className={styles.kind}
                />
                <span className={styles.text}>
                  {item.time && (
                    <span className={styles.time}>{formatTimeRange(item.time, item.endTime)}</span>
                  )}
                  <span className={styles.title}>{item.title}</span>
                  <span className="sr-only">
                    {' – '}
                    {pl.calendar.kinds[item.kind]}
                  </span>
                </span>
              </label>
              <button
                type="button"
                className={styles.remove}
                aria-label={pl.calendar.remove(item.title)}
                title={pl.calendar.remove(item.title)}
                onClick={() => {
                  const gone = onRemove(item.id);
                  if (gone) setRemoved(gone);
                }}
              >
                <LineIcon name="trash" size={19} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {removed && (
        <div className={styles.undo} role="status">
          <span className={styles.undoText}>{pl.calendar.removed(removed.title)}</span>
          <button
            ref={undoRef}
            type="button"
            className={styles.undoButton}
            onClick={() => {
              focusAfterRestore.current = removed.id;
              onRestore(removed);
              setRemoved(null);
            }}
          >
            {pl.calendar.undo}
          </button>
        </div>
      )}

      <AddPlanForm day={day} today={today} onAdd={onAdd} />
    </section>
  );
}

function AddPlanForm({
  day,
  today,
  onAdd,
}: {
  readonly day: DayKey;
  readonly today: DayKey;
  readonly onAdd: (draft: PlanDraft) => PlanItem | null;
}) {
  const [kind, setKind] = useState<PlanKind>('task');
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [full, setFull] = useState(false);
  const titleId = useId();
  const timeId = useId();
  const kindName = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  // the next one can be typed right away with a keyboard; on phones it would cover the page
  const keepTyping = useMemo(() => window.matchMedia('(pointer: fine)').matches, []);
  const copy = pl.calendar.form;

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (title.trim() === '') return;
    const added = onAdd({ day, kind, title, time: time === '' ? null : time });
    setFull(added === null);
    if (!added) return;
    setTitle('');
    setTime('');
    if (keepTyping) titleRef.current?.focus();
  };

  return (
    <form className={styles.form} onSubmit={add}>
      <p className={styles.formHeading}>{copy.heading(formatCalendarDate(day, today))}</p>
      <div className={styles.kinds} role="radiogroup" aria-label={copy.kind}>
        {PLAN_KINDS.map((option) => (
          <label key={option} className={cx(styles.kindOption, kind === option && styles.kindOn)}>
            <input
              type="radio"
              name={kindName}
              value={option}
              className={styles.kindInput}
              checked={kind === option}
              onChange={() => setKind(option)}
            />
            <PlanKindDoodle kind={option} size={20} />
            {pl.calendar.kinds[option]}
          </label>
        ))}
      </div>
      <div className={styles.field}>
        <label htmlFor={titleId} className={styles.label}>
          {copy.what}
        </label>
        <input
          ref={titleRef}
          id={titleId}
          className={styles.input}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={copy.placeholder[kind]}
          maxLength={PLAN_TITLE_MAX_LENGTH}
          autoComplete="off"
          enterKeyHint="done"
        />
      </div>
      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={timeId} className={styles.label}>
            {copy.time} <span className={styles.optional}>{copy.optional}</span>
          </label>
          <input
            id={timeId}
            type="time"
            step={300}
            className={cx(styles.input, styles.timeInput)}
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </div>
        <Button
          type="submit"
          variant="primary"
          className={styles.add}
          disabled={title.trim() === ''}
        >
          {copy.add}
        </Button>
      </div>
      {full && (
        <p className={styles.full} role="alert">
          {copy.full}
        </p>
      )}
    </form>
  );
}
