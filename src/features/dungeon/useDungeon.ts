import { useMemo } from 'react';
import {
  dungeonProgress,
  FLOOR_COUNT,
  floorStatus,
  treasureOn,
  type DungeonProgress,
} from '../../domain/dungeon';
import type { MapFloor } from '../../render/scenes/dungeonMap';
import { useGameState } from '../../state/react/gameContext';
import { useArmory } from '../armory/useArmory';

export interface DungeonView {
  readonly progress: DungeonProgress;
  readonly keys: number;
  /** Gear strength: attack, defence and magic of what Pufek carries, added up. */
  readonly power: number;
}

/** The dungeons, read from the game state. */
export function useDungeon(): DungeonView {
  const dungeon = useGameState((state) => state.dungeon);
  const keys = useGameState((state) => state.wallet.keys);
  const { stats } = useArmory();
  const progress = useMemo(() => dungeonProgress(dungeon), [dungeon]);
  return useMemo(
    () => ({ progress, keys, power: stats.attack + stats.defense + stats.magic }),
    [progress, keys, stats],
  );
}

/** Every floor as the map shows it. */
export function mapFloors(progress: DungeonProgress): MapFloor[] {
  return Array.from({ length: FLOOR_COUNT }, (_, index) => {
    const floor = index + 1;
    const treasure = treasureOn(floor);
    return {
      status: floorStatus(progress, floor),
      treasure: !treasure ? 'none' : progress.treasures.has(floor) ? 'found' : 'hidden',
    };
  });
}
