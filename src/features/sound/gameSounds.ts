import digSoundsUrl from '../../assets/sounds/dig-sounds.wav';
import dungeonLoopUrl from '../../assets/sounds/dungeon-loop.wav';
import fireCrackleUrl from '../../assets/sounds/fire-crackle.wav';
import guardianSoundsUrl from '../../assets/sounds/guardian-sounds.wav';
import mouseSqueaksUrl from '../../assets/sounds/mouse-squeaks.wav';
import salonSoundsUrl from '../../assets/sounds/salon-sounds.wav';
import type { AudioOutput } from './audioOutput';
import { DIG_SOUNDS, type DigSoundName } from './digSounds';
import { GUARDIAN_SOUNDS, type GuardianSoundName } from './guardianSoundSheet';
import { MOUSE_SQUEAKS } from './mouseSqueaks';
import { SALON_SOUNDS } from './salonSoundSheet';
import type { GameSounds } from './soundContext';
import { createSoundLoop, type SoundLoop } from './soundLoop';
import { createSoundShots } from './soundShots';
import { createSoundSprite, type SoundSprite } from './soundSprite';

/** All the game's sounds, played through one audio output. */
export function createGameSounds(output: AudioOutput): GameSounds {
  let guardians: SoundSprite<GuardianSoundName> | null = null;
  let dungeon: SoundLoop | null = null;
  let digging: SoundSprite<DigSoundName> | null = null;
  return {
    output,
    fire: createSoundLoop(output, fireCrackleUrl, {
      volume: 1,
      fadeInSeconds: 0.25,
      fadeOutSeconds: 0.6,
    }),
    mouse: createSoundShots(output, mouseSqueaksUrl, MOUSE_SQUEAKS, { volume: 0.3 }),
    salon: createSoundSprite(output, salonSoundsUrl, SALON_SOUNDS),
    guardians: () => (guardians ??= createSoundSprite(output, guardianSoundsUrl, GUARDIAN_SOUNDS)),
    dungeon: () =>
      (dungeon ??= createSoundLoop(output, dungeonLoopUrl, {
        volume: 0.34,
        fadeInSeconds: 1.6,
        fadeOutSeconds: 0.9,
      })),
    digging: () => (digging ??= createSoundSprite(output, digSoundsUrl, DIG_SOUNDS)),
  };
}
