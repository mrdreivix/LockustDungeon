import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import stampUrl from '../../assets/book/stamp-pufek.webp';
import { dayKeyOf } from '../../domain/time';
import { formatCalendarHeading } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { useClock } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { useSounds } from '../sound/soundContext';
import { useStreak } from '../streak/useStreak';
import {
  BOOK_TABS,
  BookContext,
  type BookNavigation,
  type BookRequest,
  type BookTab,
  type PageRequest,
} from './bookContext';
import { BookCorners } from './BookCorners';
import { BookLight, DeskGlow } from './BookLight';
import { DatesPage } from './DatesPage';
import { FlashcardsPage } from './FlashcardsPage';
import { NotesPage } from './NotesPage';
import { ProgressPage } from './ProgressPage';
import { SearchResults } from './SearchResults';
import { TasksPage } from './TasksPage';
import { TodayPage } from './TodayPage';
import styles from './BookDialog.module.css';

interface BookDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/**
 * The alchemist's book from the salon shelf, opened over the room: a leather-bound book with
 * a bookmark for each chapter — today at a glance, flashcards, tasks, notes, dates to remember
 * and progress. On the native `<dialog>`, like the sheets: focus stays inside, Esc closes it.
 */
export function BookDialog({ open, onClose }: BookDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose(); // a click on the backdrop
      }}
    >
      {open && <OpenBook titleId={titleId} onClose={onClose} />}
    </dialog>
  );
}

interface Undo {
  readonly id: number;
  readonly message: string;
  readonly restore: () => void;
  readonly focus: boolean;
}

const UNDO_MS = 7000;

