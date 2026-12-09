export interface Size {
  readonly width: number;
  readonly height: number;
}

/** `cover` fills the box (cropping), `contain` shows the whole scene (letterboxing). */
export type FitMode = 'cover' | 'contain';

/** A point in 0…1 coordinates of the scene; `{ x: 0.5, y: 1 }` keeps the bottom in view. */
export interface Focus {
  readonly x: number;
  readonly y: number;
}

export interface FitTransform {
  readonly scale: number;
  /** Position of the scene's top-left corner inside the box, in CSS pixels. */
  readonly offsetX: number;
  readonly offsetY: number;
}

const CENTER: Focus = { x: 0.5, y: 0.5 };

/** How to scale and place a scene inside a box on screen. */
export function fitScene(
  scene: Size,
  box: Size,
  mode: FitMode,
  focus: Focus = CENTER,
): FitTransform {
  const scaleX = box.width / scene.width;
  const scaleY = box.height / scene.height;
  const scale = mode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY);
  // `+ 0` turns a possible -0 into 0.
  const free = (boxSize: number, sceneSize: number, f: number) =>
    (boxSize - sceneSize * scale) * (mode === 'cover' ? f : 0.5) + 0;
  return {
    scale,
    offsetX: free(box.width, scene.width, focus.x),
    offsetY: free(box.height, scene.height, focus.y),
  };
}
