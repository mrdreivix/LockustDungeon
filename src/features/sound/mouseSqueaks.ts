import type { SoundCut } from './soundShots';

/**
 * Where the squeaks lie in `assets/sounds/mouse-squeaks.wav` (seconds): "pip", "pi-pip", "piii?",
 * a giggle "pi-pi-pi", "iik" and "pi-piii".
 */
export const MOUSE_SQUEAKS: readonly SoundCut[] = [
  { start: 0.0, duration: 0.1678 },
  { start: 0.2878, duration: 0.2913 },
  { start: 0.6991, duration: 0.3053 },
  { start: 1.1244, duration: 0.3529 },
  { start: 1.5973, duration: 0.2028 },
  { start: 1.9201, duration: 0.374 },
];
