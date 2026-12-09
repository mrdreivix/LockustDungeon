import type { ReactNode } from 'react';
import type { Focus } from '../render/core/fit';
import type { Scene } from '../render/core/scene';
import { cx } from './cx';
import { SceneCanvas } from './SceneCanvas';
import styles from './SceneScreen.module.css';

interface SceneScreenProps<P> {
  readonly scene: Scene<P>;
  readonly sceneProps: P;
  readonly label: string;
  readonly focus?: Focus;
  /** Elements laid over the picture, e.g. tappable spots — place them with `overlayRect`. */
  readonly overlay?: ReactNode;
  /** Content of the cream panel that slides over the bottom of the picture. */
  readonly children: ReactNode;
  /**
   * The picture keeps one size whatever the panel holds (it depends only on the screen, and
   * the column scrolls without a scrollbar that would narrow it): for a room whose panel
   * changes, like the salon's when a study session starts.
   */
  readonly steady?: boolean;
}

/** The layout every room shares: an animated picture on top, a panel with actions below. */
export function SceneScreen<P>({
  scene,
  sceneProps,
  label,
  focus,
  overlay,
  children,
  steady = false,
}: SceneScreenProps<P>) {
  return (
    <div className={cx(styles.screen, steady && styles.steadyScreen)}>
      <SceneCanvas
        className={cx(styles.scene, steady && styles.steady)}
        scene={scene}
        sceneProps={sceneProps}
        label={label}
        fit="cover"
        focus={focus}
      >
        {overlay}
      </SceneCanvas>
      <section className={cx(styles.panel, steady && styles.steadyPanel)}>{children}</section>
    </div>
  );
}
