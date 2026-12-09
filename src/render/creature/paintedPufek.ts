import bodyUrl from '../../assets/pufek/pufek-body.webp';
import earLeftUrl from '../../assets/pufek/pufek-earL.webp';
import earRightUrl from '../../assets/pufek/pufek-earR.webp';
import eyesClosedUrl from '../../assets/pufek/pufek-eyesClosed.webp';
import eyesHappyUrl from '../../assets/pufek/pufek-eyesHappy.webp';
import headUrl from '../../assets/pufek/pufek-head.webp';
import keyUrl from '../../assets/pufek/pufek-key.webp';
import leavesUrl from '../../assets/pufek/pufek-leaves.webp';
import scarfUrl from '../../assets/pufek/pufek-scarf.webp';
import tailUrl from '../../assets/pufek/pufek-tail.webp';
import { clamp, TAU } from '../core/math';
import { ellipse, fill, type Ctx, type Point } from '../core/paint';
import { picture, type Picture } from '../core/picture';
import type { CreatureAnchors, CreatureLook } from './creature';

/*
 * Pufek as painted (the picture `docs/pufek.png`), cut into pieces along his own outlines so he
 * can move a little: the body breathes from the feet up, the head drifts on the neck (and turns
 * a hair towards what he looks at), the floppy ears and the end of the scarf bend softly, the
 * leaves on the beret flutter, the key swings on its hook, and he blinks. The pieces sit where
 * they were cut from: every place below is in pixels of the 1808 × 2272 painting ("rig px").
 * Pieces in front go on a little under their edges, so the small moves never open a gap.
 */

