import { useMemo } from 'react';
import type { Unlocks } from '../../domain/itemSource';
import { useGameState } from '../../state/react/gameContext';
import { unlocksIn } from '../../state/unlocks';

/** Achievements earned and treasures found: they decide which rewards the player has. */
export function useUnlocks(): Unlocks {
  const history = useGameState((state) => state.history);
  const dungeon = useGameState((state) => state.dungeon);
  return useMemo(() => unlocksIn({ history, dungeon }), [history, dungeon]);
}
