import { isOwned, type ItemSource, type Unlocks } from './itemSource';

/*
 * Pufek's wardrobe: cosmetic things to wear, one per slot. Some are in the wardrobe from the
 * start, others are rewards for achievements, and a few wait to be found in the dungeons.
 * What Pufek wears (the outfit) is saved; what the player owns is read from the achievements
 * and the dungeons.
 */

export type OutfitSlot = 'head' | 'eyes' | 'neck' | 'back';

export const OUTFIT_SLOTS: readonly OutfitSlot[] = ['head', 'eyes', 'neck', 'back'];

export type CosmeticId =
  | 'beanie'
  | 'mortarboard'
  | 'explorerHat'
  | 'crown'
  | 'wizardHat'
  | 'readingGlasses'
  | 'sunglasses'
  | 'scarf'
  | 'bowtie'
  | 'cape'
  | 'wings';

/** How an item gets into the wardrobe. */
export type CosmeticSource = ItemSource;

export interface Cosmetic {
  readonly id: CosmeticId;
  readonly slot: OutfitSlot;
  readonly source: CosmeticSource;
}

/** Everything that can hang in the wardrobe, in the order it is shown. */
export const COSMETICS: readonly Cosmetic[] = [
  { id: 'beanie', slot: 'head', source: { kind: 'achievement', achievement: 'streak3' } },
  { id: 'mortarboard', slot: 'head', source: { kind: 'achievement', achievement: 'hours10' } },
  { id: 'explorerHat', slot: 'head', source: { kind: 'achievement', achievement: 'allRooms' } },
  { id: 'crown', slot: 'head', source: { kind: 'dungeon', floor: 25 } },
  { id: 'wizardHat', slot: 'head', source: { kind: 'dungeon', floor: 12 } },
  { id: 'readingGlasses', slot: 'eyes', source: { kind: 'starter' } },
  { id: 'sunglasses', slot: 'eyes', source: { kind: 'dungeon', floor: 3 } },
  { id: 'scarf', slot: 'neck', source: { kind: 'starter' } },
  { id: 'bowtie', slot: 'neck', source: { kind: 'achievement', achievement: 'firstSpark' } },
  { id: 'cape', slot: 'back', source: { kind: 'achievement', achievement: 'focus60' } },
  { id: 'wings', slot: 'back', source: { kind: 'dungeon', floor: 18 } },
];

/** What Pufek wears: at most one item per slot. */
export type Outfit = Readonly<Partial<Record<OutfitSlot, CosmeticId>>>;

export const NO_OUTFIT: Outfit = {};

export function getCosmetic(id: CosmeticId): Cosmetic {
  const item = COSMETICS.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Unknown cosmetic: ${id}`);
  return item;
}

export function isCosmeticId(value: unknown): value is CosmeticId {
  return COSMETICS.some((item) => item.id === value);
}

/** Starters are always there, rewards once their achievement is earned, finds once found. */
export function ownsCosmetic(item: Cosmetic, unlocks: Unlocks): boolean {
  return isOwned(item.source, unlocks);
}

/** Puts an item on, in place of whatever was in its slot. */
export function wearCosmetic(outfit: Outfit, item: Cosmetic): Outfit {
  return { ...outfit, [item.slot]: item.id };
}

/** Takes off whatever is in the slot. */
export function takeOffSlot(outfit: Outfit, slot: OutfitSlot): Outfit {
  return Object.fromEntries(
    Object.entries(outfit).filter(([key]) => key !== slot),
  ) as Outfit;
}

/** The items actually worn: only those the player has (a lost reward comes off). */
export function wornCosmetics(outfit: Outfit, unlocks: Unlocks): Cosmetic[] {
  return OUTFIT_SLOTS.flatMap((slot) => {
    const id = outfit[slot];
    if (!id) return [];
    const item = getCosmetic(id);
    return item.slot === slot && ownsCosmetic(item, unlocks) ? [item] : [];
  });
}
