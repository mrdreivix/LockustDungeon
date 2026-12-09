import { useMemo } from 'react';
import {
  armoryOf,
  equipmentStats,
  GEAR_SLOTS,
  type Armory,
  type Gear,
  type GearId,
  type GearStats,
} from '../../domain/armory';
import type { GearPose } from '../../render/scenes/armory';
import { useGameState } from '../../state/react/gameContext';
import { useUnlocks } from '../rooms/useUnlocks';

export interface ArmoryView {
  readonly armory: Armory;
  /** Lifetime study: it opens the chest and makes it bigger. */
  readonly totalStudyMs: number;
  /** What Pufek carries, slot by slot. */
  readonly carried: readonly Gear[];
  /** The same, for the drawing of Pufek. */
  readonly pose: GearPose;
  readonly stats: GearStats;
}

/** The armory, read from the game state: the player's gear, Pufek's equipment and the chest. */
export function useArmory(): ArmoryView {
  const saved = useGameState((state) => state.armory);
  const totalStudyMs = useGameState((state) => state.totalStudyMs);
  const unlocks = useUnlocks();
  return useMemo(() => {
    const armory = armoryOf(saved, unlocks, totalStudyMs);
    const carried = GEAR_SLOTS.flatMap((slot) => armory.equipped[slot] ?? []);
    return {
      armory,
      totalStudyMs,
      carried,
      pose: gearPose(carried),
      stats: equipmentStats(armory),
    };
  }, [saved, unlocks, totalStudyMs]);
}

/** How the drawing shows each piece of gear. */
const LOOKS: Readonly<Record<GearId, GearPose>> = {
  woodenSword: { weapon: 'woodenSword' },
  dagger: { weapon: 'dagger' },
  steelSword: { weapon: 'steelSword' },
  magicStaff: { weapon: 'magicStaff' },
  knightSword: { weapon: 'knightSword' },
  leatherVest: { armor: 'leather' },
  chainmail: { armor: 'chainmail' },
  plateArmor: { armor: 'plate' },
  mageRobe: { armor: 'robe' },
  woodenShield: { shield: 'woodenShield' },
  crestShield: { shield: 'crestShield' },
  crystalShield: { shield: 'crystalShield' },
  luckyClover: { charm: 'clover' },
  owlAmulet: { charm: 'owl' },
  sunAmulet: { charm: 'sun' },
  dragonEye: { charm: 'dragon' },
};

export function gearPose(carried: readonly Gear[]): GearPose {
  return Object.assign({}, ...carried.map((item) => LOOKS[item.id])) as GearPose;
}
