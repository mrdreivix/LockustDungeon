import { useEffect, useRef, type MouseEvent, type RefObject } from 'react';

/** When an input event happened: the browser's own time of it, if it is a sane one. */
export function eventTime(event: { readonly timeStamp: number }): number {
  const now = performance.now();
  return event.timeStamp > 0 && Math.abs(now - event.timeStamp) < 1000 ? event.timeStamp : now;
}

/** Whether a key press belongs to another control (the leave button, say) rather than the game's own. */
export function forAnotherControl(target: EventTarget | null, own: HTMLElement | null): boolean {
  return (
    target instanceof HTMLElement &&
    target !== own &&
    target.closest('button, input, select, textarea, a, label') !== null
  );
}

/**
 * Space and Enter anywhere in a room act like its main button, at the moment the key goes down.
 * Gives the button's click handler: a click with no pointer and no key behind it (a screen
 * reader) acts too, while the click a key or a tap still fires afterwards is skipped.
 */
export function useActionKeys(
  act: (at: number) => void,
  own: RefObject<HTMLElement | null>,
): (event: MouseEvent) => void {
  const latest = useRef(act);
  latest.current = act;
  const keys = useRef({ down: false, upAt: -Infinity });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      if (forAnotherControl(event.target, own.current)) return;
      event.preventDefault();
      if (event.repeat) return;
      keys.current.down = true;
      latest.current(eventTime(event));
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      keys.current = { down: false, upAt: performance.now() };
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [own]);
  return (event) => {
    const fromKey = keys.current.down || performance.now() - keys.current.upAt < 80;
    if (event.detail === 0 && !fromKey) latest.current(eventTime(event));
  };
}
