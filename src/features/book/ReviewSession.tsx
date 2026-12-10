import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { dueCards, nextInterval, RECALLS, type Card, type Recall } from '../../domain/flashcards';
import { pl } from '../../i18n/pl';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { BookButton, ProgressBar } from './BookParts';
import { useBook } from './bookContext';
import styles from './ReviewSession.module.css';

/**
 * A review of the cards due today (one deck or all): the question, then the answer on the back
 * of the card, then how well it went — which decides when the card comes back. Forgotten cards
 * come round again at the end. Keys: Space shows the answer, 1–3 answer how it went.
 */
export function ReviewSession({
  deckId,
  onEnd,
}: {
  readonly deckId: string | null;
  readonly onEnd: () => void;
}) {
  const { today } = useBook();
  const actions = useGameActions();
  const flashcards = useGameState((state) => state.book.flashcards);
  // the cards to go through are chosen once, when the review starts
  const [queue, setQueue] = useState<readonly string[]>(() =>
    dueCards(flashcards, today, deckId).map((card) => card.id),
  );
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answered, setAnswered] = useState(0);
  const showRef = useRef<HTMLButtonElement>(null);
  const firstRecallRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLButtonElement>(null);

  const deck = deckId ? flashcards.decks.find((candidate) => candidate.id === deckId) : null;
  // a card removed meanwhile (say, in another tab) is passed over
  let place = index;
  let card: Card | null = null;
  for (; place < queue.length; place += 1) {
    card = flashcards.cards.find((candidate) => candidate.id === queue[place]) ?? null;
    if (card) break;
  }
  const finished = card === null;
  const unique = new Set(queue).size;

  useEffect(() => {
    if (finished) endRef.current?.focus();
    else if (revealed) firstRecallRef.current?.focus();
    else showRef.current?.focus({ preventScroll: true });
  }, [finished, revealed, place]);

  const answer = (recall: Recall) => {
    if (!card) return;
    const id = card.id;
    actions.book.reviewCard(id, recall);
    if (recall === 'again') setQueue((current) => [...current, id]);
    setAnswered((count) => count + 1);
    setRevealed(false);
    setIndex(place + 1);
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (finished || event.target instanceof HTMLTextAreaElement) return;
    if (!revealed && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      setRevealed(true);
      return;
    }
    const recall = revealed ? RECALLS[Number(event.key) - 1] : undefined;
    if (recall) {
      event.preventDefault();
      answer(recall);
    }
  };

  const title = pl.book.flashcards.review.title(deck?.name ?? null);

  if (queue.length === 0 || card === null) {
    return (
      <div className={styles.review}>
        <h3 className={styles.title}>{title}</h3>
        <div className={styles.done}>
          <svg className={styles.trophy} viewBox="0 0 64 64" aria-hidden="true">
            <path
              d="M20 10h24v14a12 12 0 0 1-24 0zM20 14h-7a7 7 0 0 0 9 9M44 14h7a7 7 0 0 1-9 9M32 36v10M24 52h16l-2-6H26z"
              fill="#f6c445"
              stroke="#6b4a2b"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M27 17l3 3 6-7"
              fill="none"
              stroke="#6b4a2b"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <p className={styles.doneTitle}>
            {queue.length === 0
              ? pl.book.flashcards.review.nothing
              : pl.book.flashcards.review.finished}
          </p>
          {queue.length > 0 && (
            <p className={styles.doneText}>{pl.book.flashcards.review.finishedText(answered)}</p>
          )}
          <BookButton buttonRef={endRef} variant="gold" icon="check" onClick={onEnd}>
            {pl.book.flashcards.review.end}
          </BookButton>
        </div>
      </div>
    );
  }

  const position = Math.min(place + 1, queue.length);
  return (
    <div className={styles.review} onKeyDown={keys}>
      <div className={styles.head}>
        <h3 className={styles.title}>{title}</h3>
        <button
          type="button"
          className={styles.close}
          aria-label={pl.book.flashcards.review.end}
          title={pl.book.flashcards.review.end}
          onClick={onEnd}
        >
          <LineIcon name="close" size={18} />
        </button>
      </div>
      <p className={styles.count} aria-live="polite">
        {pl.book.flashcards.review.progress(position, queue.length)}
      </p>
      <ProgressBar
        value={unique === 0 ? 0 : Math.min(answered, unique) / unique}
        label={pl.book.flashcards.review.progress(position, queue.length)}
      />

      <div className={styles.stage}>
        <div className={cx(styles.card, revealed && styles.flipped)}>
          <div className={cx(styles.face, styles.frontFace)} aria-hidden={revealed}>
            <span className={styles.faceLabel}>{pl.book.flashcards.review.question}</span>
            <p className={styles.faceText}>{card.front}</p>
          </div>
          <div className={cx(styles.face, styles.backFace)} aria-hidden={!revealed}>
            <span className={styles.faceLabel}>{pl.book.flashcards.review.answer}</span>
            <p className={styles.faceSmall}>{card.front}</p>
            <p className={styles.faceText}>{card.back}</p>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {revealed ? `${pl.book.flashcards.review.answer}: ${card.back}` : ''}
      </p>

      {revealed ? (
        <div className={styles.recalls} role="group" aria-label={pl.book.flashcards.review.howWell}>
          {RECALLS.map((recall, order) => (
            <button
              key={recall}
              ref={order === 0 ? firstRecallRef : undefined}
              type="button"
              className={cx(styles.recall, styles[recall])}
              onClick={() => answer(recall)}
            >
              <span className={styles.recallName}>
                <kbd className={styles.key}>{order + 1}</kbd>
                {pl.book.flashcards.review.recall[recall]}
              </span>
              <span className={styles.recallWhen}>
                {pl.book.flashcards.review.after(nextInterval(card.interval, recall))}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <BookButton
          buttonRef={showRef}
          variant="gold"
          wide
          className={styles.show}
          onClick={() => setRevealed(true)}
        >
          {pl.book.flashcards.review.show}
        </BookButton>
      )}
    </div>
  );
}
