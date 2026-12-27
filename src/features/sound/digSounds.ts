import type { SpriteCut } from './soundSprite';

/**
 * The sounds of digging through things in the dungeons' rooms, `assets/sounds/dig-sounds.wav`
 * (made by art/v43/dig_sounds.py): where each sound lies (seconds). The player's sounds as they
 * are: soft sand trickling down (piasek_delikatny_3) with every puff of dust, and a knock on wood
 * (skrzynka_klik_2) for wooden things — a crate, a barrel, planks.
 */
export const DIG_SOUNDS = {
  sand: { start: 0, duration: 0.45 },
  wood: { start: 0.5, duration: 0.46 },
} as const satisfies Record<string, SpriteCut>;

export type DigSoundName = keyof typeof DIG_SOUNDS;
