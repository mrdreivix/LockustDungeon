import { useMemo, useRef, useState, type FormEvent, type RefObject } from 'react';
import {
  datesAhead,
  DATE_KINDS,
  isDateKind,
  PLAN_TITLE_MAX_LENGTH,
  type DateKind,
  type PlanItem,
} from '../../domain/planner';
import type { DayKey } from '../../domain/time';
import { formatCalendarDay, formatTimeRange } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { PlanKindDoodle } from '../calendar/PlanKindDoodle';
import { Spread } from './BookSpread';
import {
  ChoiceGroup,
  DayField,
  Empty,
  Field,
  FoldingForm,
  FormButtons,
  FullNote,
  IconButton,
  PageHeading,
  partStyles,
  SectionTitle,
  useReveal,
  focusItem,
  useFocusOnAdd,
} from './BookParts';
import { useBook, type ChapterProps } from './bookContext';
import { Countdown, DateLeaf } from './PlanBits';
import lists from './BookLists.module.css';
import styles from './ChapterPages.module.css';

/**
 * Dates to remember — exams, tests, meetings, other events — with how many days are left:
 * the coming week first, then later ones, and a drawer of those gone by.
 */
export function DatesPage({ request, pageNumber }: ChapterProps) {
  const { today } = useBook();
  const planner = useGameState((state) => state.planner);
  const dates = useMemo(() => datesAhead(planner, today), [planner, today]);
  const showId = request?.kind === 'show' ? request.id : null;
  const [pastOpen, setPastOpen] = useState(() => dates.past.some((item) => item.id === showId));
  const titleRef = useRef<HTMLInputElement>(null);
  useReveal(showId, request?.nonce ?? 0);
  useFocusOnAdd(request, titleRef);
  const startKind = request?.kind === 'add' && request.dateKind ? request.dateKind : 'exam';
  const nothing = dates.week.length + dates.later.length + dates.past.length === 0;
  const [formOpen, setFormOpen] = useState(request?.kind === 'add' || nothing);
  const [typeNow, setTypeNow] = useState(false);

  return (
    <Spread
      pageNumber={pageNumber}
      left={
        <>
          <PageHeading title={pl.book.dates.heading} sub={pl.book.dates.subheading} />
          <FoldingForm
            open={formOpen}
            onOpen={() => {
              setFormOpen(true);
              setTypeNow(true);
            }}
            onClose={() => setFormOpen(false)}
            button={pl.book.dates.add}
            title={pl.book.dates.form.heading}
          >
            <DateForm titleRef={titleRef} startKind={startKind} autoFocus={typeNow} />
          </FoldingForm>
          <section className={styles.section}>
            <SectionTitle count={dates.week.length}>{pl.book.dates.week}</SectionTitle>
            {dates.week.length === 0 ? (
              <Empty>{nothing ? pl.book.dates.empty : pl.book.dates.noWeek}</Empty>
            ) : (
              <DateList items={dates.week} />
            )}
          </section>
        </>
      }
      right={
        <>
          <section className={styles.section}>
            <SectionTitle count={dates.later.length}>{pl.book.dates.later}</SectionTitle>
            {dates.later.length === 0 ? <Empty>—</Empty> : <DateList items={dates.later} />}
          </section>
          {dates.past.length > 0 && (
            <details
              className={lists.drawer}
              open={pastOpen}
              onToggle={(event) => setPastOpen(event.currentTarget.open)}
            >
              <summary>{pl.book.dates.past(dates.past.length)}</summary>
              <DateList items={dates.past} />
            </details>
          )}
        </>
      }
    />
  );
}

