import {
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react';
import crystalPinUrl from '../../assets/book/pin-crystal.webp';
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
import { projectProgress, type Project } from '../../domain/projects';
import { formatCalendarDate, formatTimeRange } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { BookButton, Card, Empty, PageHeading, PaintedIcon, ProgressBar } from './BookParts';
import { BookIcon } from './BookIcon';
import { PRIORITY_INK } from './bookColors';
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

/** The picture before a note: the design's painted bulb for a yellow one, else its emoji. */
function NoteMark({ color }: { readonly color: NoteColor }) {
  return color === 'yellow' ? (
    <PaintedIcon name="bulb" size={20} className={styles.bulb} />
  ) : (
    <span aria-hidden="true">{NOTE_EMOJI[color]}</span>
  );
}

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
            <LearningProgress />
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
      frame="sealed"
      tag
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
    <Card icon="calendar" decor="hourglass" title={pl.book.today.dates}>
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

/**
 * The pinned notes as a pile of old, burnt-edged sheets under a crystal pin, the one pinned last
 * on top (after the player's example and third design of the book). A click on the pile flips the top sheet up over the pin to the bottom of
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
      <img
        src={crystalPinUrl}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={styles.pushpin}
      />
      <p className="sr-only" aria-live="polite">
        {announced}
      </p>
    </section>
  );
}

function PileHeading({ children }: { readonly children?: ReactNode }) {
  return (
    <h4 className={styles.sheetTitle}>
      <PaintedIcon name="pin" size={24} />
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
        <NoteMark color={note.color} /> {note.text}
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
    <Card
      frame="double"
      icon="cards"
      decor="chest"
      title={pl.book.today.decks}
      className={styles.deckCard}
    >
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

/**
 * Five runes over the bar of learning progress, each lit once the bar has filled up to the arrow
 * under it (as on the player's picture: the first five of the old runic alphabet).
 */
const RUNES: readonly { readonly at: number; readonly path: string }[] = [
  { at: 0.2, path: 'M9.5 5v14M9.5 9.6 15.2 5.4M9.5 14.2l5.7-4.2' },
  { at: 0.4, path: 'M8.5 19V5l7 4.6V19' },
  { at: 0.6, path: 'M9 5v14M9 8.4l6 3.6-6 3.6' },
  { at: 0.8, path: 'M9.5 5v14M9.5 5.2l6 4M9.5 10.2l6 4' },
  { at: 1, path: 'M9 19V5l6 3.4-6 3.4 6 7.2' },
];

/** Where faint marks are engraved: halfway from each rune to the next. */
const ENGRAVINGS = RUNES.slice(1).map((rune, index) => (rune.at + (RUNES[index]?.at ?? 0)) / 2);

/**
 * How far the learning has come, on a panel of dark wood after the player's picture: the first
 * project's bar with its runes, the next ones in short bars under it. A click on a bar opens the
 * project in the chapter of progress.
 */
function LearningProgress() {
  const { go } = useBook();
  const projects = useGameState((state) => state.book.projects);
  const titleId = useId();
  const [first, ...more] = projects.slice(0, SHOWN_PROJECTS);
  return (
    <section className={styles.runePanel} aria-labelledby={titleId}>
      <div className={styles.runeHead}>
        <PaintedIcon name="progress" size={26} />
        <h4 id={titleId} className={styles.runeTitle}>
          {pl.book.today.projects}
        </h4>
      </div>
      <svg className={styles.runeSeal} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M20 3 35 11.5v17L20 37 5 28.5v-17z" />
        <path d="M20 10 29 15v10l-9 5-9-5V15z" />
        <path d="M17 16.5h6l-3 7z" />
      </svg>
      {first ? (
        <>
          <ProjectBar
            project={first}
            onOpen={() => go('progress', { kind: 'open', id: first.id })}
          />
          {more.length > 0 && (
            <ul className={styles.moreProjects}>
              {more.map((project) => (
                <li key={project.id}>
                  <ProjectBar
                    project={project}
                    small
                    onOpen={() => go('progress', { kind: 'open', id: project.id })}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <div className={styles.runeEmpty}>
          <p className={styles.runeHint}>{pl.book.today.noProjects}</p>
          <BookButton small icon="plus" onClick={() => go('progress', { kind: 'add' })}>
            {pl.book.today.newProject}
          </BookButton>
        </div>
      )}
    </section>
  );
}

/** A project's name, its glowing bar (with the runes over the first one's) and how much is done. */
function ProjectBar({
  project,
  small = false,
  onOpen,
}: {
  readonly project: Project;
  readonly small?: boolean;
  readonly onOpen: () => void;
}) {
  const progress = projectProgress(project);
  const percent = pl.book.progress.percent(progress.done, progress.total);
  const lit = RUNES.filter((rune) => progress.ratio >= rune.at - 1e-9).length;
  return (
    <button
      type="button"
      className={cx(styles.runeRow, small && styles.runeRowSmall)}
      aria-label={`${pl.book.progress.openProject(project.name)}, ${percent}`}
      onClick={onOpen}
    >
      <span className={styles.runeName}>{project.name}</span>
      <span
        className={styles.runeMeter}
        style={{ '--fill': progress.ratio, '--lit': lit } as CSSProperties}
      >
        <span className={styles.runeGroove}>
          <span className={styles.runeInner}>
            <span className={styles.runeFill} />
          </span>
        </span>
        {!small && (
          <span className={styles.runes} aria-hidden="true">
            <span className={styles.runeLine} />
            {ENGRAVINGS.map((at) => (
              <svg
                key={at}
                className={styles.engraving}
                style={{ '--at': at } as CSSProperties}
                viewBox="0 0 16 28"
              >
                <path d="M8 2.5v8M8 6.5 4.5 2.5M8 6.5l3.5-4M8 17.5v8M8 21.5l-3.5 4M8 21.5l3.5 4" />
              </svg>
            ))}
            {RUNES.map((rune, index) => (
              <span
                key={rune.at}
                className={cx(styles.rune, index < lit && styles.runeLit)}
                style={{ '--at': rune.at } as CSSProperties}
              >
                <svg viewBox="0 0 24 24">
                  <path d={rune.path} />
                </svg>
              </span>
            ))}
          </span>
        )}
      </span>
      <span className={styles.runePercent}>{percent}</span>
    </button>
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
      decor="notebook"
      title={pl.book.today.notebook}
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
              <NoteMark color={note.color} />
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

/**
 * "Add a new block": the design's panel of night sky with a compass; the four kinds of block on
 * its four painted buttons.
 */
function AddBlock() {
  const { go } = useBook();
  const titleId = useId();
  const blocks = pl.book.today.blocks;
  return (
    <section className={styles.addBlock} aria-labelledby={titleId}>
      <h4 id={titleId} className={styles.addTitle}>
        {pl.book.today.addBlock}
      </h4>
      <p className={styles.addHint}>{pl.book.today.addBlockHint}</p>
      <span className={styles.compassGlow} aria-hidden="true" />
      <button
        type="button"
        className={cx(styles.addChip, styles.chipCard)}
        onClick={() => go('flashcards', { kind: 'add', card: true })}
      >
        <BookIcon name="cards" size={17} />
        {blocks.card}
      </button>
      <button
        type="button"
        className={cx(styles.addChip, styles.chipTask)}
        onClick={() => go('tasks', { kind: 'add' })}
      >
        <LineIcon name="check" size={15} />
        {blocks.task}
      </button>
      <button
        type="button"
        className={cx(styles.addChip, styles.chipMeeting)}
        onClick={() => go('dates', { kind: 'add', dateKind: 'meeting' })}
      >
        <BookIcon name="calendar" size={17} />
        {blocks.meeting}
      </button>
      <button
        type="button"
        className={cx(styles.addChip, styles.chipNote)}
        onClick={() => go('notes', { kind: 'add' })}
      >
        <BookIcon name="pencil" size={17} />
        {blocks.note}
      </button>
    </section>
  );
}
