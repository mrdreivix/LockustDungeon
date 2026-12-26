import type { Point } from '../core/paint';
import type { Scene } from '../core/scene';
import type { CreatureLook } from '../creature/creature';
import { drawPufek } from '../creature/paintedPufek';
import { blink } from './common';

/*
 * Pufek in the corner of the guardians' fight: the painted Pufek of the rooms, watching the
 * guardian. He shuts his eyes when a blow or a shard hits him and smiles when he knocks one away.
 */

export interface FightPufekProps {
  readonly creature: CreatureLook;
  readonly eyes: 'open' | 'happy' | 'closed';
  /** Where he looks, −1…1 on both axes (up and to the right: at the guardian). */
  readonly look: Point;
}

/** A little wider and taller than he is (he is 260 units tall at scale 1). */
export const FIGHT_PUFEK_W = 240;
export const FIGHT_PUFEK_H = 280;

export const fightPufekScene: Scene<FightPufekProps> = {
  width: FIGHT_PUFEK_W,
  height: FIGHT_PUFEK_H,
  draw(ctx, t, props) {
    drawPufek(ctx, FIGHT_PUFEK_W / 2, FIGHT_PUFEK_H - 12, 1, props.creature, {
      t,
      eyes: props.eyes,
      blink: props.eyes === 'open' ? blink(t, 1.3) : 0,
      look: props.look,
    });
  },
};
