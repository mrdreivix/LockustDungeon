import { useRef, type PointerEvent } from 'react';

/** A finger (or the mouse) has to travel this far sideways for a swipe. */
const SWIPE_PX = 46;
/** How long after a swipe the click it ends with still counts as part of it. */
const CLICK_AFTER_MS = 350;

export interface Swipe {
  /** Pointer handlers for the element that can be swiped. */
  readonly handlers: {
    readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
    readonly onPointerUp: (event: PointerEvent<HTMLElement>) => void;
    readonly onPointerCancel: () => void;
  };
  /**
   * Whether a swipe has just ended: the click it ends with is then no tap on whatever lies under
   * the finger. Asking clears it.
   */
  readonly consumeSwipe: () => boolean;
}

/**
 * Sideways swipes (clearly more sideways than up or down): `onSwipe(1)` for a swipe to the left
 * (onwards), `onSwipe(-1)` for one to the right (back). Only the main mouse button swipes.
 */
export function useSwipe(onSwipe: (direction: 1 | -1) => void): Swipe {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const swiped = useRef(false);
  return {
    handlers: {
      onPointerDown(event) {
        swiped.current = false;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        start.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
      },
      onPointerUp(event) {
        const from = start.current;
        start.current = null;
        if (!from || from.id !== event.pointerId) return;
        const dx = event.clientX - from.x;
        const dy = event.clientY - from.y;
        if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < 1.4 * Math.abs(dy)) return;
        swiped.current = true;
        window.setTimeout(() => (swiped.current = false), CLICK_AFTER_MS);
        onSwipe(dx < 0 ? 1 : -1);
      },
      onPointerCancel() {
        start.current = null;
      },
    },
    consumeSwipe() {
      const was = swiped.current;
      swiped.current = false;
      return was;
    },
  };
}
