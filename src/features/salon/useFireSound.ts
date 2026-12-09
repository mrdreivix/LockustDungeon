import { useContext, useEffect, useRef } from 'react';
import { sceneTime } from '../../render/core/sceneClock';
import type { SpotFocus } from '../../render/scenes/salonSpots';
import { MusicContext } from '../music/musicContext';
import { useSounds } from '../sound/soundContext';
import { spotActiveUntil } from './spotFocus';

/**
 * The fire crackles while the player points at it, and for a moment after a tap; the music
 * steps back a little meanwhile, so the crackling can be heard.
 */
export function useFireSound(focuses: readonly SpotFocus[]): void {
  const { fire } = useSounds();
  const music = useContext(MusicContext);
  /** Lets the music back up, while the fire crackles. */
  const release = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!fire) return;
    const quiet = () => {
      fire.stop();
      release.current?.();
      release.current = null;
    };
    const until = spotActiveUntil(focuses, 'fire', sceneTime());
    if (until === null) {
      quiet();
      return;
    }
    fire.start();
    release.current ??= music?.duck() ?? null;
    if (until === Infinity) return;
    const timer = window.setTimeout(quiet, Math.max(0, until - sceneTime()) * 1000);
    return () => window.clearTimeout(timer);
  }, [focuses, fire, music]);

  // leaving the salon while the fire crackles
  useEffect(
    () => () => {
      fire?.stop();
      release.current?.();
      release.current = null;
    },
    [fire, music],
  );
}
