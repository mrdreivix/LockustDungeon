import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { deckSummaries } from '../../domain/flashcards';
import { quickNote, sortedNotes, type Note } from '../../domain/notes';
import {
  datesOn,
  overdueTasks,
  PLAN_TITLE_MAX_LENGTH,
  tasksOn,
  upcomingDates,
  type PlanItem,
} from '../../domain/planner';
import { projectProgress } from '../../domain/projects';
import { formatCalendarDate, formatTimeRange } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { PlanKindDoodle } from '../calendar/PlanKindDoodle';
import { Spread } from './BookSpread';
import { BookButton, Card, Empty, PageHeading, ProgressBar } from './BookParts';
import { NOTE_PAPER, PRIORITY_INK, PROJECT_FILL } from './bookColors';
import { useBook, type ChapterProps } from './bookContext';
import { Countdown, DateLeaf } from './PlanBits';
import lists from './BookLists.module.css';
import styles from './TodayPage.module.css';

const SHOWN_DECKS = 4;
const SHOWN_NOTES = 4;
const SHOWN_PROJECTS = 3;
const SHOWN_DATES = 3;

/**
 * The first page of the book: everything at a glance — today's tasks and dates and the pinned
 * note on the left; flashcards to review, the next dates, projects and notes on the right.
 */
export function TodayPage({ pageNumber }: ChapterProps) {
  const { today } = useBook();
  return (
    <Spread
      pageNumber={pageNumber}
      left={
        <>
          <PageHeading title={pl.book.today.planHeading(formatCalendarDate(today, today))} />
          <div className={styles.stack}>
            <TodayTasks />
            <div className={styles.pair}>
              <TodayDates />
              <QuickNote />
            </div>
          </div>
        </>
      }
      right={
        <>
          <PageHeading title={pl.book.today.knowledgeHeading} />
          <div className={styles.stack}>
            <Decks />
            <Upcoming />
            <Projects />
            <div className={styles.pair}>
              <Notebook />
              <AddBlock />
            </div>
          </div>
        </>
      }
    />
  );
}

function TodayTasks() {
  const { today } = useBook();
  const planner = useGameState((state) => state.planner);
  const actions = useGameActions();
  const tasks = useMemo(() => tasksOn(planner, today), [planner, today]);
  const overdue = useMemo(() => overdueTasks(planner, today), [planner, today]);
  const done = tasks.filter((task) => task.done).length;
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim() === '') return;
    const added = actions.addPlan({ day: today, kind: 'task', title, time: null });
    if (added) setTitle('');
    inputRef.current?.focus();
  };

  return (
    <Card
      icon="clipboard"
      title={pl.book.today.tasks}
      meta={tasks.length > 0 ? pl.book.today.tasksDone(done, tasks.length) : undefined}
    >
      {tasks.length > 0 && (
        <div className={styles.barSpace}>
          <ProgressBar value={done / tasks.length} label={pl.book.today.tasksProgress} />
        </div>
      )}
      {tasks.length === 0 && overdue.length === 0 && <Empty>{pl.book.today.noTasks}</Empty>}
      {tasks.length > 0 && <TaskChecklist tasks={tasks} />}
      {overdue.length > 0 && (
        <>
          <p className={styles.overdue}>{pl.book.today.overdue}</p>
          <TaskChecklist tasks={overdue} showDue />
        </>
      )}
      {adding ? (
        <form className={styles.quickAdd} onSubmit={add}>
          <input
            ref={inputRef}
            className={styles.quickInput}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                setAdding(false);
              }
            }}
            placeholder={pl.book.tasks.form.placeholder}
            aria-label={pl.book.tasks.form.what}
            maxLength={PLAN_TITLE_MAX_LENGTH}
            autoComplete="off"
            enterKeyHint="done"
            autoFocus
          />
          <BookButton type="submit" variant="gold" small icon="plus" disabled={title.trim() === ''}>
            {pl.book.today.addTask}
          </BookButton>
        </form>
      ) : (
        <div className={styles.buttons}>
          <BookButton icon="plus" small onClick={() => setAdding(true)}>
            {pl.book.today.addTask}
          </BookButton>
        </div>
      )}
    </Card>
  );
}

