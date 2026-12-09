import { useEffect, useState } from 'react';
import { daylight } from '../../domain/daylight';
import { MINUTE } from '../../domain/time';
import { useClock } from '../../state/react/gameContext';
import { useDaylightOverride } from './daylightOverride';

/** How light it is outside right now: 0 at night … 1 in daytime. Checked every minute. */
export function useDaylight(): number {
  const clock = useClock();
  const override = useDaylightOverride();
  const [light, setLight] = useState(() => daylight(clock.now()));

  useEffect(() => {
    const update = () => setLight(daylight(clock.now()));
    update();
    const timer = window.setInterval(update, MINUTE);
    return () => window.clearInterval(timer);
  }, [clock]);

  if (override === 'day') return 1;
  if (override === 'night') return 0;
  return light;
}
