import type { CSSProperties } from 'react';
import styles from './BookLight.module.css';

/*
 * Lamplight over the alchemist's book: a warm light that flickers and sways a little, as if from
 * an oil lamp hung above the desk, the corners in shadow, specks of dust drifting in the light,
 * and the gold and glass of the book catching it now and then. Only a picture: it takes no clicks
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

export function BookLight() {
  return (
    <div className={styles.light} aria-hidden="true">
      <div className={styles.glow} />
      <div className={styles.shade} />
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
  );
}

/** The lamp's light on the desk round the book, flickering with it. */
export function DeskGlow() {
  return <div className={styles.desk} aria-hidden="true" />;
}
