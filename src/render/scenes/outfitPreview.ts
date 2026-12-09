import { ellipse, fill, glow, type Ctx } from '../core/paint';
import type { Scene } from '../core/scene';
import type { CreatureLook } from '../creature/creature';
import { drawPufek } from '../creature/paintedPufek';
import { blink } from './common';
import { drawChangePuff } from './wardrobe';

/*
 * The wardrobe's mirror up close: Pufek alone on a soft background, in the outfit the player
 * is putting together (the creature's look carries it).
 */

export interface OutfitPreviewProps {
  readonly creature: CreatureLook;
  /** Scene time (`t`) when the outfit last changed: a puff of smoke goes up. */
  readonly dressedAt?: number;
}

export const outfitPreviewScene: Scene<OutfitPreviewProps> = {
  width: 320,
  height: 300,
  draw: drawOutfitPreview,
};

const FEET_X = 160;
const FEET_Y = 268;
const SCALE = 0.92;

function drawOutfitPreview(ctx: Ctx, t: number, props: OutfitPreviewProps): void {
  // no background of its own: the mirror's frame around the canvas shows through
  glow(ctx, 160, 160, 150, '#FFF8EC', 0.9);
  ellipse(ctx, FEET_X, FEET_Y + 4, 70, 12);
  fill(ctx, 'rgba(120,70,90,0.16)');
  drawPufek(ctx, FEET_X, FEET_Y, SCALE, props.creature, {
    t,
    blink: blink(t, 1.4),
    look: [0.15, 0.05],
  });
  drawChangePuff(ctx, FEET_X, FEET_Y - 115, t, props.dressedAt, 0.75);
}
