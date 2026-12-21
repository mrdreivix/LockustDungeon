import { useEffect, useMemo, useRef, useState } from 'react';
import type { Card } from '../../domain/flashcards';
import type { Stars } from '../../domain/expedition/rooms';
import { askedQuestions, sphinxStars, sphinxTimeMs } from '../../domain/expedition/sphinxRoom';
import type { KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { useFrameClock } from './clock';
import styles from './Expedition.module.css';

export interface SphinxResult {
  readonly stars: Stars;
  readonly right: number;
  readonly asked: number;
  readonly fromCards: boolean;
}

/**
 * The sphinx asks, and four answers wait below (on a keyboard also 1–4). After each answer the
 * right one lights up, so a wrong answer still teaches something; "Next" goes on. An impatient
 * sphinx (epic keys and up) counts a question not answered in time as wrong.
 */
export function SphinxGame({
  seed,
  keyRarity,
  cards,
  onDone,
}: {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  readonly cards: readonly Card[];
  readonly onDone: (result: SphinxResult) => void;
}) {
  const { questions, fromCards } = useMemo(
    () => askedQuestions(seed, keyRarity, cards, pl.lab.sphinx.riddles),
    // the questions are drawn once for the room, not again when a card changes
    [seed, keyRarity],
  );
  const timeMs = sphinxTimeMs(keyRarity);
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<number | 'late' | null>(null);
  const [right, setRight] = useState(0);
  const askedAt = useRef(performance.now());
  const latest = useRef<{ answer: (option: number) => void; next: () => void; done: boolean }>({
    answer: () => {},
    next: () => {},
    done: false,
  });
  const now = useFrameClock(timeMs !== null && answered === null);
  const question = questions[index];

  const answer = (option: number) => {
    if (answered !== null || !question) return;
    setAnswered(option);
    if (option === question.answer) setRight(right + 1);
  };
  const next = () => {
    if (answered === null) return;
    if (index + 1 >= questions.length) {
      onDone({
        stars: sphinxStars(right, questions.length),
        right,
        asked: questions.length,
        fromCards,
      });
      return;
    }
    setIndex(index + 1);
    setAnswered(null);
    askedAt.current = performance.now();
  };
  latest.current = { answer, next, done: answered !== null };

  // the impatient sphinx: no answer in time is a wrong one
  const left = timeMs === null ? null : Math.max(0, timeMs - (now - askedAt.current));
  useEffect(() => {
    if (left === 0 && answered === null) setAnswered('late');
  });

  // 1–4 answer, Enter goes on
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest('input, select, textarea')) return;
      const option = Number(event.key) - 1;
      if (Number.isInteger(option) && option >= 0 && option < 4) {
        event.preventDefault();
        latest.current.answer(option);
      } else if (
        event.key === 'Enter' &&
        latest.current.done &&
        !target?.closest('button:not([data-answer])')
      ) {
        // once answered, Enter goes on — also from the answer that still has the focus
        event.preventDefault();
        latest.current.next();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!question) return null;
  const rightAnswer = question.options[question.answer] ?? '';
  return (
    <div className={styles.game}>
      <p className={styles.gameStatus}>
        <span>{pl.lab.sphinx.question(index + 1, questions.length)}</span>
        <span>{fromCards ? pl.lab.sphinx.fromCards : pl.lab.sphinx.fromRiddles}</span>
      </p>
      {timeMs !== null && left !== null && (
        <div className={styles.patience} aria-hidden="true">
          <span style={{ width: `${(answered === null ? left / timeMs : 0) * 100}%` }} />
        </div>
      )}
      <div className={styles.sphinx}>
        <span className={styles.sphinxFace} aria-hidden="true">
          🦁
        </span>
        <p className={styles.sphinxQuestion}>{question.question}</p>
      </div>
      <div className={styles.answers}>
        {question.options.map((option, i) => (
          <button
            key={`${index}-${i}`}
            type="button"
            className={cx(
              styles.answer,
              answered !== null && i === question.answer && styles.answerRight,
              answered === i && i !== question.answer && styles.answerWrong,
            )}
            aria-disabled={answered !== null}
            data-answer
            onClick={() => answer(i)}
          >
            <span className={styles.answerKey} aria-hidden="true">
              {i + 1}
            </span>
            {option}
          </button>
        ))}
      </div>
      <p
        className={cx(
          styles.flashLine,
          answered !== null && answered === question.answer && styles.flashGood,
          answered !== null && answered !== question.answer && styles.flashBad,
        )}
        role="status"
      >
        {answered === null
          ? ''
          : answered === question.answer
            ? pl.lab.sphinx.right
            : answered === 'late'
              ? pl.lab.sphinx.late(rightAnswer)
              : pl.lab.sphinx.wrong(rightAnswer)}
      </p>
      {answered !== null && (
        <button type="button" className={styles.bigButton} onClick={next}>
          {index + 1 >= questions.length ? pl.lab.sphinx.done : pl.lab.sphinx.next}
        </button>
      )}
    </div>
  );
}
