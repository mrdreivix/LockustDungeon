export type Listener = () => void;

/** A minimal observable value — enough for this app, no state library needed. */
export interface Store<T> {
  getState(): T;
  /** Replaces the state with `update(current)`. Listeners run only if the value changed. */
  setState(update: (current: T) => T): void;
  subscribe(listener: Listener): () => void;
}

export function createStore<T>(initialState: T): Store<T> {
  let state = initialState;
  const listeners = new Set<Listener>();

  return {
    getState: () => state,
    setState(update) {
      const next = update(state);
      if (Object.is(next, state)) return;
      state = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
