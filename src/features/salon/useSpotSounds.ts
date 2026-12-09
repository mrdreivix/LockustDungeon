import { useContext, useEffect, useRef } from 'react';
import { sceneTime } from '../../render/core/sceneClock';
import type { SalonSpot, SpotFocus } from '../../render/scenes/salonSpots';
import { MusicContext } from '../music/musicContext';
import type { SalonSoundName } from '../sound/salonSoundSheet';
import { useSounds } from '../sound/soundContext';
import type { SpriteLoop } from '../sound/soundSprite';
import { spotShow } from './spotFocus';
import {
  SOUNDING_SPOTS,
  spotPan,
  spotSoundPlan,
  type SalonSituation,
  type SpotSoundPlan,
} from './spotSounds';

/** A show with sound going on. */
interface Playing {
  readonly plan: SpotSoundPlan;
  readonly since: number;
  until: number;
  /** The next sound of the show. */
  timer: number;
  /** The start of its loop. */
  loopTimer: number;
  /** The end of a tap's show (nothing else would end it). */
  endTimer: number;
  loop: SpriteLoop | null;
  /** Lets the music back up. */
  release: (() => void) | null;
  /** It has made a sound (only then does it make one as it ends). */
  sounded: boolean;
}

/**
 * The things in the salon sound as they react (see `spotSounds.ts`): a sound as the show starts,
 * now and then another while it goes on, a loop for the string lights, the fireflies and the
 * clock's tik-tak.
 */
export function useSpotSounds(focuses: readonly SpotFocus[], situation: SalonSituation): void {
  const { salon } = useSounds();
  const music = useContext(MusicContext);
  const shows = useRef(new Map<SalonSpot, Playing>());
  const lastPick = useRef(new Map<SalonSpot, SalonSoundName>());
  const current = useRef(situation);
  current.current = situation;

  useEffect(() => {
    if (!salon) return;
    const running = shows.current;

    const pick = (spot: SalonSpot, list: readonly SalonSoundName[]): SalonSoundName => {
      const fresh = list.filter((name) => name !== lastPick.current.get(spot));
      const pool = fresh.length > 0 ? fresh : list;
      const name = pool[Math.floor(Math.random() * pool.length)]!;
      lastPick.current.set(spot, name);
      return name;
    };

    const end = (spot: SalonSpot, show: Playing, withAfter: boolean) => {
      window.clearTimeout(show.timer);
      window.clearTimeout(show.loopTimer);
      window.clearTimeout(show.endTimer);
      show.loop?.stop(0.5);
      show.release?.();
      if (withAfter && show.sounded && show.plan.after) {
        salon.play(show.plan.after, { pan: spotPan(spot), volume: show.plan.volume });
      }
      if (running.get(spot) === show) running.delete(spot);
    };

    const begin = (spot: SalonSpot, plan: SpotSoundPlan, since: number, until: number) => {
      const show: Playing = {
        plan,
        since,
        until,
        timer: 0,
        loopTimer: 0,
        endTimer: 0,
        loop: null,
        release: null,
        sounded: false,
      };
      running.set(spot, show);
      const pan = spotPan(spot);
      const alive = () => running.get(spot) === show && sceneTime() < show.until;
      const start = Number.isFinite(since) ? since : sceneTime(); // a still picture: now
      if (Number.isFinite(until)) {
        show.endTimer = window.setTimeout(
          () => end(spot, show, true),
          Math.max(0, until - sceneTime()) * 1000,
        );
      }

      const looping = plan.loop;
      if (looping) {
        show.loopTimer = window.setTimeout(
          () => {
            if (!alive()) return;
            const at = sceneTime();
            // in step with the show, which began a moment ago, or with the scene's clock
            const offset =
              looping.sync === 'show'
                ? Number.isFinite(since)
                  ? at - since
                  : 0
                : at - looping.sync.phase;
            show.loop = salon.loop(looping.sound, { pan, volume: looping.volume, offset });
            show.release = music?.duck() ?? null;
            show.sounded = true;
          },
          Math.max(0, start + looping.delay - sceneTime()) * 1000,
        );
      }
      if (plan.sounds.length === 0) return;

      const round = (k: number) => {
        const at = start + k * (plan.every ?? 0) + plan.delay;
        show.timer = window.setTimeout(
          () => {
            if (!alive()) return;
            if (k === 0 || Math.random() < plan.chance) {
              const list = k > 0 && plan.later.length > 0 ? plan.later : plan.sounds;
              salon.play(pick(spot, list), { pan, volume: plan.volume });
              show.sounded = true;
            }
            // a still picture does not go round
            if (plan.every !== null && Number.isFinite(since)) round(k + 1);
          },
          Math.max(0, at - sceneTime()) * 1000,
        );
      };
      round(0);
    };

    const now = sceneTime();
    for (const spot of SOUNDING_SPOTS) {
      const show = spotShow(focuses, spot, now);
      const playing = running.get(spot);
      if (!show) {
        if (playing) end(spot, playing, true);
        continue;
      }
      if (playing && playing.since === show.since) {
        playing.until = show.until; // the same show goes on (a tap became a pointing)
        continue;
      }
      if (playing) end(spot, playing, false); // tapped again: the show starts over
      const plan = spotSoundPlan(spot, current.current);
      if (plan) begin(spot, plan, show.since, show.until);
    }
  }, [focuses, salon, music]);

  // leaving the salon: everything stops
  useEffect(
    () => () => {
      for (const show of shows.current.values()) {
        window.clearTimeout(show.timer);
        window.clearTimeout(show.loopTimer);
        window.clearTimeout(show.endTimer);
        show.loop?.stop(0.3);
        show.release?.();
      }
      shows.current.clear();
    },
    [],
  );
}
