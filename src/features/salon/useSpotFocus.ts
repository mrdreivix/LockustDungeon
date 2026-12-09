import { useCallback, useEffect, useRef, useState } from 'react';
import { sceneTime } from '../../render/core/sceneClock';
import type { SalonSpot, SpotFocus } from '../../render/scenes/salonSpots';
import { usePrefersReducedMotion } from '../../ui/hooks/usePrefersReducedMotion';
import { pointAt, TAP_SECONDS, tapSpot } from './spotFocus';

export interface SpotFocusControls {
  /** For the scene's props. */
  readonly focuses: readonly SpotFocus[];
  /** The thing under the mouse pointer, if any. */
  readonly pointed: SalonSpot | null;
  /** The mouse pointer moved onto a thing, or off every thing. */
  readonly point: (spot: SalonSpot | null) => void;
  /** A tap or a click on a thing. */
  readonly tap: (spot: SalonSpot) => void;
}

/**
 * What the player points at in the salon. With reduced motion the picture stands still, so
 * a pointed thing simply shows its reaction (`since: -Infinity` reads as "fully there").
 */
export function useSpotFocus(): SpotFocusControls {
  const reducedMotion = usePrefersReducedMotion();
  const [focuses, setFocuses] = useState<readonly SpotFocus[]>([]);
  const [pointed, setPointed] = useState<SalonSpot | null>(null);
  const tapTimer = useRef(0);

  useEffect(() => () => window.clearTimeout(tapTimer.current), []);

  const point = useCallback(
    (spot: SalonSpot | null) => {
      setPointed(spot);
      window.clearTimeout(tapTimer.current);
      if (reducedMotion) {
        setFocuses(spot ? [still(spot)] : []);
        return;
      }
      setFocuses((current) => pointAt(current, spot, sceneTime()));
    },
    [reducedMotion],
  );

  const tap = useCallback(
    (spot: SalonSpot) => {
      if (reducedMotion) {
        setFocuses([still(spot)]);
        window.clearTimeout(tapTimer.current);
        tapTimer.current = window.setTimeout(() => setFocuses([]), TAP_SECONDS * 1000);
        return;
      }
      setFocuses((current) => tapSpot(current, spot, sceneTime()));
    },
    [reducedMotion],
  );

  return { focuses, pointed, point, tap };
}

function still(spot: SalonSpot): SpotFocus {
  return { spot, since: -Infinity, until: null };
}
