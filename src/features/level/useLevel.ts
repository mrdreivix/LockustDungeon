import { useMemo } from 'react';
import { playerLevel, type PlayerLevel } from '../../domain/level';
import { dayKeyOf } from '../../domain/time';
import { useClock, useGameState } from '../../state/react/gameContext';

/** The player's level, read from the history, the calendar and the dungeons. */
export function useLevel(): PlayerLevel {
  const history = useGameState((state) => state.history);
  const planner = useGameState((state) => state.planner);
  const dungeon = useGameState((state) => state.dungeon);
  const clock = useClock();
  const today = dayKeyOf(clock.now());
  return useMemo(
    () => playerLevel({ history, planner, dungeon }, today),
    [history, planner, dungeon, today],
  );
}

/** 0 → 1 of the way from the current level to the next one. */
export function levelFraction(level: Pick<PlayerLevel, 'xp' | 'from' | 'to'>): number {
  return level.to > level.from ? (level.xp - level.from) / (level.to - level.from) : 0;
}
