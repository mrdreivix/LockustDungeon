import type { AudioOutput } from './audioOutput';

/*
 * A short sound that loops while something in a picture is pointed at — the fire crackling.
 * Web Audio loops it without a gap and fades it in and out.
 */

export interface SoundLoop {
  /** Starts playing (fading in), or keeps playing; waits for the first touch if need be. */
  start(): void;
  /** Fades out and stops. */
  stop(): void;
}

export interface SoundLoopOptions {
  /** 0…1 */
  readonly volume: number;
  readonly fadeInSeconds: number;
  readonly fadeOutSeconds: number;
}

interface Voice {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
}

export function createSoundLoop(
  output: AudioOutput,
  src: string,
  { volume, fadeInSeconds, fadeOutSeconds }: SoundLoopOptions,
): SoundLoop {
  output.use(src);
  let voice: Voice | null = null;
  /** Someone wants to hear it (it plays as soon as it can). */
  let wanted = false;
  let silenceTimer: number | undefined;

  const ramp = (gain: GainNode, value: number, seconds: number) => {
    const context = output.context();
    if (!context) return;
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(value, now + seconds);
  };

  const silence = () => {
    if (!voice) return;
    try {
      voice.source.stop();
    } catch {
      // already stopped
    }
    voice.source.disconnect();
    voice.gain.disconnect();
    voice = null;
  };

  const begin = () => {
    const context = output.context();
    const buffer = output.sound(src);
    if (!wanted || !context || !buffer || !output.playing()) return;
    window.clearTimeout(silenceTimer);
    if (!voice) {
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(context.destination);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      // from somewhere inside the loop, so it does not always open with the same crackle
      source.start(0, Math.random() * buffer.duration);
      voice = { source, gain };
    }
    ramp(voice.gain, volume, fadeInSeconds);
  };

  const end = (seconds: number) => {
    if (!voice) return;
    ramp(voice.gain, 0, seconds);
    window.clearTimeout(silenceTimer);
    silenceTimer = window.setTimeout(
      () => {
        if (!wanted || !output.playing()) silence();
      },
      seconds * 1000 + 80,
    );
  };

  output.subscribe(() => {
    if (output.playing()) begin();
    else end(0.05);
  });

  return {
    start() {
      wanted = true;
      begin();
    },
    stop() {
      wanted = false;
      end(fadeOutSeconds);
    },
  };
}
