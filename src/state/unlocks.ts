import { chronicleOf } from '../domain/achievements';
import { dungeonProgress } from '../domain/dungeon';
import { unlocksOf, type Unlocks } from '../domain/itemSource';
import type { GameState } from './gameState';

/** What the player has unlocked: achievements earned and treasures found in the dungeons. */
export function unlocksIn(state: Pick<GameState, 'history' | 'dungeon'>): Unlocks {
  return unlocksOf(chronicleOf(state.history).earnedAt, dungeonProgress(state.dungeon).treasures);
}
