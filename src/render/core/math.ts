export const TAU = Math.PI * 2;

export function clamp(value: number, min = 0, max = 1): number {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Where `t` lies inside [a, b], as 0…1. */
export function progress(t: number, a: number, b: number): number {
  return clamp((t - a) / (b - a));
}

/** A soft 0 → 1 → 0 hump inside [a, b]; zero outside. */
export function bump(t: number, a: number, b: number): number {
  const p = progress(t, a, b);
  return p <= 0 || p >= 1 ? 0 : Math.sin(Math.PI * p);
}

/** Deterministic pseudo-random value in [0, 1): scenery looks random but never jumps between frames. */
export function hash01(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function hashRange(seed: number, min: number, max: number): number {
  return min + (max - min) * hash01(seed);
}

/** Ambient motion repeats every LOOP seconds: alive, but calm. */
export const LOOP = 2;

/** Sine wave in −1…1 with `cycles` repetitions per loop. */
export function wave(t: number, cycles = 1, phase = 0): number {
  return Math.sin((TAU * cycles * t) / LOOP + phase);
}

/** Saw-tooth 0…1 through the loop — for particles that rise and fade. */
export function loopPhase(t: number, speed = 1, offset = 0): number {
  const value = (t / LOOP) * speed + offset;
  return value - Math.floor(value);
}

// ----- easing: 0…1 in, 0…1 out -----

/** Slow at both ends (Hermite smoothstep); takes any input and clamps it to 0…1 first. */
export function smoothstep(x: number): number {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
}

/** Fast at first, slowing to a stop. */
export function easeOut(x: number): number {
  return 1 - (1 - x) * (1 - x);
}

/** Speeding up, then slowing down. */
export function easeInOut(x: number): number {
  return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x);
}

/** Overshoots a little and settles: for things that pop. */
export function backOut(x: number): number {
  const c = 1.70158;
  const k = x - 1;
  return 1 + (c + 1) * k * k * k + c * k * k;
}
