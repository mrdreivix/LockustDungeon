import type { AchievementId } from './achievements';

/*
 * Things Pufek can own — clothes in the wardrobe, gear in the armory — come from the same
 * places: some are there from the start, some are rewards for achievements and some lie in
 * the dungeons. Ownership is never saved: it is read from the achievements and from the
 * rooms explored in the dungeons.
 */

/** How an item gets to Pufek. */
export type ItemSource =
  | { readonly kind: 'starter' }
  | { readonly kind: 'achievement'; readonly achievement: AchievementId }
  /** Lies in the treasure room of this dungeon floor. */
  | { readonly kind: 'dungeon'; readonly floor: number };

/** What the player has done, as far as rewards are concerned. */
export interface Unlocks {
  /** Achievements earned. */
  has(id: AchievementId): boolean;
  /** Whether the treasure of this dungeon floor has been found. */
  foundOn(floor: number): boolean;
}

/** Unlocks from the earned achievements and the floors whose treasure was found. */
export function unlocksOf(
  achievements: { has(id: AchievementId): boolean },
  treasureFloors: { has(floor: number): boolean },
): Unlocks {
  return {
    has: (id) => achievements.has(id),
    foundOn: (floor) => treasureFloors.has(floor),
  };
}

/** Starters are always there, rewards once their achievement is earned, finds once found. */
export function isOwned(source: ItemSource, unlocks: Unlocks): boolean {
  switch (source.kind) {
    case 'starter':
      return true;
    case 'achievement':
      return unlocks.has(source.achievement);
    case 'dungeon':
      return unlocks.foundOn(source.floor);
  }
}
