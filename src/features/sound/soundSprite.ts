import type { AudioOutput } from './audioOutput';

/*
 * Many short sounds kept one after another in one file (a "sound sheet"), each played by its
 * name: once, or looping for as long as it is wanted. Loops in the sheet are made to run
 * seamlessly.
 */

/** Where one sound lies in the file (seconds). */
export interface SpriteCut {
  readonly start: number;
  readonly duration: number;
  /** Made to loop. */
  readonly loop?: boolean;
}

export interface SpriteSound {
  /** −1 (left) … 1 (right). */
  readonly pan?: number;
  /** 0…1 */
  readonly volume?: number;
  /** Playback speed: above 1 higher and shorter, below 1 lower and longer. */
  readonly rate?: number;
}

export interface SpriteLoop {
  /** Fades out and stops. */
  stop(fadeOutSeconds?: number): void;
}

export interface SoundSprite<Name extends string> {
  /** Plays a sound once (as soon as it can, if asked for in the very first touch). */
  play(name: Name, sound?: SpriteSound): void;
  /** Starts a sound looping from `offset` seconds into it, until it is stopped. */
  loop(
    name: Name,
    sound?: SpriteSound & { readonly offset?: number; readonly fadeInSeconds?: number },
  ): SpriteLoop;
}

/** A sound asked for in the very first touch waits this long for its file to arrive. */
const WAIT_FOR_FILE_MS = 900;

interface Voice {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly nodes: readonly AudioNode[];
}

export function createSoundSprite<Name extends string>(
  output: AudioOutput,
  src: string,
  cuts: Readonly<Record<Name, SpriteCut>>,
): SoundSprite<Name> {
  output.use(src);
  let waiting: { readonly name: Name; readonly sound: SpriteSound; readonly since: number } | null =
    null;

  /** Source → (panner) → gain → speakers; returns the nodes to let go of afterwards. */
  const wire = (
    context: AudioContext,
    source: AudioBufferSourceNode,
    { pan = 0, volume = 1 }: SpriteSound,
  ): { readonly gain: GainNode; readonly nodes: readonly AudioNode[] } => {
    const gain = context.createGain();
    gain.gain.value = volume;
    const nodes: AudioNode[] = [source, gain];
    if (pan !== 0 && typeof context.createStereoPanner === 'function') {
      const panner = context.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      source.connect(panner).connect(gain);
      nodes.push(panner);
    } else {
      source.connect(gain);
    }
    gain.connect(context.destination);
    return { gain, nodes };
  };

  const shoot = (name: Name, sound: SpriteSound): boolean => {
    const context = output.context();
    const buffer = output.sound(src);
    if (!context || !buffer || !output.playing()) return false;
    const cut = cuts[name];
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = sound.rate ?? 1;
    const { nodes } = wire(context, source, sound);
    source.onended = () => nodes.forEach((node) => node.disconnect());
    source.start(0, cut.start, cut.duration);
    return true;
  };

  output.subscribe(() => {
    if (!waiting) return;
    const { name, sound, since } = waiting;
    if (performance.now() - since > WAIT_FOR_FILE_MS) waiting = null;
    else if (shoot(name, sound)) waiting = null;
  });

  return {
    play(name, sound = {}) {
      waiting = shoot(name, sound) ? null : { name, sound, since: performance.now() };
    },

    loop(name, sound = {}) {
      const cut = cuts[name];
      const volume = sound.volume ?? 1;
      let voice: Voice | null = null;
      let stopped = false;

      const silence = () => {
        if (!voice) return;
        try {
          voice.source.stop();
        } catch {
          // already stopped
        }
        voice.nodes.forEach((node) => node.disconnect());
        voice = null;
      };

      const begin = () => {
        const context = output.context();
        const buffer = output.sound(src);
        if (stopped || voice || !context || !buffer || !output.playing()) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.loopStart = cut.start;
        source.loopEnd = cut.start + cut.duration;
        source.playbackRate.value = sound.rate ?? 1;
        const wired = wire(context, source, { ...sound, volume: 0 });
        const now = context.currentTime;
        wired.gain.gain.setValueAtTime(0, now);
        wired.gain.gain.linearRampToValueAtTime(volume, now + (sound.fadeInSeconds ?? 0.3));
        const offset = (((sound.offset ?? 0) % cut.duration) + cut.duration) % cut.duration;
        source.start(0, cut.start + offset);
        voice = { source, gain: wired.gain, nodes: wired.nodes };
      };

      const unsubscribe = output.subscribe(() => {
        if (output.playing()) begin();
        else silence();
      });
      begin();

      return {
        stop(fadeOutSeconds = 0.5) {
          if (stopped) return;
          stopped = true;
          unsubscribe();
          const context = output.context();
          if (!voice || !context) {
            silence();
            return;
          }
          const gain = voice.gain.gain;
          const now = context.currentTime;
          gain.cancelScheduledValues(now);
          gain.setValueAtTime(gain.value, now);
          gain.linearRampToValueAtTime(0, now + fadeOutSeconds);
          window.setTimeout(silence, fadeOutSeconds * 1000 + 80);
        },
      };
    },
  };
}