function OpenBook({
  titleId,
  onClose,
}: {
  readonly titleId: string;
  readonly onClose: () => void;
}) {
  const clock = useClock();
  const today = dayKeyOf(clock.now());
  const { salon: sounds } = useSounds();
  const [tab, setTab] = useState<BookTab>('today');
  const [request, setRequest] = useState<BookRequest | null>(null);
  const [query, setQuery] = useState('');
  const [undo, setUndo] = useState<Undo | null>(null);
  const nonce = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const undoButtonRef = useRef<HTMLButtonElement>(null);
  const tabIds = useId();
  const panelId = useId();

  const tabRef = useRef<BookTab>('today');
  const turnTo = useCallback(
    (next: BookTab, ask?: PageRequest) => {
      setQuery('');
      setRequest(ask ? { ...ask, nonce: ++nonce.current } : null);
      const current = tabRef.current;
      if (current === next) return;
      tabRef.current = next;
      setTab(next);
      const forwards = BOOK_TABS.indexOf(next) > BOOK_TABS.indexOf(current);
      sounds?.play(forwards ? 'pageTurn1' : 'pageTurn2', { volume: 0.45 });
    },
    [sounds],
  );

  const navigation = useMemo<BookNavigation>(
    () => ({
      today,
      go: turnTo,
      offerUndo(message, restore, fromKeyboard) {
        setUndo({ id: ++nonce.current, message, restore, focus: fromKeyboard });
      },
    }),
    [today, turnTo],
  );

  // the offer to undo fades after a while; a keyboard user is taken to its button
  useEffect(() => {
    if (!undo) return;
    if (undo.focus) undoButtonRef.current?.focus();
    const timer = window.setTimeout(() => {
      if (document.activeElement === undoButtonRef.current) panelRef.current?.focus();
      setUndo(null);
    }, UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [undo]);

  const tabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = BOOK_TABS.indexOf(tab);
    const next =
      event.key === 'ArrowDown' || event.key === 'ArrowRight'
        ? BOOK_TABS[(index + 1) % BOOK_TABS.length]
        : event.key === 'ArrowUp' || event.key === 'ArrowLeft'
          ? BOOK_TABS[(index - 1 + BOOK_TABS.length) % BOOK_TABS.length]
          : event.key === 'Home'
            ? BOOK_TABS[0]
            : event.key === 'End'
              ? BOOK_TABS.at(-1)
              : undefined;
    if (!next) return;
    event.preventDefault();
    turnTo(next);
    document.getElementById(`${tabIds}-${next}`)?.focus();
  };

  const searching = query.trim() !== '';
  const pageIndex = BOOK_TABS.indexOf(tab);

  return (
    <BookContext.Provider value={navigation}>
      <div className={styles.frame}>
        <header className={styles.top}>
          <div className={styles.stamp} aria-hidden="true">
            <img src={stampUrl} alt="" width={44} height={44} />
          </div>
          <div className={styles.heading}>
            <h2 id={titleId} className={styles.title}>
              {pl.book.title}
            </h2>
            <p className={styles.date}>{formatCalendarHeading(today, today)}</p>
          </div>
          <SearchField value={query} onChange={setQuery} />
          <StreakChip />
          <button
            type="button"
            className={styles.close}
            aria-label={pl.book.close}
            title={pl.book.close}
            onClick={onClose}
          >
            <LineIcon name="close" size={20} />
          </button>
        </header>

        <div className={styles.bookArea}>
          <DeskGlow />
          <div className={styles.book}>
            <div className={styles.art} aria-hidden="true" />
            <div
              ref={panelRef}
              id={panelId}
              className={styles.pages}
              role="tabpanel"
              aria-labelledby={searching ? undefined : `${tabIds}-${tab}`}
              aria-label={searching ? pl.book.search.heading : undefined}
              tabIndex={-1}
            >
              {searching ? (
                <SearchResults query={query} pageNumber={pageIndex} />
              ) : (
                <Chapter key={tab} tab={tab} request={request} pageNumber={pageIndex} />
              )}
            </div>

            <BookCorners />

            <div
              className={styles.tabs}
              role="tablist"
              aria-label={pl.book.chapters}
              aria-orientation="vertical"
            >
              {BOOK_TABS.map((option) => {
                const selected = option === tab && !searching;
                return (
                  <button
                    key={option}
                    id={`${tabIds}-${option}`}
                    type="button"
                    role="tab"
                    className={cx(styles.tab, styles[option], selected && styles.tabOn)}
                    aria-selected={selected}
                    aria-controls={panelId}
                    tabIndex={option === tab ? 0 : -1}
                    data-autofocus={option === 'today' ? true : undefined}
                    onClick={() => turnTo(option)}
                    onKeyDown={tabKey}
                  >
                    <span className={styles.tabText}>{pl.book.tabs[option]}</span>
                  </button>
                );
              })}
            </div>

            <BookLight />

            <div className={styles.toastArea} role="status">
              {undo && (
                <div key={undo.id} className={styles.toast}>
                  <span>{undo.message}</span>
                  <button
                    ref={undoButtonRef}
                    type="button"
                    className={styles.toastUndo}
                    onClick={() => {
                      undo.restore();
                      setUndo(null);
                      panelRef.current?.focus();
                    }}
                  >
                    {pl.book.undo}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </BookContext.Provider>
  );
}

function Chapter({
  tab,
  request,
  pageNumber,
}: {
  readonly tab: BookTab;
  readonly request: BookRequest | null;
  readonly pageNumber: number;
}) {
  const props = { request, pageNumber };
  switch (tab) {
    case 'today':
      return <TodayPage {...props} />;
    case 'flashcards':
      return <FlashcardsPage {...props} />;
    case 'tasks':
      return <TasksPage {...props} />;
    case 'notes':
      return <NotesPage {...props} />;
    case 'dates':
      return <DatesPage {...props} />;
    case 'progress':
      return <ProgressPage {...props} />;
  }
}

function SearchField({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className={styles.search} role="search">
      <LineIcon name="search" size={18} className={styles.searchIcon} />
      <input
        ref={inputRef}
        type="search"
        className={styles.searchInput}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          // Esc empties the search first; only an empty one lets Esc close the book
          if (event.key === 'Escape' && value !== '') {
            event.preventDefault();
            event.stopPropagation();
            onChange('');
          }
        }}
        placeholder={pl.book.searchPlaceholder}
        aria-label={pl.book.searchLabel}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
      />
      {value !== '' && (
        <button
          type="button"
          className={styles.searchClear}
          aria-label={pl.book.clearSearch}
          title={pl.book.clearSearch}
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
        >
          <LineIcon name="close" size={16} />
        </button>
      )}
    </div>
  );
}

function StreakChip() {
  const { streak, studiedToday } = useStreak();
  return (
    <p className={styles.streak} title={pl.book.streakLabel(streak)}>
      <span className={cx(styles.fire, !studiedToday && styles.unlit)} aria-hidden="true">
        🔥
      </span>
      <span className="sr-only">{pl.book.streakLabel(streak)}</span>
      <span className={styles.streakLong} aria-hidden="true">
        {pl.book.streak(streak)}
      </span>
      <span className={styles.streakShort} aria-hidden="true">
        {streak}
      </span>
    </p>
  );
}
