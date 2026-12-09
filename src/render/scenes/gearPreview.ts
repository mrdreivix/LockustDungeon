import { ellipse, fill, glow, type Ctx } from '../core/paint';
import type { Scene } from '../core/scene';
import type { CreatureLook } from '../creature/creature';
import { drawArmedPufek, type GearPose } from './armory';
import { drawChangePuff } from './wardrobe';

/*
 * The rack's look at Pufek up close: alone in the warm light of the fire, with the gear the
 * player is choosing.
 */

export interface GearPreviewProps {
  readonly creature: CreatureLook;
  readonly gear: GearPose;
  /** Scene time (`t`) when the gear last changed: a puff of smoke goes up. */
  readonly changedAt?: number;
}

export const gearPreviewScene: Scene<GearPreviewProps> = {
  width: 320,
  height: 300,
  draw: drawGearPreview,
};

const FEET_X = 168;
const FEET_Y = 276;
const SCALE = 0.8;

function drawGearPreview(ctx: Ctx, t: number, props: GearPreviewProps): void {
  // no background of its own: the card around the canvas shows through
  glow(ctx, 160, 170, 160, '#FFE2B0', 0.75);
  ellipse(ctx, FEET_X, FEET_Y + 4, 66, 11);
  fill(ctx, 'rgba(110,60,40,0.18)');
  drawArmedPufek(ctx, FEET_X, FEET_Y, SCALE, props.creature, props.gear, t);
  drawChangePuff(ctx, FEET_X, FEET_Y - 105, t, props.changedAt, 0.7);
}
