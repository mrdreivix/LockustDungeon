import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { fitScene, type FitMode, type Focus, type Size } from '../render/core/fit';
import { onPictureLoad } from '../render/core/picture';
import type { Scene } from '../render/core/scene';
import { sceneTimeAt } from '../render/core/sceneClock';
import { cx } from './cx';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import styles from './SceneCanvas.module.css';

/** Sharp enough on every screen; more only costs battery. */
const MAX_PIXEL_RATIO = 2;
/** Moment of the animation shown when the player prefers reduced motion. */
const STILL_TIME = 0.6;

export interface SceneCanvasProps<P> {
  readonly scene: Scene<P>;
  readonly sceneProps: P;
  /** Describes the picture for screen readers. */
  readonly label: string;
  readonly fit?: FitMode;
  readonly focus?: Focus;
  /** Ambient animation does not need 60 fps; fewer frames save battery during long sessions. */
  readonly maxFps?: number;
  readonly className?: string;
  /** Overlay aligned with the scene: position children with percentages of the scene size. */
  readonly children?: ReactNode;
}

/** Hosts a canvas `Scene`: sizes it to the element, scales for the screen and runs the animation. */
export function SceneCanvas<P>({
  scene,
  sceneProps,
  label,
  fit = 'cover',
  focus,
  maxFps = 24,
  className,
  children,
}: SceneCanvasProps<P>) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(sceneProps);
  const paintRef = useRef<((t: number) => void) | null>(null);
  const [box, setBox] = useState<Size | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const focusX = focus?.x ?? 0.5;
  const focusY = focus?.y ?? 0.5;

  // The animation loop always reads the latest props without restarting.
  useLayoutEffect(() => {
    propsRef.current = sceneProps;
  });

  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const measure = () =>
      setBox((current) => {
        const width = host.clientWidth;
        const height = host.clientHeight;
        return current?.width === width && current.height === height ? current : { width, height };
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const transform = useMemo(
    () =>
      box && box.width > 0 && box.height > 0
        ? fitScene(scene, box, fit, { x: focusX, y: focusY })
        : null,
    [scene, box, fit, focusX, focusY],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !box || !transform) return;

    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    canvas.width = Math.round(box.width * ratio);
    canvas.height = Math.round(box.height * ratio);
    const scale = ratio * transform.scale;

    const paint = (t: number) => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.setTransform(
        scale,
        0,
        0,
        scale,
        ratio * transform.offsetX,
        ratio * transform.offsetY,
      );
      scene.draw(context, t, propsRef.current);
    };
    paintRef.current = paint;

    if (reducedMotion) {
      paint(STILL_TIME);
      return () => {
        paintRef.current = null;
      };
    }

    const frameInterval = 1000 / maxFps;
    let lastFrame = -Infinity;
    let handle = requestAnimationFrame(function frame(now) {
      handle = requestAnimationFrame(frame);
      if (now - lastFrame < frameInterval - 1) return;
      lastFrame = now;
      paint(sceneTimeAt(now));
    });
    return () => {
      cancelAnimationFrame(handle);
      paintRef.current = null;
    };
  }, [scene, box, transform, reducedMotion, maxFps]);

  // Without animation the picture still has to follow prop changes…
  useEffect(() => {
    if (reducedMotion) paintRef.current?.(STILL_TIME);
  }, [reducedMotion, sceneProps]);

  // …and repaint once a painted background has loaded.
  useEffect(() => {
    if (!reducedMotion) return;
    return onPictureLoad(() => paintRef.current?.(STILL_TIME));
  }, [reducedMotion]);

  return (
    <div ref={hostRef} className={cx(styles.host, className)}>
      <canvas ref={canvasRef} className={styles.canvas} role="img" aria-label={label} />
      {transform && children && (
        <div
          className={styles.overlay}
          style={{
            left: transform.offsetX,
            top: transform.offsetY,
            width: scene.width * transform.scale,
            height: scene.height * transform.scale,
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
