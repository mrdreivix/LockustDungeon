import { useMemo } from 'react';
import { dueCards } from '../../domain/flashcards';
import { dayKeyOf } from '../../domain/time';
import { useClock, useGameState } from '../../state/react/gameContext';

/** How many flashcards wait for a review today (the books on the salon shelf show it). */
export function useCardsDueToday(): number {
  const flashcards = useGameState((state) => state.book.flashcards);
  const clock = useClock();
  const today = dayKeyOf(clock.now());
  return useMemo(() => dueCards(flashcards, today).length, [flashcards, today]);
}
