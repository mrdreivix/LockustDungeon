import { useEffect, useRef } from 'react';
import { sceneTime } from '../../render/core/sceneClock';
import { MOUSE_EAR_TWITCH_SECONDS } from '../../render/scenes/salonFun';
import type { SpotFocus } from '../../render/scenes/salonSpots';
import { useSounds } from '../sound/soundContext';
import { spotActiveUntil } from './spotFocus';

/** The first squeak comes as the mouse pops out from under the armchair. */
const FIRST_SQUEAK_SECONDS = 0.22;
/** Later it squeaks now and then as it twitches its ears — not every time. */
const SQUEAK_CHANCE = 0.65;
/** It sits a little right of the middle of the picture. */
const MOUSE_PAN = 0.08;

/**
 * The little mouse under the armchair squeaks in a tiny voice when it peeks out (pointed at, or
 * tapped), and now and then while it stays out, together with a twitch of its ears.
 */
export function useMouseVoice(focuses: readonly SpotFocus[]): void {
  const { mouse } = useSounds();
  /** Until when the mouse is out (scene seconds), `null` while it hides. */
  const outUntil = useRef<number | null>(null);
  const timer = useRef(0);

  useEffect(() => {
    if (!mouse) return;
    const now = sceneTime();
    const until = spotActiveUntil(focuses, 'armchair', now);
    const wasOut = outUntil.current !== null && now < outUntil.current;
    outUntil.current = until;
    if (until === null) {
      window.clearTimeout(timer.current);
      return;
    }
    if (wasOut) return; // already out and squeaking now and then

    const squeakLater = (seconds: number, surely: boolean) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const end = outUntil.current;
        const at = sceneTime();
        if (end === null || at >= end) {
          outUntil.current = null;
          return;
        }
        if (surely || Math.random() < SQUEAK_CHANCE) mouse.play(MOUSE_PAN);
        const nextTwitch =
          (Math.floor(at / MOUSE_EAR_TWITCH_SECONDS) + 1) * MOUSE_EAR_TWITCH_SECONDS + 0.06;
        squeakLater(nextTwitch - at, false);
      }, seconds * 1000);
    };
    squeakLater(FIRST_SQUEAK_SECONDS, true);
  }, [focuses, mouse]);

  useEffect(() => () => window.clearTimeout(timer.current), []);
}
