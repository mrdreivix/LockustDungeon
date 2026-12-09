import { createContext, useContext } from 'react';
import type { AudioOutput } from './audioOutput';
import type { SalonSoundName } from './salonSoundSheet';
import type { SoundLoop } from './soundLoop';
import type { SoundShots } from './soundShots';
import type { SoundSprite } from './soundSprite';

/** The game's sounds (other than the music). `null` where the app runs without sound. */
export interface GameSounds {
  readonly output: AudioOutput | null;
  /** The fire in the salon crackling. */
  readonly fire: SoundLoop | null;
  /** The little mouse under the armchair squeaking. */
  readonly mouse: SoundShots | null;
  /** Everything else in the salon, and the calendar's pages. */
  readonly salon: SoundSprite<SalonSoundName> | null;
}

export const NO_SOUNDS: GameSounds = { output: null, fire: null, mouse: null, salon: null };

export const SoundContext = createContext<GameSounds>(NO_SOUNDS);

export function useSounds(): GameSounds {
  return useContext(SoundContext);
}
