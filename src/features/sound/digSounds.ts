import type { SpriteCut } from './soundSprite';

/**
 * The sounds of digging through things in the dungeons' rooms, `assets/sounds/dig-sand.wav`:
 * where each sound lies (seconds). The player's soft sand trickling down (piasek_delikatny_3),
 * as it is — the puff of dust over a pile of bricks.
 */
export const DIG_SOUNDS = {
  sand: { start: 0, duration: 0.45 },
} as const satisfies Record<string, SpriteCut>;

export type DigSoundName = keyof typeof DIG_SOUNDS;
