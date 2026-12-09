import { useMemo } from 'react';
import {
  currentStreak,
  fireLevelFor,
  recentDays,
  type DayActivity,
  type FireLevel,
} from '../../domain/streak';
import { dayKeyOf, type DayKey } from '../../domain/time';
import { useClock, useGameState } from '../../state/react/gameContext';

export interface StreakInfo {
  readonly streak: number;
  readonly fireLevel: FireLevel;
  /** Today already counts towards the streak. */
  readonly studiedToday: boolean;
  /** The last 7 days, oldest first. */
  readonly days: readonly DayActivity[];
  readonly today: DayKey;
}

export function useStreak(): StreakInfo {
  const history = useGameState((state) => state.history);
  const clock = useClock();
  const today = dayKeyOf(clock.now());

  return useMemo(() => {
    const streak = currentStreak(history, today);
    const days = recentDays(history, today, 7);
    return {
      streak,
      fireLevel: fireLevelFor(streak),
      studiedToday: days.at(-1)?.counts ?? false,
      days,
      today,
    };
  }, [history, today]);
}
