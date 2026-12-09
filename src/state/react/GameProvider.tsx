import type { ReactNode } from 'react';
import type { Game } from '../game';
import { GameContext } from './gameContext';

interface GameProviderProps {
  readonly game: Game;
  readonly children: ReactNode;
}

export function GameProvider({ game, children }: GameProviderProps) {
  return <GameContext value={game}>{children}</GameContext>;
}
