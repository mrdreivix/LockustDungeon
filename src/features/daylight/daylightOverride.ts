import { useSyncExternalStore } from 'react';

/** For testing: day and night as on the clock, or always day, or always night (house and salon). */
export type DaylightOverride = 'clock' | 'day' | 'night';

const ORDER: readonly DaylightOverride[] = ['clock', 'day', 'night'];

let current: DaylightOverride = 'clock';
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function cycleDaylightOverride(): void {
  current = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length] ?? 'clock';
  listeners.forEach((listener) => listener());
}

export function useDaylightOverride(): DaylightOverride {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => current,
  );
}
