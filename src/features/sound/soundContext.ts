import { createContext, useContext } from 'react';
import type { AudioOutput } from './audioOutput';
import type { DigSoundName } from './digSounds';
import type { GuardianSoundName } from './guardianSoundSheet';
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
  /**
   * The guardians' fight: hits, spells, the shield breaking, victory. Made (and its file
   * fetched) the first time it is asked for, so the game does not load it before a fight.
   */
  readonly guardians: () => SoundSprite<GuardianSoundName> | null;
  /** The dungeon's hum under the guardians' fight; made when first asked for, too. */
  readonly dungeon: () => SoundLoop | null;
  /**
   * Digging through things in the dungeons' rooms (sand trickling, a knock on wood); made when
   * first asked for.
   */
  readonly digging: () => SoundSprite<DigSoundName> | null;
}

const NO_SOUNDS: GameSounds = {
  output: null,
  fire: null,
  mouse: null,
  salon: null,
  guardians: () => null,
  dungeon: () => null,
  digging: () => null,
};

export const SoundContext = createContext<GameSounds>(NO_SOUNDS);

export function useSounds(): GameSounds {
  return useContext(SoundContext);
}
