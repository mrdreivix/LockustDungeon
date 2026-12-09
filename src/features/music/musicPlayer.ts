import type { KeyValueStorage } from '../../state/storage';
import { readMusicEnabled, writeMusicEnabled } from './musicSetting';

/*
 * Background music. When it is on, the file starts loading as soon as the game opens and the
 * music tries to play straight away; most browsers allow sound only after the player has
 * touched the page, so where that is refused it starts with the very first press, tap or key
 * press anywhere — the music button included — and every later touch tries again while it is
 * still silent. It fades in, loops, fades out and pauses while the page is hidden, and comes
 * back when it is shown again. The on/off choice is remembered.
 */

/** How loud the music plays under the game (0…1). */
const VOLUME = 0.4;
const FADE_IN_SECONDS = 1.2;
const FADE_OUT_SECONDS = 0.6;
/** While another sound is to be heard (the fire crackling), the music steps back to this part. */
const DUCKED = 0.45;
const DUCK_SECONDS = 0.35;
const UNDUCK_SECONDS = 1.2;
/** Marks the on/off button: it decides itself what its click does. */
export const MUSIC_TOGGLE_ATTRIBUTE = 'data-music-toggle';

export interface MusicPlayer {
  /** Whether the player wants music. */
  isEnabled(): boolean;
  /** The music is on but not playing yet: the browser waits for the page to be touched. */
  isWaiting(): boolean;
  setEnabled(enabled: boolean): void;
  /**
   * The music button: on → off, off → on; but music that is on and still waiting to be allowed
   * starts playing instead (the press is the touch it was waiting for).
   */
  toggle(): void;
  subscribe(listener: () => void): () => void;
  /** Starts loading and listening for touches and for the page being hidden; returns the undo. */
  attach(): () => void;
  /**
   * Steps the music back a little while something else is to be heard (the fire crackling);
   * call the returned function when it is over. Several may ask at once.
   */
  duck(): () => void;
}

type AudioContextClass = typeof AudioContext;

export function createMusicPlayer(src: string, storage: KeyValueStorage): MusicPlayer {
  let enabled = readMusicEnabled(storage);
  const listeners = new Set<() => void>();
  let audio: HTMLAudioElement | null = null;
  /** Web Audio route for smooth fades (iOS ignores an element's volume); made in a touch. */
  let context: AudioContext | null = null;
  let gain: GainNode | null = null;
  let pauseTimer: number | undefined;
  let fadeTimer: number | undefined;
  /** How many sounds are asking the music to step back now. */
  let ducks = 0;
  const level = () => (ducks > 0 ? VOLUME * DUCKED : VOLUME);
  const notify = () => listeners.forEach((listener) => listener());

  /** The audio element; made (and the file loading) as soon as the music is on. */
  const element = (): HTMLAudioElement => {
    if (audio) return audio;
    const made = new Audio(src);
    made.loop = true;
    made.preload = 'auto';
    made.volume = 0;
    made.addEventListener('playing', notify);
    made.addEventListener('pause', notify);
    audio = made;
    return made;
  };

  /** Routes the music through Web Audio, in a touch (a context made earlier would be refused). */
  const route = (): void => {
    if (context || !audio || !audio.paused) return; // music already playing keeps its way
    try {
      const Context: AudioContextClass | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioContextClass }).webkitAudioContext;
      if (!Context) return;
      context = new Context();
      gain = context.createGain();
      gain.gain.value = 0;
      context.createMediaElementSource(audio).connect(gain).connect(context.destination);
      audio.volume = 1;
    } catch {
      context = null;
      gain = null;
    }
  };

  const fadeTo = (value: number, seconds: number): void => {
    window.clearInterval(fadeTimer);
    if (context && gain) {
      const now = context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(value, now + seconds);
      return;
    }
    const target = audio;
    if (!target) return;
    const from = target.volume;
    const started = performance.now();
    fadeTimer = window.setInterval(() => {
      const u = Math.min(1, (performance.now() - started) / (seconds * 1000));
      target.volume = Math.max(0, Math.min(1, from + (value - from) * u));
      if (u >= 1) window.clearInterval(fadeTimer);
    }, 30);
  };

  /** Plays (fading in) if the music is on and the page is shown; `touch`: called in a touch. */
  const play = (touch: boolean): void => {
    if (!enabled || document.hidden) return;
    const music = element();
    if (touch) route();
    window.clearTimeout(pauseTimer);
    if (context && context.state !== 'running') context.resume().catch(() => {});
    music
      .play()
      .then(() => fadeTo(level(), FADE_IN_SECONDS))
      .catch(() => {
        // refused: no touch yet (or the device is busy) — the next touch tries again
        notify();
      });
  };

  /** Music that is on and should be heard, but is not. */
  const silent = (): boolean =>
    enabled &&
    !document.hidden &&
    (!audio || audio.paused || (context !== null && context.state !== 'running'));

  const pause = (): void => {
    if (!audio || audio.paused) return;
    fadeTo(0, FADE_OUT_SECONDS);
    window.clearTimeout(pauseTimer);
    const music = audio;
    pauseTimer = window.setTimeout(() => music.pause(), FADE_OUT_SECONDS * 1000 + 50);
  };

  const setEnabled = (next: boolean) => {
    if (next === enabled) return;
    enabled = next;
    writeMusicEnabled(storage, next);
    // the button that turns it on is a touch: it may play right away
    if (next) play(true);
    else pause();
    notify();
  };

  return {
    isEnabled: () => enabled,
    isWaiting: () => silent(),
    setEnabled,
    toggle() {
      if (silent()) play(true);
      else setEnabled(!enabled);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    duck() {
      ducks += 1;
      if (ducks === 1 && audio && !audio.paused) fadeTo(level(), DUCK_SECONDS);
      let released = false;
      return () => {
        if (released) return;
        released = true;
        ducks -= 1;
        if (ducks === 0 && audio && !audio.paused) fadeTo(level(), UNDUCK_SECONDS);
      };
    },
    attach() {
      const onTouch = (event: Event) => {
        // a mouse press already counts as a touch; a finger only once it is lifted
        if (event.type === 'pointerdown' && (event as PointerEvent).pointerType !== 'mouse') return;
        const target = event.target;
        if (target instanceof Element && target.closest(`[${MUSIC_TOGGLE_ATTRIBUTE}]`)) return;
        if (silent()) play(true);
      };
      const onVisibility = () => {
        if (document.hidden) pause();
        else play(false);
      };
      const touches = ['pointerdown', 'touchend', 'click', 'keydown'] as const;
      touches.forEach((type) => window.addEventListener(type, onTouch, true));
      document.addEventListener('visibilitychange', onVisibility);
      if (enabled) {
        element(); // start loading now, so it can start the moment it is allowed
        // a press while the game was still loading counts too
        const touched = (navigator as { userActivation?: { hasBeenActive: boolean } })
          .userActivation?.hasBeenActive;
        play(touched === true);
      }
      return () => {
        touches.forEach((type) => window.removeEventListener(type, onTouch, true));
        document.removeEventListener('visibilitychange', onVisibility);
        pause();
      };
    },
  };
}
