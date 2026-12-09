import { getAchievement } from '../../domain/achievements';
import type { ItemSource } from '../../domain/itemSource';
import { pl } from '../../i18n/pl';

/** How a room words where its things come from. */
export interface SourceCopy {
  readonly starter: string;
  readonly dungeon: (floor: number) => string;
  readonly dungeonFound: (floor: number) => string;
  readonly reward: (achievement: string) => string;
  readonly rewardLocked: (achievement: string, how: string) => string;
}

/** Where an item comes from, or how to get it. */
export function itemSourceText(source: ItemSource, owned: boolean, copy: SourceCopy): string {
  switch (source.kind) {
    case 'starter':
      return copy.starter;
    case 'dungeon':
      return owned ? copy.dungeonFound(source.floor) : copy.dungeon(source.floor);
    case 'achievement': {
      const { name, description } = pl.achievements.items[getAchievement(source.achievement).id];
      return owned ? copy.reward(name) : copy.rewardLocked(name, description);
    }
  }
}
