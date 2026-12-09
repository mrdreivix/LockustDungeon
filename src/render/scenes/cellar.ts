import cellarPaintingUrl from '../../assets/rooms/cellar.webp';
import { bump, hash01, hashRange, loopPhase, TAU, wave } from '../core/math';
import { addGlow, dot, sparkle, vignette, type Ctx, type Point } from '../core/paint';
import { picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import { drawPufek } from '../creature/paintedPufek';
import { blink, drawStandIn, ROOM_HEIGHT, ROOM_WIDTH, type RoomSceneProps } from './common';

/*
 * The cellar is a painted picture (1 scene unit = 2 px of the 1560 × 1920 image).
 * Drawn on top, at places measured on the painting: the glowing passage down to the
 * dungeons, crystals, the lantern, glittering treasure and Pufek ready for an expedition.
 * The passage can be tapped (it leads to the dungeons); pointed at, it glows brighter.
 */

export interface CellarSceneProps extends RoomSceneProps {
  /** The way down is pointed at. */
  readonly highlight?: boolean;
}

/** The open door and the arch over the stairs — also the tappable way to the dungeons. */
export const CELLAR_DOOR: Rect = { x: 214, y: 232, width: 300, height: 455 };

/**
 * The tag of the way down hangs in the purple light of the passage, above Pufek's hat
 * (fractions of the door's box). At the bottom of the box it would cover Pufek's face, and
 * any higher it would slip under the top bar on short phones.
 */
export const CELLAR_DOOR_TAG: readonly [number, number] = [0.6, 0.52];

export const cellarScene: Scene<CellarSceneProps> = {
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
  draw: drawCellar,
};

const painting = picture(cellarPaintingUrl);

/** The open doorway to the dungeon stairs: an arch over a rectangle. */
const PASSAGE = { x: 309, width: 168, archY: 370, bottom: 680 } as const;
const CRYSTALS: Point = [118, 380];
const LANTERN_FLAME: Point = [61, 598];
const TREASURE: readonly Point[] = [
  [569, 714],
  [605, 746],
  [655, 739],
  [694, 699],
  [734, 731],
  [755, 806],
  [551, 789],
];
const PUFEK_FEET: Point = [393, 860];
/** Twinkles along the arch and the door while the way down is pointed at. */
const ARCH_SPARKLES: readonly Point[] = [
  [300, 300],
  [392, 240],
  [486, 300],
  [512, 470],
  [262, 420],
  [300, 600],
];

export function drawCellar(ctx: Ctx, t: number, props: CellarSceneProps): void {
  if (!painting.ready) {
    drawStandIn(ctx, '#9C93A8', '#8E8696', 680);
    return;
  }
  painting.draw(ctx, 0, 0, ROOM_WIDTH, ROOM_HEIGHT);
  drawPassage(ctx, t, props.highlight === true);
  addGlow(ctx, ...CRYSTALS, 90, '#8FD8FF', 0.2 + 0.12 * wave(t, 1));
  const flicker = 0.5 + 0.3 * wave(t, 5) + 0.2 * wave(t, 11, 1.7);
  addGlow(ctx, ...LANTERN_FLAME, 60 + 10 * flicker, '#FFC46B', 0.25 + 0.2 * flicker);
  drawTreasure(ctx, t);
  if (props.showCreature !== false) drawExplorer(ctx, t, props);
  vignette(ctx, ROOM_WIDTH, ROOM_HEIGHT, 0.32, 393, 480, '20,10,40');
}

/** The way down breathes with purple light, and motes float up the stairs. */
function drawPassage(ctx: Ctx, t: number, highlight: boolean): void {
  const { x, width, archY, bottom } = PASSAGE;
  const radius = width / 2;
  const centerX = x + radius;
  addGlow(ctx, centerX, 470, 210, '#B48CFF', 0.16 + 0.1 * wave(t, 1));
  if (highlight) {
    addGlow(ctx, centerX, 480, 250, '#E2CCFF', 0.32 + 0.08 * wave(t, 1));
    ARCH_SPARKLES.forEach(([sx, sy], i) => {
      const k = loopPhase(t, 1, i / ARCH_SPARKLES.length);
      sparkle(ctx, sx, sy, 14 + 10 * k, 0.6 * k, '#F4EAFF', bump(k, 0, 1));
    });
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, bottom);
  ctx.lineTo(x, archY);
  ctx.arc(centerX, archY, radius, Math.PI, 0);
  ctx.lineTo(x + width, bottom);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 16; i++) {
    const k = loopPhase(t, 0.35 + 0.2 * hash01(i + 700), hash01(i + 701));
    const mx = hashRange(i + 702, x + 12, x + width - 12) + Math.sin(TAU * k + i) * 8;
    const my = bottom - 10 - k * (bottom - archY + radius - 20);
    const alpha = Math.sin(Math.PI * k);
    dot(ctx, mx, my, 1.4 + 1.6 * alpha, `rgba(236,220,255,${0.85 * alpha})`);
  }
  ctx.restore();
}

function drawTreasure(ctx: Ctx, t: number): void {
  addGlow(ctx, 650, 760, 150, '#FFC93C', 0.16 + 0.08 * wave(t, 1, 0.6));
  TREASURE.forEach(([x, y], i) => {
    const k = loopPhase(t, 0.55, i / TREASURE.length);
    sparkle(ctx, x, y, 13, k, '#FFFDF0', bump(k, 0, 0.3));
  });
}

/** Pufek, ready for an expedition, looking at the way down. */
function drawExplorer(ctx: Ctx, t: number, props: CellarSceneProps): void {
  const [x, y] = PUFEK_FEET;
  drawPufek(ctx, x, y, 1.15, props.creature, { t, look: [0.1, -0.35], blink: blink(t, 0.8) });
}
