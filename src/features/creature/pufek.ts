import type { CreatureLook, CreatureOutfit } from '../../render/creature/creature';

/** Pufek's looks. Moves into the game state once creature training exists. */
export const PUFEK: CreatureLook = { species: 'pufek', stats: { int: 4, str: 4, agi: 4 } };

/**
 * Pufek in the outfit the player chose in the wardrobe. Every room draws him from this look,
 * so he wears the same things everywhere: no room dresses him in anything of its own.
 */
export function dressedPufek(outfit: CreatureOutfit): CreatureLook {
  return { ...PUFEK, outfit };
}
