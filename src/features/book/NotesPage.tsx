import { useMemo, useRef, useState, type FormEvent, type RefObject } from 'react';
import {
  NOTE_COLORS,
  NOTE_TEXT_MAX_LENGTH,
  sortedNotes,
  type Note,
  type NoteColor,
} from '../../domain/notes';
import { dayKeyOf } from '../../domain/time';
import { formatCalendarDate } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { Spread } from './BookSpread';
import {
  ChoiceGroup,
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
import { NOTE_PAPER } from './bookColors';
import { useBook, type ChapterProps } from './bookContext';
import chapter from './ChapterPages.module.css';
import styles from './NotesPage.module.css';

/** Short notes on sticky notes: pinned ones first (they lie in a pile on the book's first page). */
export function NotesPage({ request, pageNumber }: ChapterProps) {
  const notes = useGameState((state) => state.book.notes);
  const sorted = useMemo(() => sortedNotes(notes), [notes]);
  const pinned = sorted.filter((note) => note.pinnedAt !== null);
  const others = sorted.filter((note) => note.pinnedAt === null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  useReveal(request?.kind === 'show' ? request.id : null, request?.nonce ?? 0);
  useFocusOnAdd(request, textRef);
  const startPinned = request?.kind === 'add' && request.pinned === true;
  const [formOpen, setFormOpen] = useState(request?.kind === 'add' || notes.length === 0);
  const [typeNow, setTypeNow] = useState(false);

  return (
    <Spread
      pageNumber={pageNumber}
      left={
        <>
          <PageHeading title={pl.book.notes.heading} sub={pl.book.notes.subheading} />
          <FoldingForm
            open={formOpen}
            onOpen={() => {
              setFormOpen(true);
              setTypeNow(true);
            }}
            onClose={() => setFormOpen(false)}
            button={pl.book.notes.add}
            title={pl.book.notes.form.heading}
          >
            <NoteForm textRef={textRef} startPinned={startPinned} autoFocus={typeNow} />
          </FoldingForm>
          {pinned.length > 0 && (
            <section className={chapter.section}>
              <SectionTitle count={pinned.length}>{pl.book.notes.pinned}</SectionTitle>
              <NoteBoard notes={pinned} />
            </section>
          )}
        </>
      }
      right={
        <section className={chapter.section}>
          <SectionTitle count={others.length}>{pl.book.notes.others}</SectionTitle>
          {notes.length === 0 ? (
            <Empty>{pl.book.notes.empty}</Empty>
          ) : others.length === 0 ? (
            <Empty>—</Empty>
          ) : (
            <NoteBoard notes={others} />
          )}
        </section>
      }
    />
  );
}

function NoteBoard({ notes }: { readonly notes: readonly Note[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <ul className={styles.board}>
      {notes.map((note, index) => (
        <li
          key={note.id}
          data-book-item={note.id}
          tabIndex={-1}
          className={cx(styles.note, note.id === editing && styles.noteEditing)}
          style={{
            background: NOTE_PAPER[note.color],
            rotate: note.id === editing ? '0deg' : `${index % 2 === 0 ? -1.1 : 0.9}deg`,
          }}
        >
          {note.id === editing ? (
            <NoteForm
              initial={note}
              startPinned={note.pinnedAt !== null}
              onDone={() => {
                setEditing(null);
                focusItem(note.id);
              }}
            />
          ) : (
            <StickyNote note={note} onEdit={() => setEditing(note.id)} />
          )}
        </li>
      ))}
    </ul>
  );
}

function StickyNote({ note, onEdit }: { readonly note: Note; readonly onEdit: () => void }) {
  const { today, offerUndo } = useBook();
  const actions = useGameActions();
  const pinned = note.pinnedAt !== null;
  const firstLine = note.text.split('\n')[0] ?? '';
  return (
    <>
      {pinned && (
        <svg className={styles.pushpin} viewBox="0 0 24 28" aria-hidden="true">
          <path d="M12 16v10" stroke="#6b4a2b" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="12" cy="9" r="7" fill="#d9583f" stroke="#7a2a1a" strokeWidth="1.4" />
          <circle cx="9.6" cy="6.8" r="2" fill="#f7a08c" />
        </svg>
      )}
      <p className={styles.text}>{note.text}</p>
      <div className={styles.foot}>
        <span className={styles.date}>{formatCalendarDate(dayKeyOf(note.updatedAt), today)}</span>
        <IconButton
          icon="pin"
          label={pl.book.notes.pinLabel(pinned, firstLine)}
          pressed={pinned}
          onClick={() => actions.book.toggleNotePin(note.id)}
        />
        <IconButton icon="pencil" label={pl.book.edit(firstLine)} onClick={onEdit} />
        <IconButton
          icon="trash"
          danger
          label={pl.book.remove(firstLine)}
          onClick={(fromKeyboard) => {
            const removed = actions.book.removeNote(note.id);
            if (removed) {
              offerUndo(
                pl.book.removed(firstLine),
                () => actions.book.restoreNote(removed),
                fromKeyboard,
              );
            }
          }}
        />
      </div>
    </>
  );
}

function NoteForm({
  initial,
  startPinned,
  onDone,
  textRef,
  autoFocus = false,
}: {
  readonly initial?: Note;
  readonly startPinned: boolean;
  readonly onDone?: () => void;
  readonly textRef?: RefObject<HTMLTextAreaElement | null>;
  readonly autoFocus?: boolean;
}) {
  const actions = useGameActions();
  const [text, setText] = useState(initial?.text ?? '');
  const [color, setColor] = useState<NoteColor>(initial?.color ?? 'yellow');
  const [pinned, setPinned] = useState(startPinned);
  const [full, setFull] = useState(false);
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = textRef ?? ownRef;
  const copy = pl.book.notes.form;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() === '') return;
    const draft = { text, color, pinned };
    if (initial) {
      if (actions.book.editNote(initial.id, draft)) onDone?.();
      return;
    }
    const added = actions.book.addNote(draft);
    setFull(added === null);
    if (!added) return;
    setText('');
    setPinned(false);
    inputRef.current?.focus();
  };

  return (
    <form
      className={chapter.form}
      onSubmit={submit}
      onKeyDown={(event) => {
        if (initial && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onDone?.();
        }
      }}
    >
      <Field label={copy.text}>
        {(id) => (
          <textarea
            ref={inputRef}
            id={id}
            className={cx(partStyles.input, styles.textarea)}
            style={initial ? { background: 'rgba(255, 255, 255, 0.55)' } : undefined}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={copy.placeholder}
            maxLength={NOTE_TEXT_MAX_LENGTH}
            rows={3}
            autoFocus={autoFocus || initial !== undefined}
          />
        )}
      </Field>
      <ChoiceGroup
        label={copy.color}
        value={color}
        onChange={setColor}
        swatches
        choices={NOTE_COLORS.map((option) => ({
          value: option,
          label: pl.book.notes.colors[option],
          icon: <span className={styles.swatch} style={{ background: NOTE_PAPER[option] }} />,
        }))}
      />
      <label className={styles.pinOption}>
        <input
          type="checkbox"
          className={styles.pinBox}
          checked={pinned}
          onChange={(event) => setPinned(event.target.checked)}
        />
        {copy.pinned}
      </label>
      <FormButtons
        submit={initial ? pl.book.save : copy.add}
        disabled={text.trim() === ''}
        onCancel={initial ? onDone : undefined}
      />
      <FullNote show={full} />
    </form>
  );
}
