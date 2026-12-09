import { medalsOnBoard, type ChronicleRecord } from '../../domain/achievements';
import type { CreatureLook } from '../../render/creature/creature';
import type { ChronicleSceneProps, ChronicleSpot } from '../../render/scenes/chronicle';

/** The Chronicle's picture: the medals on the board shine with the achievements earned. */
export function chronicleSceneProps(
  record: ChronicleRecord,
  creature: CreatureLook,
  highlight: ChronicleSpot | null = null,
): ChronicleSceneProps {
  return { creature, medalsEarned: medalsOnBoard(record.earnedAt.size), highlight };
}
