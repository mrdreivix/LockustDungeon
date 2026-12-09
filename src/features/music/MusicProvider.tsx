import { useEffect, type ReactNode } from 'react';
import { MusicContext } from './musicContext';
import type { MusicPlayer } from './musicPlayer';

/** Makes the music player available to the app and lets it listen for the first touch. */
export function MusicProvider({
  player,
  children,
}: {
  readonly player: MusicPlayer;
  readonly children: ReactNode;
}) {
  useEffect(() => player.attach(), [player]);
  return <MusicContext value={player}>{children}</MusicContext>;
}
