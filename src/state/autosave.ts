import type { GameState } from './gameState';
import type { Persistence } from './persistence';
import type { Store } from './store';

const SAVE_DELAY_MS = 400;

/**
 * Saves the game shortly after every change and immediately when the page is
 * hidden or closed. Also follows saves made in other tabs, so two open tabs do
 * not overwrite each other's progress. Returns a function that stops it all.
 */
export function startAutosave(store: Store<GameState>, persistence: Persistence): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const flush = () => {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    persistence.save(store.getState());
  };

  const unsubscribe = store.subscribe(() => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      persistence.save(store.getState());
    }, SAVE_DELAY_MS);
  });

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') flush();
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key !== persistence.key) return;
    const next = persistence.adopt(event.newValue);
    if (next) store.setState(() => next);
  };

  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('storage', onStorage);

  return () => {
    flush();
    unsubscribe();
    window.removeEventListener('pagehide', flush);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('storage', onStorage);
  };
}
