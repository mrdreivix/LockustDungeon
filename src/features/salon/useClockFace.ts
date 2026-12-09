import { useEffect, useState } from 'react';
import { clockFaceAt, SECOND, type ClockFace } from '../../domain/time';
import { useClock } from '../../state/react/gameContext';

/** The local time for the salon's wall clock, refreshed on every full second (it ticks). */
export function useClockFace(): ClockFace {
  const clock = useClock();
  const [face, setFace] = useState(() => clockFaceAt(clock.now()));

  useEffect(() => {
    let timer = 0;
    const tick = () => {
      const now = clock.now();
      setFace(clockFaceAt(now));
      timer = window.setTimeout(tick, SECOND - (now % SECOND) + 5);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [clock]);

  return face;
}
