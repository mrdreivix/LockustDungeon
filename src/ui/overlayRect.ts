import type { CSSProperties } from 'react';
import type { Size } from '../render/core/fit';
import type { Rect } from '../render/core/scene';

/** Positions an overlay element (a child of `SceneCanvas`) over a part of the scene. */
export function overlayRect(rect: Rect, scene: Size): CSSProperties {
  return {
    left: `${(rect.x / scene.width) * 100}%`,
    top: `${(rect.y / scene.height) * 100}%`,
    width: `${(rect.width / scene.width) * 100}%`,
    height: `${(rect.height / scene.height) * 100}%`,
  };
}
