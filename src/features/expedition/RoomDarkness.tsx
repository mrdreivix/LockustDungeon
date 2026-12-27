import { useEffect, useRef } from 'react';
import { pool, roomGlow } from '../../domain/expedition/darkRoom';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import type { SceneDark } from './sceneArt';
import styles from './SearchScene.module.css';

/*
 * The darkness over a dark room, and its lamps to light. The darkness is a canvas laid over the
 * room and its things: each lit lamp takes it away in a pool round its flame (spreading out as it
 * catches, then flickering), every lit lamp thins it a little everywhere, and with the last one lit
 * it fades away. An unlit lamp glows faintly, like an ember, so it can be found in the dark. How
 * much light falls where (and so which things can be seen) is domain/expedition/darkRoom.ts; this
 * only draws it.
 */

/** How long a lamp's light takes to spread to its reach once it catches. */
const GROW_MS = 650;
/** The flash of a lamp catching fire. */
const FLASH_MS = 450;
/** How quickly the room's own glow follows the lamps lit (ms to get most of the way). */
const GLOW_EASE_MS = 300;
/** The darkness's colour: a deep blue black. */
const DARK_RGB = '7, 5, 13';
/** At most this many frames a second (a flame's flicker needs no more). */
const FRAME_MS = 1000 / 40;

function percent(value: number): string {
  return `${(value * 100).toFixed(3)}%`;
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t) * (1 - t);
}

/** A soft round patch of darkness, even in the middle (to put a painted flame out). */
function coverAt(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(${DARK_RGB}, 0.86)`);
  gradient.addColorStop(0.55, `rgba(${DARK_RGB}, 0.78)`);
  gradient.addColorStop(1, `rgba(${DARK_RGB}, 0)`);
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** A soft round glow: a colour fading out from the middle. */
function glowAt(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: string,
  alpha: number,
) {
  if (radius < 1 || alpha <= 0) return;
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  gradient.addColorStop(0.45, `rgba(${rgb}, ${alpha * 0.45})`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function RoomDarkness({
  dark,
  litAt,
  onLight,
}: {
  readonly dark: SceneDark;
  /** When each lamp was lit (performance.now()), or null while it is not. */
  readonly litAt: readonly (number | null)[];
  readonly onLight: (lamp: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // the frame loop reads the latest lamps through this, and is woken by a lamp lit
  const lit = useRef(litAt);
  const wake = useRef<() => void>(() => {});
  useEffect(() => {
    lit.current = litAt;
    wake.current();
  }, [litAt]);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fit = () => {
      const box = element.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.max(1, Math.round(box.width * ratio));
      element.height = Math.max(1, Math.round(box.height * ratio));
    };
    fit();

    let frame = 0;
    let running = false;
    let drawn = -Infinity;
    let glow = roomGlow(0, dark.lamps.length);
    let eased = performance.now();
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - drawn < FRAME_MS) return;
      drawn = now;
      const times = lit.current;
      const count = times.filter((at) => at !== null).length;
      // the room's own glow follows the lamps lit, gently
      const target = roomGlow(count, dark.lamps.length);
      glow = still ? target : target + (glow - target) * Math.exp(-(now - eased) / GLOW_EASE_MS);
      eased = now;
      const { width, height } = element;
      context.globalCompositeOperation = 'source-over';
      context.clearRect(0, 0, width, height);
      const veil = dark.depth * (1 - glow);
      if (veil > 0.002) {
        context.fillStyle = `rgba(${DARK_RGB}, ${veil})`;
        context.fillRect(0, 0, width, height);
        // each lit lamp takes the darkness away round its flame, as much as its light gives
        context.globalCompositeOperation = 'destination-out';
        dark.lamps.forEach((lamp, i) => {
          const at = times[i];
          if (at === null || at === undefined) return;
          const grown = still ? 1 : easeOut(Math.min(1, (now - at) / GROW_MS));
          const flicker = still
            ? 1
            : 1 + 0.022 * Math.sin(now / 93 + i * 1.7) + 0.012 * Math.sin(now / 37 + i * 2.9);
          const reach = lamp.reach * width * grown * flicker;
          if (reach < 1) return;
          const x = lamp.x * width;
          const y = lamp.y * height;
          const light = context.createRadialGradient(x, y, 0, x, y, reach);
          for (let step = 0; step <= 10; step += 1) {
            light.addColorStop(step / 10, `rgba(0, 0, 0, ${pool(step / 10)})`);
          }
          context.fillStyle = light;
          context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
        });
        context.globalCompositeOperation = 'source-over';
      }
      // warm light round the flames (gone once the whole room is lit), a flash as one catches,
      // and an ember on each lamp still dark
      let busy = glow < 0.999;
      dark.lamps.forEach((lamp, i) => {
        const at = times[i];
        const x = lamp.x * width;
        const y = lamp.y * height;
        const size = lamp.size * width;
        if (at === null || at === undefined) {
          // the painting has every lamp burning: put this one out, so that it looks dark even
          // where another lamp's light falls on it, and leave an ember to find it by
          coverAt(context, x, y, Math.max(size * 0.62, 9));
          const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 480 + i * 1.3);
          glowAt(context, x, y, Math.max(size * 0.32, 6), '255, 186, 100', 0.2 + 0.22 * beat);
          return;
        }
        const since = now - at;
        const grown = still ? 1 : easeOut(Math.min(1, since / GROW_MS));
        const breath = still ? 1 : 1 + 0.06 * Math.sin(now / 71 + i * 2.3);
        glowAt(
          context,
          x,
          y,
          lamp.reach * width * 0.5 * grown,
          '255, 168, 82',
          0.16 * breath * (1 - glow),
        );
        if (since < FLASH_MS && !still) {
          busy = true;
          glowAt(context, x, y, size * 1.6, '255, 232, 170', 0.75 * (1 - since / FLASH_MS));
        }
      });
      // the whole room lit: nothing left to draw; without motion, nothing moves till a lamp is lit
      if (!busy) context.clearRect(0, 0, width, height);
      if (!busy || still) {
        cancelAnimationFrame(frame);
        running = false;
      }
    };
    wake.current = () => {
      if (running) return;
      running = true;
      drawn = -Infinity;
      eased = performance.now();
      frame = requestAnimationFrame(draw);
    };
    // a new size clears the canvas: draw it again
    const resizing = new ResizeObserver(() => {
      fit();
      wake.current();
    });
    resizing.observe(element);
    wake.current();
    return () => {
      cancelAnimationFrame(frame);
      resizing.disconnect();
      wake.current = () => {};
    };
  }, [dark]);

  return (
    <>
      <canvas ref={canvas} className={styles.darkness} aria-hidden="true" />
      {dark.lamps.map((lamp, i) => {
        const burning = litAt[i] !== null && litAt[i] !== undefined;
        const name = pl.lab.scene.lamps[lamp.id];
        return (
          <button
            key={i}
            type="button"
            className={cx(styles.lamp, burning && styles.lampLit)}
            style={{ left: percent(lamp.x), top: percent(lamp.y), width: percent(lamp.size) }}
            aria-label={burning ? pl.lab.scene.lampLit(name) : pl.lab.scene.lampOff(name)}
            aria-disabled={burning}
            onClick={() => {
              if (!burning) onLight(i);
            }}
          />
        );
      })}
    </>
  );
}
