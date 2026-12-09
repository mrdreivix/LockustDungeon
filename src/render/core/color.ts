import { clamp, lerp } from './math';

type Rgb = readonly [number, number, number];

const cache = new Map<string, Rgb>();

export function hexToRgb(hex: string): Rgb {
  const cached = cache.get(hex);
  if (cached) return cached;
  let digits = hex.replace('#', '');
  if (digits.length === 3) digits = [...digits].map((d) => d + d).join('');
  const n = Number.parseInt(digits, 16);
  const rgb: Rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  cache.set(hex, rgb);
  return rgb;
}

export function rgba(hex: string, alpha = 1): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Blends two hex colours; `t = 0` gives `a`, `t = 1` gives `b`. */
export function mix(a: string, b: string, t: number): string {
  const from = hexToRgb(a);
  const to = hexToRgb(b);
  const k = clamp(t);
  return (
    '#' +
    from
      .map((channel, i) =>
        Math.round(lerp(channel, to[i] ?? channel, k))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
