import { useMemo, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import {
  CARD_SIDE_MAX_LENGTH,
  cardsIn,
  cardStage,
  DECK_NAME_MAX_LENGTH,
  deckSummaries,
  type Card,
  type DeckSummary,
} from '../../domain/flashcards';
import { pl } from '../../i18n/pl';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { Spread } from './BookSpread';
import {
  BookButton,
  Card as BookCard,
  Empty,
  Field,
  FormButtons,
  FullNote,
  IconButton,
  PageHeading,
  partStyles,
  ProgressBar,
  SectionTitle,
  useReveal,
  focusItem,
  useFocusOnAdd,
} from './BookParts';
import { useBook, useWideBook, type ChapterProps } from './bookContext';
import { ReviewSession } from './ReviewSession';
import lists from './BookLists.module.css';
import chapter from './ChapterPages.module.css';
import styles from './FlashcardsPage.module.css';

type View =
  | { readonly mode: 'list' }
  | { readonly mode: 'deck'; readonly deckId: string }
  | { readonly mode: 'review'; readonly deckId: string | null };

/**
 * Flashcards: the decks on the left page; on the right, the cards of the chosen deck or a
 * review. On a phone one of the two at a time.
 */
export function FlashcardsPage({ request, pageNumber }: ChapterProps) {
  const { today } = useBook();
  const wide = useWideBook();
  const flashcards = useGameState((state) => state.book.flashcards);
  const summaries = useMemo(() => deckSummaries(flashcards, today), [flashcards, today]);
  const [view, setView] = useState<View>(() => firstView(request, flashcards.decks));
  // a new card is written into the deck that opened for it (asked for, or just made)
  const [writeCard, setWriteCard] = useState(view.mode === 'deck' && request?.kind === 'add');
  const deckNameRef = useRef<HTMLInputElement>(null);
  const due = summaries.reduce((sum, deck) => sum + deck.due, 0);
  useFocusOnAdd(request?.kind === 'add' && !writeCard ? request : null, deckNameRef);
  useReveal(request?.kind === 'open' ? (request.show ?? null) : null, request?.nonce ?? 0);

  // with two pages open, the second one never stays blank: it shows a deck to learn first
  const firstDeck = summaries.find((summary) => summary.due > 0) ?? summaries[0];
  const chosen =
    view.mode === 'deck' ? summaries.find((summary) => summary.deck.id === view.deckId) : undefined;
  // a deck removed (or never there) leaves the list
  const current = view.mode === 'review' ? undefined : (chosen ?? (wide ? firstDeck : undefined));
  const shown: View =
    view.mode === 'review'
      ? view
      : current
        ? { mode: 'deck', deckId: current.deck.id }
        : { mode: 'list' };

  const list = (
    <>
      <PageHeading title={pl.book.flashcards.heading} sub={pl.book.flashcards.subheading} />
      {due > 0 && (
        <BookButton
          variant="gold"
          icon="play"
          wide
          className={styles.learnAll}
          onClick={() => setView({ mode: 'review', deckId: null })}
        >
          {pl.book.flashcards.learnAll(due)}
        </BookButton>
      )}
      <NewDeckForm
        inputRef={deckNameRef}
        onAdded={(deckId) => {
          setView({ mode: 'deck', deckId });
          setWriteCard(true);
        }}
      />
      <section className={chapter.section}>
        <SectionTitle count={summaries.length}>{pl.book.flashcards.decks}</SectionTitle>
        {summaries.length === 0 ? (
          <Empty>{pl.book.flashcards.noDecks}</Empty>
        ) : (
          <ul className={lists.list}>
            {summaries.map((summary) => (
              <li key={summary.deck.id}>
                <DeckLine
                  summary={summary}
                  selected={shown.mode !== 'list' && shown.deckId === summary.deck.id}
                  onOpen={() => {
                    setView({ mode: 'deck', deckId: summary.deck.id });
                    setWriteCard(false);
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );

  const back = () => setView({ mode: 'list' });
  let detail: ReactNode;
  if (shown.mode === 'review') {
    detail = (
      <ReviewSession
        deckId={shown.deckId}
        onEnd={() =>
          setView(shown.deckId ? { mode: 'deck', deckId: shown.deckId } : { mode: 'list' })
        }
      />
    );
  } else if (shown.mode === 'deck' && current) {
    detail = (
      <DeckDetail
        key={current.deck.id}
        summary={current}
        writeCard={writeCard}
        onBack={wide ? undefined : back}
        onLearn={() => setView({ mode: 'review', deckId: current.deck.id })}
      />
    );
  } else {
    detail = (
      <div className={chapter.pickHint}>
        <LineIcon name="cards" size={40} />
        {pl.book.flashcards.pickDeck}
      </div>
    );
  }

  return wide ? (
    <Spread pageNumber={pageNumber} left={list} right={detail} />
  ) : (
    <Spread pageNumber={pageNumber} left={shown.mode === 'list' ? list : detail} right={null} />
  );
}

function firstView(
  request: ChapterProps['request'],
  decks: readonly { readonly id: string }[],
): View {
  if (request?.kind === 'review') return { mode: 'review', deckId: request.deckId };
  if (request?.kind === 'open') return { mode: 'deck', deckId: request.id };
  const newest = decks.at(-1);
  if (request?.kind === 'add' && request.card && newest) return { mode: 'deck', deckId: newest.id };
  return { mode: 'list' };
}

function DeckLine({
  summary,
  selected,
  onOpen,
}: {
  readonly summary: DeckSummary;
  readonly selected: boolean;
  readonly onOpen: () => void;
}) {
  const { deck, total, due, known } = summary;
  return (
    <button
      type="button"
      data-book-item={deck.id}
      className={cx(lists.lineButton, selected && lists.lineOn)}
      aria-label={pl.book.flashcards.openDeck(deck.name)}
      aria-current={selected ? 'true' : undefined}
      onClick={onOpen}
    >
      <span className={styles.deckIcon} aria-hidden="true">
        <LineIcon name="cards" size={18} />
      </span>
      <span className={lists.text}>
        <span className={lists.title}>{deck.name}</span>
        <span className={lists.meta}>{pl.book.flashcards.deckMeta(total, due)}</span>
        {total > 0 && (
          <ProgressBar value={known / total} label={pl.book.flashcards.known(known, total)} />
        )}
      </span>
      {due > 0 && <span className={styles.dueBadge}>{due}</span>}
    </button>
  );
}

function NewDeckForm({
  inputRef,
  onAdded,
}: {
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly onAdded: (deckId: string) => void;
}) {
  const actions = useGameActions();
  const [name, setName] = useState('');
  const [full, setFull] = useState(false);
  const copy = pl.book.flashcards.deckForm;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() === '') return;
    const deck = actions.book.addDeck(name);
    setFull(deck === null);
    if (!deck) return;
    setName('');
    onAdded(deck.id);
  };
  return (
    <form className={cx(chapter.form, styles.newDeck)} onSubmit={submit}>
      <Field label={copy.name}>
        {(id) => (
          <div className={chapter.inlineForm}>
            <input
              ref={inputRef}
              id={id}
              className={partStyles.input}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={copy.placeholder}
              maxLength={DECK_NAME_MAX_LENGTH}
              autoComplete="off"
              enterKeyHint="done"
            />
            <BookButton type="submit" icon="plus" disabled={name.trim() === ''}>
              {copy.add}
            </BookButton>
          </div>
        )}
      </Field>
      <FullNote show={full} />
    </form>
  );
}

function DeckDetail({
  summary,
  writeCard,
  onBack,
  onLearn,
}: {
  readonly summary: DeckSummary;
  /** The cursor waits in the new card's question. */
  readonly writeCard: boolean;
  readonly onBack?: () => void;
  readonly onLearn: () => void;
}) {
  const { offerUndo } = useBook();
  const actions = useGameActions();
  const flashcards = useGameState((state) => state.book.flashcards);
  const cards = useMemo(() => cardsIn(flashcards, summary.deck.id), [flashcards, summary.deck.id]);
  const [renaming, setRenaming] = useState(false);
  const { deck, total, due, known } = summary;

  return (
    <>
      {onBack && (
        <BookButton variant="ghost" small className={chapter.back} onClick={onBack}>
          <LineIcon name="chevron" size={16} className={chapter.backIcon} />
          {pl.book.flashcards.allDecks}
        </BookButton>
      )}
      {renaming ? (
        <RenameDeck deckId={deck.id} name={deck.name} onDone={() => setRenaming(false)} />
      ) : (
        <div className={chapter.detailHead}>
          <h3 className={chapter.detailTitle}>{deck.name}</h3>
          <IconButton
            icon="pencil"
            label={pl.book.flashcards.deckForm.rename}
            onClick={() => setRenaming(true)}
          />
          <IconButton
            icon="trash"
            danger
            label={`${pl.book.flashcards.removeDeck}: ${deck.name}`}
            onClick={(fromKeyboard) => {
              const removed = actions.book.removeDeck(deck.id);
              if (removed) {
                offerUndo(
                  pl.book.removed(deck.name),
                  () => actions.book.restoreDeck(removed),
                  fromKeyboard,
                );
              }
            }}
          />
          <p className={chapter.detailMeta}>
            {pl.book.flashcards.deckMeta(total, due)}
            {total > 0 && ` · ${pl.book.flashcards.known(known, total)}`}
          </p>
        </div>
      )}
      <BookButton variant="gold" icon="play" wide disabled={due === 0} onClick={onLearn}>
        {pl.book.flashcards.learn(due)}
      </BookButton>
      <BookCard
        icon="pencil"
        title={pl.book.flashcards.cardForm.heading}
        className={styles.cardForm}
      >
        <CardForm deckId={deck.id} autoFocus={writeCard} />
      </BookCard>
      <section className={chapter.section}>
        <SectionTitle count={cards.length}>{pl.book.flashcards.cards(cards.length)}</SectionTitle>
        {cards.length === 0 ? (
          <Empty>{pl.book.flashcards.noCards}</Empty>
        ) : (
          <CardList cards={cards} />
        )}
      </section>
    </>
  );
}

function RenameDeck({
  deckId,
  name,
  onDone,
}: {
  readonly deckId: string;
  readonly name: string;
  readonly onDone: () => void;
}) {
  const actions = useGameActions();
  const [value, setValue] = useState(name);
  return (
    <form
      className={cx(chapter.inlineForm, styles.rename)}
      onSubmit={(event) => {
        event.preventDefault();
        if (actions.book.renameDeck(deckId, value)) onDone();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onDone();
        }
      }}
    >
      <input
        className={partStyles.input}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        aria-label={pl.book.flashcards.deckForm.rename}
        maxLength={DECK_NAME_MAX_LENGTH}
        autoComplete="off"
        autoFocus
      />
      <IconButton icon="close" label={pl.book.cancel} onClick={onDone} />
      <BookButton type="submit" variant="gold" icon="check" disabled={value.trim() === ''}>
        {pl.book.save}
      </BookButton>
    </form>
  );
}

function CardList({ cards }: { readonly cards: readonly Card[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <ul className={lists.list}>
      {cards.map((card) =>
        card.id === editing ? (
          <li key={card.id} className={chapter.editing}>
            <CardForm
              deckId={card.deckId}
              initial={card}
              onDone={() => {
                setEditing(null);
                focusItem(card.id);
              }}
            />
          </li>
        ) : (
          <CardRow key={card.id} card={card} onEdit={() => setEditing(card.id)} />
        ),
      )}
    </ul>
  );
}

function CardRow({ card, onEdit }: { readonly card: Card; readonly onEdit: () => void }) {
  const { today, offerUndo } = useBook();
  const actions = useGameActions();
  const stage = cardStage(card);
  return (
    <li data-book-item={card.id} tabIndex={-1} className={cx(lists.row, styles.cardRow)}>
      <span className={lists.text}>
        <span className={styles.front}>{card.front}</span>
        <span className={styles.back}>{card.back}</span>
        <span className={lists.meta}>
          <span className={cx(styles.stage, styles[stage])}>{pl.book.flashcards.stage[stage]}</span>
          {stage !== 'new' && ` ${pl.book.flashcards.next(pl.book.countdown(card.due, today))}`}
        </span>
      </span>
      <span className={lists.actions}>
        <IconButton icon="pencil" label={pl.book.edit(card.front)} onClick={onEdit} />
        <IconButton
          icon="trash"
          danger
          label={pl.book.remove(card.front)}
          onClick={(fromKeyboard) => {
            const removed = actions.book.removeCard(card.id);
            if (removed) {
              offerUndo(
                pl.book.removed(card.front),
                () => actions.book.restoreCard(removed),
                fromKeyboard,
              );
            }
          }}
        />
      </span>
    </li>
  );
}

function CardForm({
  deckId,
  initial,
  onDone,
  autoFocus = false,
}: {
  readonly deckId: string;
  readonly initial?: Card;
  readonly onDone?: () => void;
  readonly autoFocus?: boolean;
}) {
  const actions = useGameActions();
  const [front, setFront] = useState(initial?.front ?? '');
  const [back, setBack] = useState(initial?.back ?? '');
  const [full, setFull] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const copy = pl.book.flashcards.cardForm;
  const empty = front.trim() === '' || back.trim() === '';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (empty) return;
    if (initial) {
      if (actions.book.editCard(initial.id, { front, back })) onDone?.();
      return;
    }
    const added = actions.book.addCard(deckId, { front, back });
    setFull(added === null);
    if (!added) return;
    setFront('');
    setBack('');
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
      <div className={styles.sides}>
        <Field label={copy.front}>
          {(id) => (
            <textarea
              ref={inputRef}
              id={id}
              className={cx(partStyles.input, styles.side)}
              value={front}
              onChange={(event) => setFront(event.target.value)}
              placeholder={copy.frontPlaceholder}
              maxLength={CARD_SIDE_MAX_LENGTH}
              rows={2}
              autoFocus={autoFocus || initial !== undefined}
            />
          )}
        </Field>
        <Field label={copy.back}>
          {(id) => (
            <textarea
              id={id}
              className={cx(partStyles.input, styles.side)}
              value={back}
              onChange={(event) => setBack(event.target.value)}
              placeholder={copy.backPlaceholder}
              maxLength={CARD_SIDE_MAX_LENGTH}
              rows={2}
            />
          )}
        </Field>
      </div>
      <FormButtons
        submit={initial ? pl.book.save : copy.add}
        disabled={empty}
        onCancel={initial ? onDone : undefined}
      />
      <FullNote show={full} />
    </form>
  );
}
