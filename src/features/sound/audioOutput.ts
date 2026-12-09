/*
 * The one audio output the game's sounds share (the music has its own player). Browsers let a
 * page make sound only after the player has touched it, so the output switches on — and the
 * sound files are fetched — at the first tap or key press anywhere; until then sounds stay
 * silent. While the page is hidden, nothing plays.
 */

export interface AudioOutput {
  /** The audio context, once the page has been touched; `null` before. */
  context(): AudioContext | null;
  /** Whether sound can be heard now: the context runs and the page is shown. */
  playing(): boolean;
  /** A sound file, decoded; `null` until it has been fetched (which starts at the first touch). */
  sound(src: string): AudioBuffer | null;
  /** Asks for a sound file to be fetched as soon as the page has been touched. */
  use(src: string): void;
  /** Called whenever sound may have become possible or impossible (a file loaded, the page hid). */
  subscribe(listener: () => void): () => void;
  /** Starts listening for touches and for the page being hidden; returns the undo. */
  attach(): () => void;
}

type AudioContextClass = typeof AudioContext;

export function createAudioOutput(): AudioOutput {
  let context: AudioContext | null = null;
  const sources = new Set<string>();
  const sounds = new Map<string, AudioBuffer>();
  const loading = new Set<string>();
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  const load = (src: string) => {
    const audio = context;
    if (!audio || sounds.has(src) || loading.has(src)) return;
    loading.add(src);
    fetch(src)
      .then((response) => response.arrayBuffer())
      .then((data) => audio.decodeAudioData(data))
      .then((decoded) => {
        sounds.set(src, decoded);
        notify();
      })
      .catch(() => {
        // the next touch tries again
      })
      .finally(() => loading.delete(src));
  };

  /** Called in a touch: the browser now lets the page make sound. */
  const unlock = () => {
    if (!context) {
      const Context: AudioContextClass | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioContextClass }).webkitAudioContext;
      if (!Context) return;
      try {
        context = new Context();
      } catch {
        return;
      }
    }
    if (context.state !== 'running') context.resume().then(notify, () => {});
    sources.forEach(load);
  };

  return {
    context: () => context,
    playing: () => context !== null && context.state === 'running' && !document.hidden,
    sound: (src) => sounds.get(src) ?? null,
    use(src) {
      sources.add(src);
      load(src);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    attach() {
      const onTouch = (event: Event) => {
        // a mouse press already counts as a touch; a finger only once it is lifted
        if (event.type === 'pointerdown' && (event as PointerEvent).pointerType !== 'mouse') return;
        unlock();
      };
      const touches = ['pointerdown', 'touchend', 'click', 'keydown'] as const;
      touches.forEach((type) => window.addEventListener(type, onTouch, true));
      document.addEventListener('visibilitychange', notify);
      return () => {
        touches.forEach((type) => window.removeEventListener(type, onTouch, true));
        document.removeEventListener('visibilitychange', notify);
      };
    },
  };
}