/** A piece of the painting: its picture and the rectangle it covers (rig px). */
interface Part {
  readonly picture: Picture;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

const part = (url: string, x: number, y: number, w: number, h: number): Part => ({
  picture: picture(url),
  x,
  y,
  w,
  h,
});

const PARTS = {
  body: part(bodyUrl, 219, 1185, 1428, 918),
  earLeft: part(earLeftUrl, 270, 606, 384, 522),
  earRight: part(earRightUrl, 1167, 672, 480, 531),
  head: part(headUrl, 423, 267, 1146, 867),
  eyesClosed: part(eyesClosedUrl, 579, 762, 522, 201),
  eyesHappy: part(eyesHappyUrl, 579, 762, 522, 201),
  leaves: part(leavesUrl, 948, 114, 405, 249),
  key: part(keyUrl, 1437, 645, 147, 252),
  tail: part(tailUrl, 579, 1224, 309, 468),
  scarf: part(scarfUrl, 471, 969, 885, 357),
} as const;
const PART_LIST: readonly Part[] = Object.values(PARTS);

/** Where he stands: between his feet, at the ground (rig px). */
const GROUND: Point = [944.5, 2048.5];
/**
 * Scene units per rig px at scale 1: he is as tall as the drawn Pufek was at the same scale
 * (260 units from the feet to the tips of the leaves), so every room keeps its scale.
 */
const UNIT = 260 / 1974;

/** The points the pieces turn around or bend from (rig px). */
const NECK: Point = [900, 1090];
const LEAF_STEM: Point = [1118, 330];
const KEY_HOOK: Point = [1505, 672];
/** Bends: from `from` down to `to` the piece is pushed sideways more and more. */
const EAR_LEFT_BEND = { from: 790, to: 1128 };
const EAR_RIGHT_BEND = { from: 800, to: 1203 };
const TAIL_BEND = { from: 1290, to: 1692 };

/** Points on him for things placed by the rooms (rig px). */
const FACE: Point = [900, 860];
const BELLY: Point = [905, 1640];
/** The open paw held out on his right (our left), and the paw on the satchel. */
const PAW_OPEN: Point = [292, 1512];
const PAW_SATCHEL: Point = [1420, 1610];

export interface PufekPose {
  /** Scene time in seconds: drives breathing, the ears, the key, the leaves. */
  readonly t?: number;
  /** 0 = eyes open … 1 = closed (a blink). */
  readonly blink?: number;
  /** Happy eyes (^ ^) or closed eyes, held. */
  readonly eyes?: 'open' | 'happy' | 'closed';
  /** Where he looks, −1…1 on both axes: his head turns a hair that way. */
  readonly look?: Point;
  readonly shadow?: boolean;
}

/** The pose of each piece at time `t`: small, slow, never quite in step with each other. */
function motion(t: number, look: Point) {
  const breath = Math.sin((TAU * t) / 3.8);
  const drift = Math.sin((TAU * t) / 5.7 + 0.6);
  return {
    breath,
    bodyStretch: [1 - 0.003 * breath, 1 + 0.008 * breath] as const,
    headTurn: 0.009 * drift + 0.004 * breath + 0.012 * look[0],
    headShift: [7 * look[0], -2.5 * breath + 4 * look[1]] as const,
    // the ears lag the head a little and swing on their own
    earLeft: 9 * Math.sin((TAU * t) / 3.3 + 0.4) - 380 * 0.009 * drift,
    earRight: 9 * Math.sin((TAU * t) / 3.6 + 2.1) - 380 * 0.009 * drift,
    leaves: 0.03 * Math.sin((TAU * t) / 2.6 + 0.9),
    key: 0.05 * Math.sin((TAU * t) / 2.9) + 0.015 * drift,
    tail: 5 * Math.sin((TAU * t) / 3.8 + 1.4),
  };
}

/**
 * Draws Pufek standing with his feet at (x, y). At `scale` 1 he is 260 scene units tall. The
 * look (`creature`) is his own outfit for now: the painting shows him in his beret, scarf and
 * cape whatever the wardrobe says.
 */
export function drawPufek(
  ctx: Ctx,
  x: number,
  y: number,
  scale: number,
  _creature: CreatureLook,
  pose: PufekPose = {},
): CreatureAnchors {
  const t = pose.t ?? 0;
  const look = pose.look ?? [0, 0];
  const m = motion(t, look);
  const k = scale * UNIT;
  // all of him or nothing: no half-loaded Pufek for a moment
  const ready = PART_LIST.every((p) => p.picture.ready);
  const drawPart = ready ? drawPartNow : () => {};
  const drawBent = ready ? drawBentNow : () => {};

  if (ready && pose.shadow !== false) {
    ellipse(ctx, x, y + 5 * scale, 66 * scale, 12 * scale);
    fill(ctx, 'rgba(36,26,63,0.22)');
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-GROUND[0], -GROUND[1]);

  // the body breathes from the ground up
  ctx.save();
  aroundPoint(ctx, GROUND, () => ctx.scale(m.bodyStretch[0], m.bodyStretch[1]));
  drawPart(ctx, PARTS.body);

  ctx.save();
  ctx.translate(m.headShift[0], m.headShift[1]);
  aroundPoint(ctx, NECK, () => ctx.rotate(m.headTurn));
  drawBent(ctx, PARTS.earLeft, EAR_LEFT_BEND, m.earLeft);
  drawBent(ctx, PARTS.earRight, EAR_RIGHT_BEND, m.earRight);
  drawPart(ctx, PARTS.head);
  const closed = pose.eyes === 'closed' ? 1 : clamp((pose.blink ?? 0) * 2.5 - 0.5, 0, 1);
  if (pose.eyes === 'happy') drawPart(ctx, PARTS.eyesHappy);
  else if (closed > 0) drawPart(ctx, PARTS.eyesClosed, closed);
  ctx.save();
  aroundPoint(ctx, LEAF_STEM, () => ctx.rotate(m.leaves));
  drawPart(ctx, PARTS.leaves);
  ctx.restore();
  ctx.save();
  aroundPoint(ctx, KEY_HOOK, () => ctx.rotate(m.key));
  drawPart(ctx, PARTS.key);
  ctx.restore();
  const headMatrix = ctx.getTransform();
  ctx.restore();

  drawBent(ctx, PARTS.tail, TAIL_BEND, m.tail);
  drawPart(ctx, PARTS.scarf);
  const bodyMatrix = ctx.getTransform();
  ctx.restore();
  ctx.restore();

  const at = (matrix: DOMMatrix, p: Point): Point => {
    const q = matrix.transformPoint({ x: p[0], y: p[1] });
    return [q.x, q.y];
  };
  // the transforms above include the canvas's own: take them back out for scene coordinates
  const toScene = ctx.getTransform().inverse();
  const scene = (matrix: DOMMatrix, p: Point) => at(toScene.multiply(matrix), p);
  return {
    head: scene(headMatrix, FACE),
    body: scene(bodyMatrix, BELLY),
    headRadius: 330 * k,
    handLeft: scene(bodyMatrix, PAW_OPEN),
    handRight: scene(bodyMatrix, PAW_SATCHEL),
    handRadius: 55 * k,
  };
}

/** Applies `transform` around `point` (the point stays put). */
function aroundPoint(ctx: Ctx, point: Point, transform: () => void): void {
  ctx.translate(point[0], point[1]);
  transform();
  ctx.translate(-point[0], -point[1]);
}

function drawPartNow(ctx: Ctx, p: Part, alpha = 1): void {
  if (alpha < 1) {
    ctx.save();
    ctx.globalAlpha *= alpha;
  }
  p.picture.draw(ctx, p.x, p.y, p.w, p.h);
  if (alpha < 1) ctx.restore();
}

/** Rig px each band of a bending piece spans (and how far each overlaps the next). */
const BAND = 16;
const BAND_OVERLAP = 3;

/**
 * Draws a piece bent sideways: unmoved down to `bend.from`, then shifted by `amount` rig px at
 * `bend.to`, growing with the square of the way down — an ear or a scarf end swaying from where
 * it hangs.
 */
function drawBentNow(ctx: Ctx, p: Part, bend: { from: number; to: number }, amount: number): void {
  const top = clamp(bend.from, p.y, p.y + p.h);
  const still = (top - p.y) / p.h;
  if (still > 0) {
    const bottom = Math.min(1, still + BAND_OVERLAP / p.h);
    p.picture.drawBand(ctx, 0, bottom, p.x, p.y, p.w, top - p.y + BAND_OVERLAP);
  }
  for (let y0 = top; y0 < p.y + p.h; y0 += BAND) {
    const y1 = Math.min(y0 + BAND + BAND_OVERLAP, p.y + p.h);
    const s = clamp((y0 + BAND / 2 - bend.from) / (bend.to - bend.from), 0, 1.2);
    const dx = amount * s * s;
    p.picture.drawBand(ctx, (y0 - p.y) / p.h, (y1 - p.y) / p.h, p.x + dx, y0, p.w, y1 - y0);
  }
}
