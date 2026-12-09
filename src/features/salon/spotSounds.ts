import { ROOM_WIDTH } from '../../render/scenes/common';
import type { SalonActivity } from '../../render/scenes/salon';
import { SPOT_GAZE, type SalonSpot } from '../../render/scenes/salonSpots';
import type { SalonSoundName } from '../sound/salonSoundSheet';

/*
 * What the things in the salon sound like when they react, timed to their little shows (see
 * `salonFun.ts`): the show starts when a thing is pointed at or tapped, and many go round and
 * round while the pointer stays. The fire and the mouse have their own sounds (`useFireSound`,
 * `useMouseVoice`).
 */

/** A sound that loops while a show lasts (the music steps back meanwhile). */
export interface SpotLoop {
  readonly sound: SalonSoundName;
  /** Seconds into the show when it starts. */
  readonly delay: number;
  /**
   * What it keeps in step with: the show itself (from its start), or the scene's clock — the
   * loop's start then falls on scene seconds `phase`, `phase` + its length, … (the pendulum).
   */
  readonly sync: 'show' | { readonly phase: number };
  /** 0…1 */
  readonly volume: number;
}

export interface SpotSoundPlan {
  /** One of these plays as the show starts (none: only the loop). */
  readonly sounds: readonly SalonSoundName[];
  /** …and one of these with a later round of the show (the first ones if empty). */
  readonly later: readonly SalonSoundName[];
  /**
   * Seconds into the show when the sound comes. Never right away: a pointer just passing over
   * on its way somewhere else makes no sound.
   */
  readonly delay: number;
  /** The show goes round every this many seconds while pointed at; `null`: one sound only. */
  readonly every: number | null;
  /** Chance of a sound with each later round, so it does not get tiring. */
  readonly chance: number;
  /** 0…1 */
  readonly volume: number;
  /** …and a loop that goes on as long as the show lasts. */
  readonly loop: SpotLoop | null;
  /** A sound as the show ends (the desk lamp's switch going off). */
  readonly after: SalonSoundName | null;
}

/** What is going on in the salon that changes how things sound. */
export interface SalonSituation {
  /** 0 night … 1 day: shooting stars or birds at the window. */
  readonly daylight: number;
  readonly activity: SalonActivity;
}

const ONCE: Omit<SpotSoundPlan, 'sounds'> = {
  later: [],
  delay: 0.1,
  every: null,
  chance: 0,
  volume: 0.45,
  loop: null,
  after: null,
};

const loop = (sound: SalonSoundName, rest: Partial<SpotLoop> = {}): SpotLoop => ({
  sound,
  delay: 0.1,
  sync: 'show',
  volume: 0.45,
  ...rest,
});

/** The pendulum swings once a second: at its ends on scene seconds 0.5, 1.5, … (`salon.ts`). */
const PENDULUM_TICK = 0.5;

const plan = (sounds: readonly SalonSoundName[], rest: Partial<SpotSoundPlan> = {}) => ({
  ...ONCE,
  sounds,
  ...rest,
});

/** `null` when the thing makes no sound (or has a hook of its own). */
export function spotSoundPlan(spot: SalonSpot, situation: SalonSituation): SpotSoundPlan | null {
  const studying = situation.activity === 'studying';
  switch (spot) {
    case 'sprout':
      return plan(['sprout'], { volume: 0.5 });
    case 'clock':
      // quick ticks as the hands whirl round (1.4 s), then tik-tak with the pendulum
      return plan(['clockWhirl'], {
        volume: 0.5,
        loop: loop('clockTicks', { delay: 1.45, sync: { phase: PENDULUM_TICK }, volume: 0.5 }),
      });
    case 'trophy':
      return plan(['trophy1', 'trophy2'], { every: 2.2, chance: 0.5 });
    case 'portrait':
      return plan(['portrait'], { delay: 0.12, every: 3.8, chance: 0.4 });
    case 'candles':
      return plan(['candles'], { every: 2.5, chance: 0.5, volume: 0.5 });
    case 'garland':
      return plan([], { loop: loop('garland', { volume: 0.5 }) });
    case 'deskLamp':
      // while studying the lamp is already on: nothing to switch
      return studying ? null : plan(['lampOn'], { after: 'lampOff', volume: 0.5 });
    case 'books':
      return plan(['books1', 'books2'], { every: 2.6, chance: 0.45 });
    case 'window':
      return situation.daylight >= 0.5
        ? plan(['birds1', 'birds2'], { delay: 0.15, every: 3.4, chance: 0.7, volume: 0.4 })
        : plan(['star1', 'star2'], { every: 2.4, chance: 0.6 });
    case 'map':
      return plan(['map'], { every: 3.2, chance: 0.5 });
    case 'lantern':
      return plan([], { loop: loop('lantern') });
    case 'plant':
      // the leaves rustle lightly as the butterfly comes out (and now and then as it circles)
      return plan(['leaves1', 'leaves2'], { every: 3.125, chance: 0.5, volume: 0.4 });
    case 'pufek':
      // studying, he only looks up and smiles
      return studying
        ? null
        : plan(['giggle1', 'giggle2'], { delay: 0.12, every: 2.4, chance: 0.45, volume: 0.5 });
    case 'calendar':
      return plan(['paperHop'], { delay: 0.05 });
    case 'fire':
    case 'armchair':
      return null;
  }
}

/** Every thing that may sound here. */
export const SOUNDING_SPOTS: readonly SalonSpot[] = [
  'sprout',
  'clock',
  'trophy',
  'portrait',
  'candles',
  'garland',
  'deskLamp',
  'books',
  'window',
  'map',
  'lantern',
  'plant',
  'pufek',
  'calendar',
];

/** Things on the left of the picture sound from the left, on the right from the right. */
export function spotPan(spot: SalonSpot): number {
  const x = spot === 'pufek' ? 418 : SPOT_GAZE[spot][0];
  return 0.7 * ((2 * x) / ROOM_WIDTH - 1);
}
