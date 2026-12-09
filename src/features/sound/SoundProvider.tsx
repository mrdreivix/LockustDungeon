import { useEffect, type ReactNode } from 'react';
import { SoundContext, type GameSounds } from './soundContext';

/** Makes the game's sounds available and lets them listen for the first touch. */
export function SoundProvider({
  sounds,
  children,
}: {
  readonly sounds: GameSounds;
  readonly children: ReactNode;
}) {
  useEffect(() => sounds.output?.attach(), [sounds]);
  return <SoundContext value={sounds}>{children}</SoundContext>;
}
