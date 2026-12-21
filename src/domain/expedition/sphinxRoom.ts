import type { Card } from '../flashcards';
import type { KeyRarity } from '../keys';
import { seeded, shuffled } from './random';
import { starsFromShare, TIER, type Stars, type StashSpot } from './rooms';

/*
 * The sphinx: it asks questions from the player's own flashcards — the front asks, the back
 * answers, the backs of other cards are the wrong answers — so a trip to the dungeon is a bit of
 * revision too. With too few cards it asks riddles. A rarer key brings more questions, and from
 * the epic key on the sphinx grows impatient: a question not answered in time counts as wrong.
 * All three of the sarcophagus's seals need every answer (nearly) right.
 */

export interface SphinxQuestion {
  readonly question: string;
  readonly options: readonly string[];
  /** Which option is right. */
  readonly answer: number;
}

export interface Riddle {
  readonly question: string;
  /** The right answer first. */
  readonly answers: readonly string[];
}

export function sphinxCount(key: KeyRarity): number {
  return [3, 4, 5, 5][TIER[key]] ?? 4;
}

/** How long each question waits for an answer, if the sphinx is impatient at all. */
export function sphinxTimeMs(key: KeyRarity): number | null {
  return [null, null, 15_000, 10_000][TIER[key]] ?? null;
}

/**
 * Up to `count` questions from flashcards: the front asks, the back answers, three backs of other
 * cards are the wrong answers. None when there are fewer than four different answers.
 */
export function sphinxQuestions(
  seed: number,
  cards: readonly Card[],
  count: number,
): SphinxQuestion[] {
  const random = seeded(seed);
  const usable = cards.filter((card) => card.front.trim() !== '' && card.back.trim() !== '');
  const answers = [...new Set(usable.map((card) => card.back.trim()))];
  if (answers.length < 4) return [];
  return shuffled(random, usable)
    .slice(0, count)
    .map((card) => {
      const right = card.back.trim();
      const wrong = shuffled(
        random,
        answers.filter((answer) => answer !== right),
      ).slice(0, 3);
      const options = shuffled(random, [right, ...wrong]);
      return { question: card.front.trim(), options, answer: options.indexOf(right) };
    });
}

/** Riddles, for when there are not enough flashcards. */
export function riddleQuestions(
  seed: number,
  riddles: readonly Riddle[],
  count: number,
): SphinxQuestion[] {
  const random = seeded(seed);
  return shuffled(random, riddles)
    .slice(0, count)
    .map((riddle) => {
      const right = riddle.answers[0] ?? '';
      const options = shuffled(random, riddle.answers);
      return { question: riddle.question, options, answer: options.indexOf(right) };
    });
}

/** Questions from the cards when there are enough of them, riddles otherwise. */
export function askedQuestions(
  seed: number,
  key: KeyRarity,
  cards: readonly Card[],
  riddles: readonly Riddle[],
): { readonly questions: SphinxQuestion[]; readonly fromCards: boolean } {
  const count = sphinxCount(key);
  const fromCards = sphinxQuestions(seed, cards, count);
  return fromCards.length >= count
    ? { questions: fromCards, fromCards: true }
    : { questions: riddleQuestions(seed, riddles, count), fromCards: false };
}

export function sphinxStars(right: number, asked: number): Stars {
  return starsFromShare(asked > 0 ? right / asked : 0);
}

/** The stashes: a sack and a barrel, and from three stars the sarcophagus the sphinx guards. */
export function sphinxStashes(): StashSpot[] {
  return [
    { stash: 'sack', needsStars: 0 },
    { stash: 'barrel', needsStars: 0 },
    { stash: 'sarcophagus', needsStars: 3 },
  ];
}
