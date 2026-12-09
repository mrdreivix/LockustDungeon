import type { AudioOutput } from './audioOutput';

/*
 * Short sounds cut out of one file — the mouse's squeaks. Each time one of them plays, another
 * one than the time before where there are several.
 */

/** Where one sound lies in the file (seconds). */
export interface SoundCut {
  readonly start: number;
  readonly duration: number;
}

export interface SoundShots {
  /** Plays one of the sounds; `pan` −1 (left) … 1 (right). */
  play(pan?: number): void;
}

/** A sound asked for in the very first touch waits this long for its file to arrive. */
const WAIT_FOR_FILE_MS = 900;

export function createSoundShots(
  output: AudioOutput,
  src: string,
  cuts: readonly SoundCut[],
  { volume }: { readonly volume: number },
): SoundShots {
  output.use(src);
  let last = -1;
  let waiting: { readonly pan: number; readonly since: number } | null = null;

  const shoot = (pan: number): boolean => {
    const context = output.context();
    const buffer = output.sound(src);
    if (!context || !buffer || !output.playing() || cuts.length === 0) return false;
    let index = Math.floor(Math.random() * cuts.length);
    if (cuts.length > 1 && index === last) index = (index + 1) % cuts.length;
    last = index;
    const cut = cuts[index]!;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    gain.gain.value = volume;
    const nodes: AudioNode[] = [source, gain];
    if (typeof context.createStereoPanner === 'function') {
      const panner = context.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      source.connect(panner).connect(gain);
      nodes.push(panner);
    } else {
      source.connect(gain);
    }
    gain.connect(context.destination);
    source.onended = () => nodes.forEach((node) => node.disconnect());
    source.start(0, cut.start, cut.duration);
    return true;
  };

  output.subscribe(() => {
    if (!waiting) return;
    const { pan, since } = waiting;
    if (performance.now() - since > WAIT_FOR_FILE_MS) waiting = null;
    else if (shoot(pan)) waiting = null;
  });

  return {
    play(pan = 0) {
      waiting = shoot(pan) ? null : { pan, since: performance.now() };
    },
  };
}
