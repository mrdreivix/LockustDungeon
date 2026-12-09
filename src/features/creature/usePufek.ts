import { useMemo } from 'react';
import type { CreatureLook } from '../../render/creature/creature';
import { useOutfit } from '../wardrobe/useOutfit';
import { dressedPufek } from './pufek';

/**
 * Pufek as every room draws him: in the outfit the player chose in the wardrobe. The look
 * changes only when the outfit does.
 */
export function usePufek(): CreatureLook {
  const { hat, glasses, neck, back } = useOutfit().pose;
  return useMemo(() => dressedPufek({ hat, glasses, neck, back }), [hat, glasses, neck, back]);
}
