import { createContext, useContext, useSyncExternalStore } from 'react';
import type { MusicPlayer } from './musicPlayer';

export const MusicContext = createContext<MusicPlayer | null>(null);

const noSubscription = () => () => {};

export interface MusicView {
  /** False where the app runs without music (tests, previews). */
  readonly available: boolean;
  readonly enabled: boolean;
  /** On, but not playing yet: the browser waits for the page to be touched. */
  readonly waiting: boolean;
  readonly toggle: () => void;
}

/** Whether the background music is on, and the switch. */
export function useMusic(): MusicView {
  const player = useContext(MusicContext);
  const subscribe = player ? player.subscribe : noSubscription;
  const enabled = useSyncExternalStore(subscribe, () => player?.isEnabled() ?? false);
  const waiting = useSyncExternalStore(subscribe, () => player?.isWaiting() ?? false);
  return {
    available: player !== null,
    enabled,
    waiting,
    toggle: () => player?.toggle(),
  };
}
