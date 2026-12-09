import fireCrackleUrl from '../../assets/sounds/fire-crackle.wav';
import mouseSqueaksUrl from '../../assets/sounds/mouse-squeaks.wav';
import salonSoundsUrl from '../../assets/sounds/salon-sounds.wav';
import type { AudioOutput } from './audioOutput';
import { MOUSE_SQUEAKS } from './mouseSqueaks';
import { SALON_SOUNDS } from './salonSoundSheet';
import type { GameSounds } from './soundContext';
import { createSoundLoop } from './soundLoop';
import { createSoundShots } from './soundShots';
import { createSoundSprite } from './soundSprite';

/** All the game's sounds, played through one audio output. */
export function createGameSounds(output: AudioOutput): GameSounds {
  return {
    output,
    fire: createSoundLoop(output, fireCrackleUrl, {
      volume: 1,
      fadeInSeconds: 0.25,
      fadeOutSeconds: 0.6,
    }),
    mouse: createSoundShots(output, mouseSqueaksUrl, MOUSE_SQUEAKS, { volume: 0.3 }),
    salon: createSoundSprite(output, salonSoundsUrl, SALON_SOUNDS),
  };
}
