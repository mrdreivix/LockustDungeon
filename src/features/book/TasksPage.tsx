import { useMemo, useRef, useState, type FormEvent, type RefObject } from 'react';
import {
  doneTasks,
  openTasksByPriority,
  PLAN_PRIORITIES,
  PLAN_TITLE_MAX_LENGTH,
  type PlanItem,
  type PlanPriority,
} from '../../domain/planner';
import type { DayKey } from '../../domain/time';
import { pl } from '../../i18n/pl';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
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
import { PRIORITY_INK } from './bookColors';
import { useBook, type ChapterProps } from './bookContext';
import lists from './BookLists.module.css';
import styles from './ChapterPages.module.css';

/**
 * Tasks under three headings — very important, important, not so important — each with the
 * nearest first (late ones on top), and a drawer of the ones already done.
 */
export function TasksPage({ request, pageNumber }: ChapterProps) {
  const planner = useGameState((state) => state.planner);
  const groups = useMemo(() => openTasksByPriority(planner), [planner]);
  const done = useMemo(() => doneTasks(planner), [planner]);
  const showId = request?.kind === 'show' ? request.id : null;
  // the page opens anew for every request, so a done task to show opens the drawer from the start
  const [doneOpen, setDoneOpen] = useState(() => done.some((task) => task.id === showId));
  const noTasks = done.length === 0 && PLAN_PRIORITIES.every((key) => groups[key].length === 0);
  const [formOpen, setFormOpen] = useState(request?.kind === 'add' || noTasks);
  const [typeNow, setTypeNow] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useReveal(showId, request?.nonce ?? 0);
  useFocusOnAdd(request, titleRef);

  const group = (priority: PlanPriority) => (
    <section className={styles.section}>
      <SectionTitle marker={PRIORITY_INK[priority]} count={groups[priority].length}>
        {pl.book.tasks.priorities[priority]}
      </SectionTitle>
      {groups[priority].length === 0 ? (
        <Empty>{pl.book.tasks.emptyGroup}</Empty>
      ) : (
        <TaskList tasks={groups[priority]} />
      )}
    </section>
  );

  return (
    <Spread
      pageNumber={pageNumber}
      left={
        <>
          <PageHeading title={pl.book.tasks.heading} sub={pl.book.tasks.subheading} />
          <FoldingForm
            open={formOpen}
            onOpen={() => {
              setFormOpen(true);
              setTypeNow(true);
            }}
            onClose={() => setFormOpen(false)}
            button={pl.book.tasks.add}
            title={pl.book.tasks.form.heading}
          >
            <TaskForm titleRef={titleRef} autoFocus={typeNow} />
          </FoldingForm>
          {group('high')}
        </>
      }
      right={
        <>
          {group('normal')}
          {group('low')}
          {done.length > 0 && (
            <details
              className={lists.drawer}
              open={doneOpen}
              onToggle={(event) => setDoneOpen(event.currentTarget.open)}
            >
              <summary>{pl.book.tasks.done(done.length)}</summary>
              <TaskList tasks={done} />
            </details>
          )}
        </>
      }
    />
  );
}

function TaskList({ tasks }: { readonly tasks: readonly PlanItem[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <ul className={lists.list}>
      {tasks.map((task) =>
        task.id === editing ? (
          <li key={task.id} className={styles.editing}>
            <TaskForm
              initial={task}
              onDone={() => {
                setEditing(null);
                focusItem(task.id);
              }}
            />
          </li>
        ) : (
          <TaskRow key={task.id} task={task} onEdit={() => setEditing(task.id)} />
        ),
      )}
    </ul>
  );
}

function TaskRow({ task, onEdit }: { readonly task: PlanItem; readonly onEdit: () => void }) {
  const { today, offerUndo } = useBook();
  const actions = useGameActions();
  const late = !task.done && task.day < today;
  return (
    <li data-book-item={task.id} tabIndex={-1} className={lists.row}>
      <label className={cx(lists.label, task.done && lists.done)}>
        <input
          type="checkbox"
          className={lists.check}
          checked={task.done}
          onChange={() => actions.togglePlan(task.id)}
        />
        <span className={lists.text}>
          <span className={lists.title}>{task.title}</span>
          <span className={cx(lists.meta, late && lists.late)}>
            {pl.book.taskDue(task.day, today)}
            {task.time && ` · ${task.time}`}
          </span>
        </span>
      </label>
      <span className={lists.actions}>
        <IconButton icon="pencil" label={pl.book.edit(task.title)} onClick={onEdit} />
        <IconButton
          icon="trash"
          danger
          label={pl.book.crossOut(task.title)}
          onClick={(fromKeyboard) => {
            const removed = actions.removePlan(task.id);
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

function TaskForm({
  initial,
  onDone,
  titleRef,
  autoFocus = false,
}: {
  /** The task being changed; a new one when left out. */
  readonly initial?: PlanItem;
  readonly onDone?: () => void;
  readonly titleRef?: RefObject<HTMLInputElement | null>;
  readonly autoFocus?: boolean;
}) {
  const { today } = useBook();
  const actions = useGameActions();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [priority, setPriority] = useState<PlanPriority>(initial?.priority ?? 'normal');
  const [day, setDay] = useState<DayKey | ''>(initial?.day ?? today);
  const [full, setFull] = useState(false);
  const ownRef = useRef<HTMLInputElement>(null);
  const inputRef = titleRef ?? ownRef;
  const copy = pl.book.tasks.form;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim() === '' || day === '') return;
    const draft = {
      day,
      kind: 'task' as const,
      title,
      time: initial?.time ?? null,
      endTime: initial?.endTime ?? null,
      priority,
    };
    if (initial) {
      if (actions.editPlan(initial.id, draft)) onDone?.();
      return;
    }
    const added = actions.addPlan(draft);
    setFull(added === null);
    if (!added) return;
    setTitle('');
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
      <Field label={copy.what}>
        {(id) => (
          <input
            ref={inputRef}
            id={id}
            className={partStyles.input}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={copy.placeholder}
            maxLength={PLAN_TITLE_MAX_LENGTH}
            autoComplete="off"
            enterKeyHint="done"
            autoFocus={autoFocus || initial !== undefined}
          />
        )}
      </Field>
      <ChoiceGroup
        label={copy.priority}
        value={priority}
        onChange={setPriority}
        choices={PLAN_PRIORITIES.map((option) => ({
          value: option,
          label: pl.book.tasks.priorities[option],
          icon: <span className={lists.dot} style={{ background: PRIORITY_INK[option] }} />,
        }))}
      />
      <DayField label={pl.book.when} value={day} onChange={setDay} today={today} />
      <FormButtons
        submit={initial ? pl.book.save : copy.add}
        disabled={title.trim() === '' || day === ''}
        onCancel={initial ? onDone : undefined}
      />
      <FullNote show={full} />
    </form>
  );
}
