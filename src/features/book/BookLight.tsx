import { useId, type CSSProperties } from 'react';
import styles from './BookLight.module.css';

/*
 * Candlelight over the alchemist's book: the book dim, lit by a candle standing behind its top
 * edge (seen where there is room for it), brightest near the flame and warmer and darker the
 * further from it, flickering and leaning a little; specks of dust drifting in the light, and
 * the gold and glass of the book catching it now and then. Only a picture: it takes no clicks
 * and none of it moves for those who prefer less motion.
 */

/** Gems, gold and glass on the open book's picture (its px), with how big their glint is. */
const GLINTS: readonly (readonly [x: number, y: number, size: number])[] = [
  [30, 29, 1],
  [2453, 29, 1],
  [30, 1443, 0.9],
  [2453, 1443, 0.9],
  [150, 97, 0.75],
  [2332, 95, 0.85],
  [150, 1345, 0.75],
  [2334, 1345, 0.75],
  [1081, 1344, 0.65],
  [1582, 1484, 0.6],
  [1497, 1478, 0.55],
];

const MOTES = 12;

/** A repeatable sequence of numbers in 0…1: the same specks and timings every time. */
function noise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * The light over the book: drawn over its pages, its bookmarks too (directly in the book, so that
 * it is blended with what is under it).
 */
export function BookLight() {
  return (
    <>
      <div className={styles.dim} aria-hidden="true" />
      <div className={styles.warm} aria-hidden="true" />
      <div className={styles.bloom} aria-hidden="true" />
      <div className={styles.sparkle} aria-hidden="true">
        {GLINTS.map(([x, y, size], index) => (
          <span
            key={index}
            className={styles.glint}
            style={
              {
                '--x': x,
                '--y': y,
                '--size': size,
                '--d': `${6 + noise(index) * 7}s`,
                '--delay': `${-noise(index + 40) * 12}s`,
              } as CSSProperties
            }
          />
        ))}
        {Array.from({ length: MOTES }, (_, index) => (
          <span
            key={index}
            className={styles.mote}
            style={
              {
                '--mx': `${22 + noise(index + 7) * 56}%`,
                '--my': `${14 + noise(index + 19) * 58}%`,
                '--ms': `${2 + noise(index + 3) * 2.5}px`,
                '--mo': 0.35 + noise(index + 11) * 0.4,
                '--mdx': `${(noise(index + 23) - 0.5) * 70}px`,
                '--mdy': `${-40 - noise(index + 29) * 60}px`,
                '--md': `${9 + noise(index + 31) * 8}s`,
                '--mdelay': `${-noise(index + 37) * 16}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </>
  );
}

/** The candle, behind the book's top edge: its wax, its flame and the light round it. */
export function Candle() {
  const id = useId();
  const wax = `${id}-wax`;
  const lit = `${id}-lit`;
  return (
    <div className={styles.candle} aria-hidden="true">
      <span className={styles.halo} />
      <svg className={styles.wax} viewBox="0 0 60 120" preserveAspectRatio="none">
        <defs>
          <linearGradient id={wax} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#6b4c2e" />
            <stop offset="0.16" stopColor="#c9a777" />
            <stop offset="0.42" stopColor="#f6e4bf" />
            <stop offset="0.6" stopColor="#efd7a8" />
            <stop offset="0.86" stopColor="#a9834f" />
            <stop offset="1" stopColor="#5a3e24" />
          </linearGradient>
          <linearGradient id={lit} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#ffd88a" stopOpacity="0.75" />
            <stop offset="0.45" stopColor="#ffc56a" stopOpacity="0.12" />
            <stop offset="1" stopColor="#000" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        {/* the wax, its melted top, drips down its sides and the wick */}
        <path d="M8 17 C8 13 18 11 30 11 C42 11 52 13 52 17 V120 H8 Z" fill={`url(#${wax})`} />
        <path d="M8 17 C8 13 18 11 30 11 C42 11 52 13 52 17 V120 H8 Z" fill={`url(#${lit})`} />
        <path
          d="M12 16 C11 27 12 41 14 52 C15 58 20 58 20 51 C20 40 19 27 21 17 Z"
          fill="#f7e8c6"
          stroke="#b48d5a"
          strokeWidth="0.8"
          strokeOpacity="0.6"
        />
        <path
          d="M39 17 C40 24 39 31 41 36 C42 40 46 40 46 35 C46 28 45 22 45 17 Z"
          fill="#f2dfb7"
          stroke="#b48d5a"
          strokeWidth="0.8"
          strokeOpacity="0.6"
        />
        <ellipse cx="30" cy="16" rx="21" ry="5.5" fill="#fff4d8" />
        <ellipse cx="30" cy="16.6" rx="13" ry="3" fill="#ffe1a0" opacity="0.8" />
        <path
          d="M30 16 C30 12 31 9 30 5"
          stroke="#24160c"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      <span className={styles.flame} />
    </div>
  );
}

/** The candle's light on the desk round the book, flickering with it. */
export function DeskGlow() {
  return <div className={styles.desk} aria-hidden="true" />;
}
