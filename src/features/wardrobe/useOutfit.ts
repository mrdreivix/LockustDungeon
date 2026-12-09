import { useMemo } from 'react';
import type { Unlocks } from '../../domain/itemSource';
import { wornCosmetics, type Cosmetic } from '../../domain/wardrobe';
import type { CreatureOutfit } from '../../render/creature/creature';
import { useGameState } from '../../state/react/gameContext';
import { useUnlocks } from '../rooms/useUnlocks';

export interface OutfitView {
  /** Achievements earned and treasures found — they decide what is in the wardrobe. */
  readonly unlocks: Unlocks;
  /** What Pufek actually wears (only things the player has). */
  readonly worn: readonly Cosmetic[];
  /** The same, for the drawing of Pufek. */
  readonly pose: CreatureOutfit;
}

/** Pufek's outfit, read from the game state. */
export function useOutfit(): OutfitView {
  const outfit = useGameState((state) => state.outfit);
  const unlocks = useUnlocks();
  return useMemo(() => {
    const worn = wornCosmetics(outfit, unlocks);
    return { unlocks, worn, pose: outfitPose(worn) };
  }, [outfit, unlocks]);
}

/**
 * How the drawing of Pufek shows the items. A slot left empty keeps his own piece: the beret,
 * the knitted scarf, the patched cape.
 */
export function outfitPose(worn: readonly Cosmetic[]): CreatureOutfit {
  const pose: { -readonly [K in keyof CreatureOutfit]: CreatureOutfit[K] } = {};
  for (const { id } of worn) {
    if (id === 'beanie') pose.hat = 'beanie';
    else if (id === 'mortarboard') pose.hat = 'mortar';
    else if (id === 'explorerHat') pose.hat = 'explorer';
    else if (id === 'crown') pose.hat = 'crown';
    else if (id === 'wizardHat') pose.hat = 'wizard';
    else if (id === 'sunglasses') pose.glasses = 'sun';
    else if (id === 'readingGlasses') pose.glasses = true;
    else if (id === 'scarf') pose.neck = 'striped';
    else if (id === 'bowtie') pose.neck = 'bowtie';
    else if (id === 'cape') pose.back = 'redCape';
    else if (id === 'wings') pose.back = 'wings';
  }
  return pose;
}
