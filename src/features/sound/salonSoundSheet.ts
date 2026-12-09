import type { SpriteCut } from './soundSprite';

/**
 * The salon's sound sheet, `assets/sounds/salon-sounds.wav`: where each sound lies (seconds).
 * Made by a script, all synthesised: the desk lamp's switch (on and off), the trophy's ting,
 * the string lights' little party of bells (a loop), the clock — quick ticks while its hands
 * whirl, then tik-tak with the pendulum (a loop) —, the books' pages, the treasure map's trail,
 * the sprout's pop, the portrait's two warm notes, the candles flaring, the fireflies at the
 * lantern (a loop), the plant's leaves rustling, a shooting star (night) and birds (day) at the
 * window, Pufek's giggle, and paper for the calendar.
 */
export const SALON_SOUNDS = {
  lampOn: { start: 0.0, duration: 0.33408 },
  lampOff: { start: 0.41408, duration: 0.1895 },
  trophy1: { start: 0.68358, duration: 1.28238 },
  trophy2: { start: 2.04596, duration: 1.24133 },
  garland: { start: 3.36729, duration: 3.0, loop: true },
  clockWhirl: { start: 6.44729, duration: 1.60954 },
  clockTicks: { start: 8.13683, duration: 2.0, loop: true },
  books1: { start: 10.21683, duration: 1.05638 },
  books2: { start: 11.35321, duration: 1.04271 },
  map: { start: 12.47592, duration: 1.83325 },
  sprout: { start: 14.38917, duration: 0.58021 },
  portrait: { start: 15.04937, duration: 1.24283 },
  candles: { start: 16.37221, duration: 0.84817 },
  lantern: { start: 17.30037, duration: 3.0, loop: true },
  leaves1: { start: 20.38038, duration: 1.13475 },
  leaves2: { start: 21.59512, duration: 1.02113 },
  star1: { start: 22.69625, duration: 1.73863 },
  star2: { start: 24.51487, duration: 1.7015 },
  birds1: { start: 26.29638, duration: 1.27821 },
  birds2: { start: 27.65458, duration: 1.32971 },
  giggle1: { start: 29.06429, duration: 0.7575 },
  giggle2: { start: 29.90179, duration: 0.90017 },
  paperHop: { start: 30.88196, duration: 0.26867 },
  pageTurn1: { start: 31.23062, duration: 0.53679 },
  pageTurn2: { start: 31.84742, duration: 0.52892 },
} as const satisfies Record<string, SpriteCut>;

export type SalonSoundName = keyof typeof SALON_SOUNDS;
