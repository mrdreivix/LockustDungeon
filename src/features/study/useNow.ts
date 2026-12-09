import { useEffect, useState } from 'react';
import type { Clock, EpochMs } from '../../domain/time';

/**
 * The current time, refreshed a few times per second while `active`.
 * Only the display ticks — the stopwatch itself is stored as timestamps.
 */
export function useNow(clock: Clock, active: boolean, intervalMs = 250): EpochMs {
  const [now, setNow] = useState(() => clock.now());

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(clock.now()), intervalMs);
    return () => clearInterval(timer);
  }, [clock, active, intervalMs]);

  return now;
}
