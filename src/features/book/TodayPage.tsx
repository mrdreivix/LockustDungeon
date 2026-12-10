import { useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { deckSummaries } from '../../domain/flashcards';
import { pinnedNotes, sortedNotes, type Note, type NoteColor } from '../../domain/notes';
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
import { BookButton, Card, Empty, PageHeading, ProgressBar } from './BookParts';
import { BookIcon } from './BookIcon';
import { PRIORITY_INK, PROJECT_FILL } from './bookColors';
import { useBook, type ChapterProps } from './bookContext';
import { Spread } from './BookSpread';
import { Countdown, DateLeaf } from './PlanBits';
import lists from './BookLists.module.css';
import styles from './TodayPage.module.css';

const SHOWN_DECKS = 4;
const SHOWN_NOTES = 4;
const SHOWN_PROJECTS = 3;
const SHOWN_DATES = 3;
/** The notebook on the first page always shows this many ruled lines, written on or not. */
const NOTEBOOK_LINES = 4;

/** A little picture before a note, by the colour of its paper (as on the player's design). */
const NOTE_EMOJI: Readonly<Record<NoteColor, string>> = {
  yellow: '💡',
  green: '🌿',
  pink: '🌸',
  blue: '💧',
};

/**
 * The first page of the book, after the player's design: today's plan on the left (tasks,
 * meetings, the pinned notes, the next dates); learning on the right (flashcards, notes,
 * "add a new block", projects).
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
              <QuickNotes />
            </div>
            <Upcoming />
          </div>
        </>
      }
      right={
        <>
          <PageHeading title={pl.book.today.knowledgeHeading} />
          <div className={styles.stack}>
            <Decks />
            <div className={styles.pair}>
              <Notebook />
              <AddBlock />
            </div>
            <Projects />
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
          <BookButton icon="plus" onClick={() => setAdding(true)}>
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
    <ul className={styles.checklist}>
      {tasks.map((task) => (
        <li key={task.id}>
          <label className={cx(lists.row, lists.label, lists.plain, task.done && lists.done)}>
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
                className={styles.moment}
                onClick={() => go('dates', { kind: 'show', id: item.id })}
              >
                <BookIcon name="clock" size={20} className={styles.clock} />
                <span className={styles.momentText}>
                  <span className={styles.time}>
                    {item.time ? formatTimeRange(item.time, item.endTime) : pl.book.wholeDay}
                  </span>
                  <span className={styles.momentTitle}>{item.title}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.buttons}>
        <BookButton icon="plus" onClick={() => go('dates', { kind: 'add', dateKind: 'meeting' })}>
          {pl.book.today.newMeeting}
        </BookButton>
      </div>
    </Card>
  );
}

/** A brass drawing pin, holding the quick note to the page. */
function BrassPin({ className }: { readonly className?: string }) {
  const id = useId();
  return (
    <svg className={className} viewBox="0 0 48 56" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-head`} cx="38%" cy="32%" r="70%">
          <stop offset="0" stopColor="#fff1c2" />
          <stop offset="0.35" stopColor="#e9b65a" />
          <stop offset="0.8" stopColor="#b47a2a" />
          <stop offset="1" stopColor="#8a5a1d" />
        </radialGradient>
        <linearGradient id={`${id}-body`} x1="0" x2="1">
          <stop offset="0" stopColor="#a86f24" />
          <stop offset="0.45" stopColor="#f0c873" />
          <stop offset="1" stopColor="#9c6620" />
        </linearGradient>
      </defs>
      <path d="M22 34 15 52" stroke="#8d8f96" strokeWidth="3" strokeLinecap="round" />
      <path d="M22.5 34.5 16.5 50" stroke="#e6e8ec" strokeWidth="1" strokeLinecap="round" />
      <path
        d="M18 22h14l-2 12q-5 3.2-10 0z"
        fill={`url(#${id}-body)`}
        stroke="#6e4512"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <ellipse cx="25" cy="34" rx="8.4" ry="3" fill="#c48a36" stroke="#6e4512" strokeWidth="1.3" />
      <circle
        cx="25"
        cy="15"
        r="11.5"
        fill={`url(#${id}-head)`}
        stroke="#6e4512"
        strokeWidth="1.5"
      />
      <ellipse cx="21" cy="10.5" rx="4" ry="2.6" fill="#fff6d8" opacity="0.75" />
    </svg>
  );
}

/**
 * The pinned notes as a pile of sheets under a brass pin, the one pinned last on top (after the
 * player's example). A click on the pile flips the top sheet up over the pin to the bottom of
 * the pile and shows the next one; with a single pinned note the click opens it among the notes.
 * The pile is as tall as its tallest sheet, so it does not jump while the player clicks through.
 */
function QuickNotes() {
  const { go } = useBook();
  const notes = useGameState((state) => state.book.notes);
  const pile = useMemo(() => pinnedNotes(notes), [notes]);
  const [topId, setTopId] = useState<string | null>(null);
  // the sheet on its way to the bottom of the pile: a copy of it, flipping over the new top one
  const [leaving, setLeaving] = useState<{
    readonly note: Note;
    readonly position: number;
    readonly turn: number;
  } | null>(null);
  const [announced, setAnnounced] = useState('');
  const index = Math.max(
    0,
    pile.findIndex((note) => note.id === topId),
  );
  const top = pile[index];
  const several = pile.length > 1;
  const open = (note: Note) => go('notes', { kind: 'show', id: note.id });

  const next = () => {
    if (!top) return;
    const nextIndex = (index + 1) % pile.length;
    const following = pile[nextIndex] ?? top;
    setLeaving({ note: top, position: index + 1, turn: (leaving?.turn ?? 0) + 1 });
    setTopId(following.id);
    setAnnounced(pl.book.today.pinnedShown(nextIndex + 1, pile.length, following.text));
  };

  return (
    <section className={styles.pile} aria-label={pl.book.today.quickNote}>
      {top && (
        <button
          type="button"
          className={styles.pileButton}
          aria-label={
            several
              ? pl.book.today.nextPinned(index + 1, pile.length)
              : pl.book.today.openNote(top.text)
          }
          onClick={several ? next : () => open(top)}
        />
      )}
      <div className={styles.sheets}>
        {top ? (
          pile.map((note, position) => (
            <PileSheet
              key={note.id}
              note={note}
              position={position + 1}
              count={pile.length}
              hidden={note !== top}
              openable={several}
              onOpen={() => open(note)}
            />
          ))
        ) : (
          <div className={styles.sheet}>
            <PileHeading />
            <p className={styles.sheetHint}>{pl.book.today.noQuickNote}</p>
            <div className={styles.sheetActions}>
              <BookButton
                small
                icon="pin"
                onClick={() => go('notes', { kind: 'add', pinned: true })}
              >
                {pl.book.today.pinNote}
              </BookButton>
            </div>
          </div>
        )}
      </div>
      {leaving && several && (
        <div
          key={leaving.turn}
          className={styles.leaving}
          aria-hidden="true"
          onAnimationEnd={() => setLeaving(null)}
        >
          <PileSheet note={leaving.note} position={leaving.position} count={pile.length} openable />
        </div>
      )}
      <BrassPin className={styles.pushpin} />
      <p className="sr-only" aria-live="polite">
        {announced}
      </p>
    </section>
  );
}

function PileHeading({ children }: { readonly children?: ReactNode }) {
  return (
    <h4 className={styles.sheetTitle}>
      <BookIcon name="pin" size={22} />
      <span className={styles.sheetTitleText}>{pl.book.today.quickNote}</span>
      {children}
    </h4>
  );
}

/**
 * One sheet of the pile: the heading, the note and which sheet of how many it is. An openable
 * sheet has a pencil that opens the note among the notes (a still picture of it on the copy that
 * goes to the bottom of the pile).
 */
function PileSheet({
  note,
  position,
  count,
  hidden = false,
  openable = false,
  onOpen,
}: {
  readonly note: Note;
  readonly position: number;
  readonly count: number;
  readonly hidden?: boolean;
  readonly openable?: boolean;
  readonly onOpen?: () => void;
}) {
  return (
    <div
      className={cx(styles.sheet, hidden && styles.sheetUnder)}
      aria-hidden={hidden || undefined}
    >
      <PileHeading>
        {openable && onOpen && (
          <button
            type="button"
            className={styles.sheetOpen}
            aria-label={pl.book.today.openNote(note.text)}
            onClick={onOpen}
          >
            <BookIcon name="pencil" size={18} />
          </button>
        )}
        {openable && !onOpen && (
          <span className={styles.sheetOpen}>
            <BookIcon name="pencil" size={18} />
          </span>
        )}
      </PileHeading>
      <p className={styles.sheetText}>
        <span aria-hidden="true">{NOTE_EMOJI[note.color]} </span>
        {note.text}
      </p>
      {count > 1 && (
        <span className={styles.sheetCount} aria-hidden="true">
          {pl.book.today.pileCount(position, count)}
        </span>
      )}
    </div>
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
      <Card icon="cards" title={pl.book.today.decks} className={styles.deckCard}>
        {decks.length === 0 ? (
          <Empty>{pl.book.today.noDecks}</Empty>
        ) : (
          <>
            <p className={styles.due}>
              <span aria-hidden="true">📚</span>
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
            <BookButton icon="plus" onClick={() => go('progress', { kind: 'add' })}>
              {pl.book.today.newProject}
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
  const blank = Math.max(0, NOTEBOOK_LINES - shown.length);
  return (
    <Card
      icon="notebook"
      title={pl.book.today.notebook}
      meta={<BookIcon name="quill" size={30} className={styles.quill} />}
      className={styles.notebook}
    >
      <ul className={styles.lined}>
        {shown.map((note) => (
          <li key={note.id}>
            <button
              type="button"
              className={styles.noteLine}
              onClick={() => go('notes', { kind: 'show', id: note.id })}
            >
              <span aria-hidden="true">{NOTE_EMOJI[note.color]}</span>
              <span className={styles.noteText}>{note.text.split('\n')[0]}</span>
            </button>
          </li>
        ))}
        {Array.from({ length: blank }, (_, index) => (
          <li key={`blank-${index}`} className={styles.blankLine} aria-hidden="true">
            {index === 0 && shown.length === 0 ? pl.book.today.noNotes : ''}
          </li>
        ))}
      </ul>
      <div className={styles.buttons}>
        <BookButton icon="plus" onClick={() => go('notes', { kind: 'add' })}>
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
      <span className={styles.coin} aria-hidden="true">
        <LineIcon name="plus" size={30} />
      </span>
      <h4 id={titleId} className={styles.addTitle}>
        {pl.book.today.addBlock}
      </h4>
      <p className={styles.addHint}>{pl.book.today.addBlockHint}</p>
      <div className={styles.addChips}>
        <button
          type="button"
          className={styles.addChip}
          onClick={() => go('flashcards', { kind: 'add', card: true })}
        >
          <BookIcon name="cards" size={18} />
          {blocks.card}
        </button>
        <button
          type="button"
          className={styles.addChip}
          onClick={() => go('tasks', { kind: 'add' })}
        >
          <LineIcon name="check" size={16} />
          {blocks.task}
        </button>
        <button
          type="button"
          className={styles.addChip}
          onClick={() => go('dates', { kind: 'add', dateKind: 'meeting' })}
        >
          <BookIcon name="calendar" size={18} />
          {blocks.meeting}
        </button>
        <button
          type="button"
          className={styles.addChip}
          onClick={() => go('notes', { kind: 'add' })}
        >
          <BookIcon name="pencil" size={18} />
          {blocks.note}
        </button>
      </div>
    </section>
  );
}
