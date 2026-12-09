import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Clock } from '../../domain/time';
import type { Game, GameActions } from '../game';
import type { GameState } from '../gameState';

export const GameContext = createContext<Game | null>(null);

export function useGame(): Game {
  const game = useContext(GameContext);
  if (!game) throw new Error('useGame() must be used inside <GameProvider>.');
  return game;
}

/**
 * Subscribes a component to a slice of the game state. The selector must return
 * stored values or primitives (not new objects), so React can tell when it changed.
 */
export function useGameState<T>(selector: (state: GameState) => T): T {
  const { store } = useGame();
  return useSyncExternalStore(store.subscribe, () => selector(store.getState()));
}

export function useGameActions(): GameActions {
  return useGame().actions;
}

export function useClock(): Clock {
  return useGame().clock;
}