function TaskChecklist({
  tasks,
  showDue = false,
}: {
  readonly tasks: readonly PlanItem[];
  readonly showDue?: boolean;
}) {
  const { today } = useBook();
  const actions = useGameActions();
  return (
    <ul className={lists.list}>
      {tasks.map((task) => (
        <li key={task.id}>
          <label className={cx(lists.row, lists.label, task.done && lists.done)}>
            <input
              type="checkbox"
              className={lists.check}
              checked={task.done}
              onChange={() => actions.togglePlan(task.id)}
            />
            <span className={lists.text}>
              <span className={lists.title}>{task.title}</span>
              {showDue && (
                <span className={cx(lists.meta, lists.late)}>
                  {pl.book.taskDue(task.day, today)}
                </span>
              )}
            </span>
            {task.priority !== 'normal' && (
              <span
                className={lists.dot}
                style={{ background: PRIORITY_INK[task.priority] }}
                title={pl.book.tasks.priorities[task.priority]}
              />
            )}
            <span className="sr-only">{`, ${pl.book.tasks.priorities[task.priority]}`}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

function TodayDates() {
  const { today, go } = useBook();
  const planner = useGameState((state) => state.planner);
  const dates = useMemo(() => datesOn(planner, today), [planner, today]);
  return (
    <Card icon="calendar" title={pl.book.today.dates}>
      {dates.length === 0 ? (
        <Empty>{pl.book.today.noDates}</Empty>
      ) : (
        <ul className={styles.timeline}>
          {dates.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={lists.lineButton}
                onClick={() => go('dates', { kind: 'show', id: item.id })}
              >
                <LineIcon name="clock" size={16} className={styles.clock} />
                <span className={lists.text}>
                  <span className={styles.time}>
                    {item.time ? formatTimeRange(item.time, item.endTime) : pl.book.wholeDay}
                  </span>
                  <span className={styles.timeTitle}>
                    <PlanKindDoodle kind={item.kind} size={15} className={lists.doodle} />{' '}
                    {item.title}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.buttons}>
        <BookButton
          icon="plus"
          small
          onClick={() => go('dates', { kind: 'add', dateKind: 'meeting' })}
        >
          {pl.book.today.newMeeting}
        </BookButton>
      </div>
    </Card>
  );
}

function QuickNote() {
  const { go } = useBook();
  const notes = useGameState((state) => state.book.notes);
  const note = quickNote(notes);
  return (
    <section
      className={styles.sticky}
      style={{ background: NOTE_PAPER[note?.color ?? 'yellow'] }}
      aria-label={pl.book.today.quickNote}
    >
      <svg className={styles.pushpin} viewBox="0 0 24 28" aria-hidden="true">
        <path d="M12 16v10" stroke="#6b4a2b" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="12" cy="9" r="7" fill="#d9583f" stroke="#7a2a1a" strokeWidth="1.4" />
        <circle cx="9.6" cy="6.8" r="2" fill="#f7a08c" />
      </svg>
      <h4 className={styles.stickyTitle}>
        <LineIcon name="pin" size={15} />
        {pl.book.today.quickNote}
      </h4>
      {note ? (
        <button
          type="button"
          className={styles.stickyText}
          onClick={() => go('notes', { kind: 'show', id: note.id })}
        >
          {note.text}
        </button>
      ) : (
        <>
          <p className={styles.stickyHint}>{pl.book.today.noQuickNote}</p>
          <BookButton small icon="pin" onClick={() => go('notes', { kind: 'add', pinned: true })}>
            {pl.book.today.pinNote}
          </BookButton>
        </>
      )}
    </section>
  );
}

function Decks() {
  const { today, go } = useBook();
  const flashcards = useGameState((state) => state.book.flashcards);
  const decks = useMemo(() => deckSummaries(flashcards, today), [flashcards, today]);
  const due = decks.reduce((sum, deck) => sum + deck.due, 0);
  const shown = [...decks].sort((a, b) => b.due - a.due).slice(0, SHOWN_DECKS);
  return (
    <div className={styles.deckStack}>
      <Card icon="cards" title={pl.book.today.decks}>
        {decks.length === 0 ? (
          <Empty>{pl.book.today.noDecks}</Empty>
        ) : (
          <>
            <p className={styles.due}>
              <LineIcon name="book" size={17} className={styles.dueIcon} />
              {pl.book.today.due(due)}
            </p>
            <ul className={styles.bullets}>
              {shown.map(({ deck, due: deckDue }) => (
                <li key={deck.id}>
                  <button
                    type="button"
                    className={styles.bulletButton}
                    onClick={() => go('flashcards', { kind: 'open', id: deck.id })}
                  >
                    {pl.book.today.deckDue(deck.name, deckDue)}
                  </button>
                </li>
              ))}
            </ul>
            {decks.length > SHOWN_DECKS && (
              <p className={styles.more}>{pl.book.today.more(decks.length - SHOWN_DECKS)}</p>
            )}
          </>
        )}
        <div className={styles.buttons}>
          {decks.length > 0 && (
            <BookButton
              variant="gold"
              icon="play"
              disabled={due === 0}
              onClick={() => go('flashcards', { kind: 'review', deckId: null })}
            >
              {pl.book.today.start}
            </BookButton>
          )}
          <BookButton icon="plus" onClick={() => go('flashcards', { kind: 'add' })}>
            {pl.book.today.newDeck}
          </BookButton>
        </div>
      </Card>
    </div>
  );
}

function Upcoming() {
  const { today, go } = useBook();
  const planner = useGameState((state) => state.planner);
  const upcoming = useMemo(() => upcomingDates(planner, today, SHOWN_DATES), [planner, today]);
  return (
    <Card icon="flag" title={pl.book.today.upcoming}>
      {upcoming.length === 0 ? (
        <Empty>{pl.book.today.noUpcoming}</Empty>
      ) : (
        <ul className={lists.list}>
          {upcoming.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={lists.lineButton}
                onClick={() => go('dates', { kind: 'show', id: item.id })}
              >
                <DateLeaf day={item.day} />
                <span className={lists.text}>
                  <span className={lists.title}>{item.title}</span>
                  <span className={lists.meta}>
                    {pl.calendar.kinds[item.kind]}
                    {item.time && ` · ${formatTimeRange(item.time, item.endTime)}`}
                    <span className="sr-only">{`, ${formatCalendarDate(item.day, today)}`}</span>
                  </span>
                </span>
                <Countdown day={item.day} today={today} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Projects() {
  const { go } = useBook();
  const projects = useGameState((state) => state.book.projects);
  const shown = projects.slice(0, SHOWN_PROJECTS);
  return (
    <Card icon="progress" title={pl.book.today.projects}>
      {shown.length === 0 ? (
        <>
          <Empty>{pl.book.today.noProjects}</Empty>
          <div className={styles.buttons}>
            <BookButton icon="plus" small onClick={() => go('progress', { kind: 'add' })}>
              {pl.book.today.blocks.project}
            </BookButton>
          </div>
        </>
      ) : (
        <ul className={styles.projects}>
          {shown.map((project) => {
            const progress = projectProgress(project);
            return (
              <li key={project.id}>
                <button
                  type="button"
                  className={styles.project}
                  onClick={() => go('progress', { kind: 'open', id: project.id })}
                >
                  <span className={styles.projectHead}>
                    <span className={styles.projectName}>{project.name}</span>
                    <span className={lists.meta}>
                      {pl.book.progress.percent(progress.done, progress.total)}
                    </span>
                  </span>
                  <ProgressBar
                    value={progress.ratio}
                    label={pl.book.progress.progressLabel(project.name)}
                    color={PROJECT_FILL[project.color]}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function Notebook() {
  const { go } = useBook();
  const notes = useGameState((state) => state.book.notes);
  const shown: readonly Note[] = useMemo(() => sortedNotes(notes).slice(0, SHOWN_NOTES), [notes]);
  return (
    <Card icon="notebook" title={pl.book.today.notebook} className={styles.notebook}>
      {shown.length === 0 ? (
        <Empty>{pl.book.today.noNotes}</Empty>
      ) : (
        <ul className={styles.lined}>
          {shown.map((note) => (
            <li key={note.id}>
              <button
                type="button"
                className={styles.noteLine}
                onClick={() => go('notes', { kind: 'show', id: note.id })}
              >
                <span className={styles.noteDot} style={{ background: NOTE_PAPER[note.color] }} />
                <span className={styles.noteText}>{note.text.split('\n')[0]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.buttons}>
        <BookButton icon="plus" small onClick={() => go('notes', { kind: 'add' })}>
          {pl.book.today.newNote}
        </BookButton>
      </div>
    </Card>
  );
}

function AddBlock() {
  const { go } = useBook();
  const titleId = useId();
  const blocks = pl.book.today.blocks;
  return (
    <section className={styles.addBlock} aria-labelledby={titleId}>
      <span className={styles.bigPlus} aria-hidden="true">
        <LineIcon name="plus" size={26} />
      </span>
      <h4 id={titleId} className={styles.addTitle}>
        {pl.book.today.addBlock}
      </h4>
      <p className={styles.addHint}>{pl.book.today.addBlockHint}</p>
      <div className={styles.addChips}>
        <button
          type="button"
          className={styles.addChip}
          onClick={() => go('tasks', { kind: 'add' })}
        >
          <LineIcon name="check" size={15} />
          {blocks.task}
        </button>
        <button
          type="button"
          className={styles.addChip}
          onClick={() => go('dates', { kind: 'add' })}
        >
          <LineIcon name="calendar" size={15} />
          {blocks.date}
        </button>
        <button
          type="button"
          className={styles.addChip}
          onClick={() => go('notes', { kind: 'add' })}
        >
          <LineIcon name="pencil" size={15} />
          {blocks.note}
        </button>
        <button
          type="button"
          className={styles.addChip}
          onClick={() => go('flashcards', { kind: 'add', card: true })}
        >
          <LineIcon name="cards" size={15} />
          {blocks.card}
        </button>
        <button
          type="button"
          className={styles.addChip}
          onClick={() => go('progress', { kind: 'add' })}
        >
          <LineIcon name="progress" size={15} />
          {blocks.project}
        </button>
      </div>
    </section>
  );
}
