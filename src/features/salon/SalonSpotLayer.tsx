import { useRef, type MouseEvent } from 'react';
import { SALON_HEIGHT, SALON_WIDTH } from '../../render/scenes/salon';
import { salonSpotAt, type SalonSpot } from '../../render/scenes/salonSpots';
import { cx } from '../../ui/cx';
import styles from './SalonSpotLayer.module.css';
import type { SpotFocusControls } from './useSpotFocus';

type SalonSpotLayerProps = Pick<SpotFocusControls, 'pointed' | 'point' | 'tap'> & {
  /** Pufek studies at the desk (not in the armchair). */
  readonly atDesk: boolean;
};

/**
 * An invisible layer over the salon picture: things react when the mouse pointer is over them,
 * or when they are tapped. Purely for fun, so screen readers skip it.
 */
export function SalonSpotLayer({ pointed, point, tap, atDesk }: SalonSpotLayerProps) {
  const current = useRef<SalonSpot | null>(null);

  const moveTo = (spot: SalonSpot | null) => {
    if (current.current === spot) return;
    current.current = spot;
    point(spot);
  };

  return (
    <div
      className={cx(styles.layer, pointed && styles.pointing)}
      aria-hidden="true"
      onPointerMove={(event) => {
        if (event.pointerType === 'mouse') moveTo(spotUnder(event, atDesk));
      }}
      onPointerLeave={() => moveTo(null)}
      onClick={(event) => {
        const spot = spotUnder(event, atDesk);
        if (spot) tap(spot);
      }}
    />
  );
}

/** The thing under the pointer: the layer covers the whole scene, so its box is the scene's. */
function spotUnder(event: MouseEvent<HTMLDivElement>, atDesk: boolean): SalonSpot | null {
  const box = event.currentTarget.getBoundingClientRect();
  if (box.width <= 0 || box.height <= 0) return null;
  return salonSpotAt(
    [
      ((event.clientX - box.left) / box.width) * SALON_WIDTH,
      ((event.clientY - box.top) / box.height) * SALON_HEIGHT,
    ],
    atDesk,
  );
}