function DateList({ items }: { readonly items: readonly PlanItem[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <ul className={lists.list}>
      {items.map((item) =>
        item.id === editing ? (
          <li key={item.id} className={styles.editing}>
            <DateForm
              initial={item}
              startKind={isDateKind(item.kind) ? item.kind : 'event'}
              onDone={() => {
                setEditing(null);
                focusItem(item.id);
              }}
            />
          </li>
        ) : (
          <DateRow key={item.id} item={item} onEdit={() => setEditing(item.id)} />
        ),
      )}
    </ul>
  );
}

function DateRow({ item, onEdit }: { readonly item: PlanItem; readonly onEdit: () => void }) {
  const { today, offerUndo } = useBook();
  const actions = useGameActions();
  return (
    <li data-book-item={item.id} tabIndex={-1} className={cx(lists.row, styles.dateRow)}>
      <DateLeaf day={item.day} />
      <span className={lists.text}>
        <span className={cx(lists.title, styles.dateTitle)}>
          <PlanKindDoodle kind={item.kind} size={16} className={lists.doodle} />
          <span>{item.title}</span>
        </span>
        <span className={cx(lists.meta, styles.dateMeta)}>
          <span>
            {pl.calendar.kinds[item.kind]}
            {item.time && ` · ${formatTimeRange(item.time, item.endTime)}`}
            <span className="sr-only">{`, ${formatCalendarDay(item.day, today)}`}</span>
          </span>
          <Countdown day={item.day} today={today} />
        </span>
      </span>
      <span className={lists.actions}>
        <IconButton icon="pencil" label={pl.book.edit(item.title)} onClick={onEdit} />
        <IconButton
          icon="trash"
          danger
          label={pl.book.crossOut(item.title)}
          onClick={(fromKeyboard) => {
            const removed = actions.removePlan(item.id);
            if (removed) {
              offerUndo(
                pl.book.crossedOut(removed.title),
                () => actions.restorePlan(removed),
                fromKeyboard,
              );
            }
          }}
        />
      </span>
    </li>
  );
}

function DateForm({
  initial,
  startKind,
  onDone,
  titleRef,
  autoFocus = false,
}: {
  readonly initial?: PlanItem;
  readonly startKind: DateKind;
  readonly onDone?: () => void;
  readonly titleRef?: RefObject<HTMLInputElement | null>;
  readonly autoFocus?: boolean;
}) {
  const { today } = useBook();
  const actions = useGameActions();
  const [kind, setKind] = useState<DateKind>(startKind);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [day, setDay] = useState<DayKey | ''>(initial?.day ?? today);
  const [start, setStart] = useState(initial?.time ?? '');
  const [end, setEnd] = useState(initial?.endTime ?? '');
  const [full, setFull] = useState(false);
  const ownRef = useRef<HTMLInputElement>(null);
  const inputRef = titleRef ?? ownRef;
  const copy = pl.book.dates.form;
  const endWrong = end !== '' && (start === '' || end <= start);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim() === '' || day === '' || endWrong) return;
    const draft = {
      day,
      kind,
      title,
      time: start === '' ? null : start,
      endTime: start === '' || end === '' ? null : end,
    };
    if (initial) {
      if (actions.editPlan(initial.id, draft)) onDone?.();
      return;
    }
    const added = actions.addPlan(draft);
    setFull(added === null);
    if (!added) return;
    setTitle('');
    setStart('');
    setEnd('');
    inputRef.current?.focus();
  };

  return (
    <form
      className={styles.form}
      onSubmit={submit}
      onKeyDown={(event) => {
        if (initial && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onDone?.();
        }
      }}
    >
      <ChoiceGroup
        label={copy.kind}
        value={kind}
        onChange={setKind}
        choices={DATE_KINDS.map((option) => ({
          value: option,
          label: pl.calendar.kinds[option],
          icon: <PlanKindDoodle kind={option} size={18} />,
        }))}
      />
      <Field label={copy.what}>
        {(id) => (
          <input
            ref={inputRef}
            id={id}
            className={partStyles.input}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={pl.calendar.form.placeholder[kind]}
            maxLength={PLAN_TITLE_MAX_LENGTH}
            autoComplete="off"
            enterKeyHint="done"
            autoFocus={autoFocus || initial !== undefined}
          />
        )}
      </Field>
      <DayField label={pl.book.when} value={day} onChange={setDay} today={today} />
      <div className={styles.timeRow}>
        <Field label={copy.from} optional>
          {(id) => (
            <input
              id={id}
              type="time"
              step={300}
              className={cx(partStyles.input, styles.timeInput)}
              value={start}
              onChange={(event) => {
                setStart(event.target.value);
                if (event.target.value === '') setEnd('');
              }}
            />
          )}
        </Field>
        <Field label={copy.to} optional>
          {(id) => (
            <input
              id={id}
              type="time"
              step={300}
              className={cx(partStyles.input, styles.timeInput)}
              value={end}
              min={start || undefined}
              disabled={start === ''}
              aria-invalid={endWrong}
              onChange={(event) => setEnd(event.target.value)}
            />
          )}
        </Field>
      </div>
      {endWrong && (
        <p className={styles.error} role="alert">
          {copy.endBeforeStart}
        </p>
      )}
      <FormButtons
        submit={initial ? pl.book.save : copy.add}
        disabled={title.trim() === '' || day === '' || endWrong}
        onCancel={initial ? onDone : undefined}
      />
      <FullNote show={full} />
    </form>
  );
}
