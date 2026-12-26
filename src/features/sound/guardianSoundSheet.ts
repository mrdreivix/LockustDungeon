import type { SpriteCut } from './soundSprite';

/**
 * The guardians' fight sound sheet, `assets/sounds/guardian-sounds.wav`: where each sound lies
 * (seconds). Made by art/v35/guardian_sounds.py from the player's sounds: the spark's hit, a
 * critical hit, the elixir's bubbling, ice breaking (Mróz and a broken shield), the lantern's
 * light unleashed, victory, and the plain tap's soft pop.
 */
export const GUARDIAN_SOUNDS = {
  spark: { start: 0.0, duration: 0.28537 },
  crit: { start: 0.34537, duration: 0.55871 },
  elixir: { start: 0.96408, duration: 0.8 },
  ice: { start: 1.82408, duration: 0.88281 },
  lantern: { start: 2.76689, duration: 1.50063 },
  victory: { start: 4.32753, duration: 1.73138 },
  tap: { start: 6.11891, duration: 0.13 },
} as const satisfies Record<string, SpriteCut>;

export type GuardianSoundName = keyof typeof GUARDIAN_SOUNDS;
