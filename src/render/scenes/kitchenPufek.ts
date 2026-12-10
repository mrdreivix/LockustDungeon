import bodyUrl from '../../assets/rooms/kitchen-pufek-body.webp';
import earLeftUrl from '../../assets/rooms/kitchen-pufek-ear-left.webp';
import earRightUrl from '../../assets/rooms/kitchen-pufek-ear-right.webp';
import eyesClosedUrl from '../../assets/rooms/kitchen-pufek-eyes-closed.webp';
import headUrl from '../../assets/rooms/kitchen-pufek-head.webp';
import keyUrl from '../../assets/rooms/kitchen-pufek-key.webp';
import leavesUrl from '../../assets/rooms/kitchen-pufek-leaves.webp';
import pawDownUrl from '../../assets/rooms/kitchen-pufek-paw-down.webp';
import pawUpUrl from '../../assets/rooms/kitchen-pufek-paw-up.webp';
import scarfUrl from '../../assets/rooms/kitchen-pufek-scarf.webp';
import smileUrl from '../../assets/rooms/kitchen-pufek-smile.webp';
import spoonUrl from '../../assets/rooms/kitchen-pufek-spoon.webp';
import { elbowFor } from '../core/ik';
import { clamp, TAU } from '../core/math';
import { aroundPoint, rotateAround, type Ctx, type Point } from '../core/paint';
import { picture, type Picture } from '../core/picture';
import type { Rect } from '../core/scene';
import { eyesShutAt, smileAt, stirPose, STIR_SECONDS, type StirPose } from './kitchenStir';

/*
 * Pufek stirring the potion, painted: cut out of the two Gemini pictures of him at the cauldron
 * (`docs/kuchnia-mieszanie-1.jpg` and `-2.jpg`, the same scene with the spoon leaning left and
 * right; `art/v25/kitchen_stir_assets.py` cuts them). The pieces sit where they were painted
 * (scene units): his body (cape, scarf, chest), the ears, the head with the beret, the leaves,
 * the key, the second picture's smile and closed eyes over the first picture's face, and the
 * wooden spoon together with both paws gripping it. The spoon goes round the potion
 * (`kitchenStir.ts`), and the arms — drawn here, in the pictures' colours — reach from under
 * the scarf to the paws on the handle, so they bend and stretch as it turns.
 */

/** A cut-out piece and the rectangle it covers (scene units). */
interface Piece {
  readonly picture: Picture;
  readonly rect: Rect;
}
const piece = (url: string, rect: Rect): Piece => ({ picture: picture(url), rect });

const PIECES = {
  body: piece(bodyUrl, { x: 315.7, y: 520.8, width: 151.08, height: 79.51 }),
  scarf: piece(scarfUrl, { x: 327.35, y: 520.8, width: 112.76, height: 40.01 }),
  earLeft: piece(earLeftUrl, { x: 300.17, y: 480.96, width: 42.03, height: 58.74 }),
  earRight: piece(earRightUrl, { x: 417.82, y: 478.6, width: 62.46, height: 71.07 }),
  head: piece(headUrl, { x: 319.08, y: 423.57, width: 149.9, height: 120.36 }),
  smile: piece(smileUrl, { x: 331.4, y: 460.87, width: 100.1, height: 78.66 }),
  eyesClosed: piece(eyesClosedUrl, { x: 340.01, y: 492.44, width: 66.68, height: 28.36 }),
  leaves: piece(leavesUrl, { x: 389.3, y: 405.51, width: 51.65, height: 33.25 }),
  key: piece(keyUrl, { x: 450.74, y: 468.98, width: 21.44, height: 39.5 }),
  spoon: piece(spoonUrl, { x: 322.79, y: 501.89, width: 70.39, height: 126.43 }),
  pawUp: piece(pawUpUrl, { x: 324.48, y: 533.29, width: 29.88, height: 30.38 }),
  pawDown: piece(pawDownUrl, { x: 341.36, y: 555.4, width: 25.15, height: 30.05 }),
} as const;
const PIECE_LIST: readonly Piece[] = Object.values(PIECES);

/** The head turns on his neck, the leaves on their stems, the key on its ring. */
const NECK: Point = [380.7, 538.9];
const LEAF_STEM: Point = [413.3, 433];
const KEY_HOOK: Point = [462.9, 469.1];
/** The body breathes and leans from here, the bottom of his cape behind the cauldron. */
const BODY_BASE: Point = [380.7, 593.7];
/** The floppy ears bend from `from` down to `to` (scene y). */
const EAR_LEFT_BEND = { from: 497.5, to: 536.3 };
const EAR_RIGHT_BEND = { from: 504.3, to: 546.5 };

/** The spoon turns round its bowl, which goes round the potion. */
const BOWL: Point = [375.6, 612];
/** Where the handle goes into the potion: the rings spread from here (as painted). */
const SPOON_NECK: Point = [367.2, 597.5];
/** Where the potion's surface crosses the bowl (as painted): the wave round the bowl is here. */
const BOWL_WATERLINE: Point = [377, 619.5];
/**
 * The paws grip the handle here (points on its axis, as painted). They go where the stirring
 * takes those points and turn with the spoon, but they do not get shorter with it when it leans
 * towards us or away.
 */
const GRIP_UP: Point = [345.34, 545.28];
const GRIP_DOWN: Point = [355.45, 569.25];
/** Where his arms go into the paws (as painted): the upper and the lower paw. */
const WRIST_UP: Point = [337.3, 553.7];
const WRIST_DOWN: Point = [363.5, 570.4];
/**
 * His shoulders, under the ends of the scarf. The left arm holds the upper paw and the right
 * arm the lower one all the way round, so the left arm reaches across him when the spoon leans
 * right (the second picture shows the arms the other way round — a mirror image, which no turn
 * of a spoon can get to).
 */
const SHOULDER_LEFT: Point = [349, 545];
const SHOULDER_RIGHT: Point = [418, 546];
/**
 * Arm lengths, shoulder to elbow and elbow to wrist (scene units): as painted, the left arm folds
 * up to the paw by his cheek with the elbow low by his side, and the right one reaches across.
 */
const ARM_LEFT = { upper: 39, lower: 25 } as const;
const ARM_RIGHT = { upper: 34, lower: 31 } as const;
/** Half-widths of an arm at the shoulder, the elbow and the wrist (scene units). */
const ARM_RADII = { shoulder: 9.6, elbow: 9.2, wrist: 7.4 } as const;
/** Elbows point down and outwards. */
const POLE_LEFT: Point = [-0.4, 0.92];
const POLE_RIGHT: Point = [0.55, 0.83];

/** Colours of his fur and outline, as painted. */
const INK = '#3E2226';
const INK_WIDTH = 2.1;
const FUR_LIGHT = '#F4C15E';
const FUR = '#E8A94F';
const FUR_SHADE = '#C27B3E';
/** The potion's green light on the underside of his arms, as painted. */
const POTION_LIGHT = 'rgb(196,218,118)';

/** The potion's surface inside the rim (scene units), as `kitchen.ts` measures it. */
export interface PotionSurface {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
}

/** Whether every piece of him has loaded (until then the kitchen shows no one at the cauldron). */
export function stirringPufekReady(): boolean {
  return PIECE_LIST.every((p) => p.picture.ready);
}

interface Rig {
  readonly pose: StirPose;
  /** The body's lean (radians) and breathing stretch. */
  readonly lean: number;
  readonly stretch: number;
  /** The head's turn towards the spoon (radians) and its shift (scene units). */
  readonly headTurn: number;
  readonly headShift: Point;
  /** How far the ears swing at their tips (scene units), the leaves and the key turn (radians). */
  readonly earLeft: number;
  readonly earRight: number;
  readonly leaves: number;
  readonly key: number;
}

function rigAt(t: number): Rig {
  const pose = stirPose(t);
  const side = (1 - Math.cos(TAU * pose.turn)) / 2;
  const look = side * 2 - 1;
  const breath = Math.sin((TAU * t) / 3.8);
  // a little push into each sweep: he leans after the spoon, a beat late
  const lag = stirPose(t - 0.22);
  const lagLook = 1 - Math.cos(TAU * lag.turn) - 1;
  return {
    pose,
    lean: 0.012 * lagLook,
    stretch: 1 + 0.006 * breath,
    headTurn: 0.022 * look + 0.006 * Math.sin((TAU * t) / 5.7),
    headShift: [1.4 * look, -0.45 * breath + 0.5 * Math.abs(pose.sweep)],
    earLeft: -1.6 * lagLook + 0.5 * Math.sin((TAU * t) / 3.3),
    earRight: -1.6 * lagLook + 0.5 * Math.sin((TAU * t) / 3.6 + 2),
    leaves: 0.035 * Math.sin((TAU * t) / 2.6 + 0.9) - 0.02 * lagLook,
    key: 0.05 * Math.sin((TAU * t) / 2.9) - 0.06 * lagLook,
  };
}

/** A point of the spoon (as painted) where the stirring has taken it now. */
function onSpoon(p: Point, pose: StirPose): Point {
  const [bx, by] = BOWL;
  const dx = p[0] - bx;
  const dy = (p[1] - by) * pose.squash;
  const c = Math.cos(pose.angle);
  const s = Math.sin(pose.angle);
  return [bx + pose.shift[0] + dx * c - dy * s, by + pose.shift[1] + dx * s + dy * c];
}

/** A point of a paw (as painted), the paw gripping the handle at `grip`. */
function onPaw(p: Point, grip: Point, pose: StirPose): Point {
  const [gx, gy] = onSpoon(grip, pose);
  const dx = p[0] - grip[0];
  const dy = p[1] - grip[1];
  const c = Math.cos(pose.angle);
  const s = Math.sin(pose.angle);
  return [gx + dx * c - dy * s, gy + dx * s + dy * c];
}

/** A point of his body (as painted) where breathing and leaning have taken it now. */
function onBody(p: Point, rig: Rig): Point {
  const [bx, by] = BODY_BASE;
  const dx = p[0] - bx;
  const dy = (p[1] - by) * rig.stretch;
  const c = Math.cos(rig.lean);
  const s = Math.sin(rig.lean);
  return [bx + dx * c - dy * s, by + dx * s + dy * c];
}

function bodyTransform(ctx: Ctx, rig: Rig): void {
  aroundPoint(ctx, BODY_BASE, () => {
    ctx.rotate(rig.lean);
    ctx.scale(1, rig.stretch);
  });
}

/**
 * Pufek behind the cauldron, up to the moment the cauldron is drawn over him: his body, head
 * and arms. The spoon and his paws come after the cauldron (`drawStirringSpoon`).
 */
export function drawStirringPufek(ctx: Ctx, t: number): void {
  if (!stirringPufekReady()) return;
  const rig = rigAt(t);
  const arms = armsAt(rig);

  ctx.save();
  bodyTransform(ctx, rig);
  drawPiece(ctx, PIECES.body);

  ctx.save();
  ctx.translate(rig.headShift[0], rig.headShift[1]);
  rotateAround(ctx, NECK, rig.headTurn);
  drawBent(ctx, PIECES.earLeft, EAR_LEFT_BEND, rig.earLeft);
  drawBent(ctx, PIECES.earRight, EAR_RIGHT_BEND, rig.earRight);
  drawPiece(ctx, PIECES.head);
  drawPiece(ctx, PIECES.smile, smileAt(t));
  drawPiece(ctx, PIECES.eyesClosed, eyesShutAt(t));
  ctx.save();
  rotateAround(ctx, LEAF_STEM, rig.leaves);
  drawPiece(ctx, PIECES.leaves);
  ctx.restore();
  ctx.save();
  rotateAround(ctx, KEY_HOOK, rig.key);
  drawPiece(ctx, PIECES.key);
  ctx.restore();
  ctx.restore();
  ctx.restore();

  // upper arms go in under the scarf; the forearms come out over it
  const { shoulder: sr, elbow: er, wrist: wr } = arms.right;
  const { shoulder: sl, elbow: el, wrist: wl } = arms.left;
  drawLimb(ctx, sr, er, ARM_RADII.shoulder, ARM_RADII.elbow);
  drawLimb(ctx, sl, el, ARM_RADII.shoulder, ARM_RADII.elbow);
  ctx.save();
  bodyTransform(ctx, rig);
  drawPiece(ctx, PIECES.scarf);
  ctx.restore();
  drawLimb(ctx, er, wr, ARM_RADII.elbow, ARM_RADII.wrist);
  drawTufts(ctx, arms.right);
  drawLimb(ctx, el, wl, ARM_RADII.elbow, ARM_RADII.wrist);
  drawTufts(ctx, arms.left);
}

/**
 * The spoon and the paws on it, over the cauldron's rim: the potion swirling, rings where the
 * handle goes in, a frothy wave round the bowl (behind it and in front of it, so the bowl is in
 * the potion), and drops flung off the bowl when it sweeps fastest.
 */
export function drawStirringSpoon(ctx: Ctx, t: number, potion: PotionSurface): void {
  if (!stirringPufekReady()) return;
  const pose = stirPose(t);
  drawSwirl(ctx, t, potion);
  drawRipples(ctx, t, pose, potion);
  drawWave(ctx, t, pose, potion, 'behind');
  ctx.save();
  const [bx, by] = BOWL;
  ctx.translate(bx + pose.shift[0], by + pose.shift[1]);
  ctx.rotate(pose.angle);
  ctx.scale(1, pose.squash);
  ctx.translate(-bx, -by);
  drawPiece(ctx, PIECES.spoon);
  ctx.restore();
  drawWave(ctx, t, pose, potion, 'in front');
  drawPaw(ctx, PIECES.pawDown, GRIP_DOWN, pose);
  drawPaw(ctx, PIECES.pawUp, GRIP_UP, pose);
  drawSplashes(ctx, t, potion);
}

function drawPaw(ctx: Ctx, paw: Piece, grip: Point, pose: StirPose): void {
  const [gx, gy] = onSpoon(grip, pose);
  ctx.save();
  ctx.translate(gx, gy);
  ctx.rotate(pose.angle);
  ctx.translate(-grip[0], -grip[1]);
  drawPiece(ctx, paw);
  ctx.restore();
}

interface Arm {
  readonly shoulder: Point;
  readonly elbow: Point;
  readonly wrist: Point;
}

function armsAt(rig: Rig): { readonly left: Arm; readonly right: Arm } {
  const arm = (
    shoulderAt: Point,
    wristAt: Point,
    grip: Point,
    size: { readonly upper: number; readonly lower: number },
    pole: Point,
  ): Arm => {
    const shoulder = onBody(shoulderAt, rig);
    const wrist = onPaw(wristAt, grip, rig.pose);
    return { shoulder, elbow: elbowFor(shoulder, wrist, size.upper, size.lower, pole), wrist };
  };
  return {
    left: arm(SHOULDER_LEFT, WRIST_UP, GRIP_UP, ARM_LEFT, POLE_LEFT),
    right: arm(SHOULDER_RIGHT, WRIST_DOWN, GRIP_DOWN, ARM_RIGHT, POLE_RIGHT),
  };
}

/**
 * One part of an arm: a soft furry tube in the pictures' colours, thicker at `from` (radius
 * `r1`) than at `to` (`r2`) — lit from above, a touch of the potion's green light underneath,
 * the dark outline round it.
 */
function drawLimb(ctx: Ctx, from: Point, to: Point, r1: number, r2: number): void {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const len = Math.hypot(x2 - x1, y2 - y1) || 1e-3;
  // the side facing up gets the light
  let nx = -(y2 - y1) / len;
  let ny = (x2 - x1) / len;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  taperedTube(ctx, from, to, r1 + INK_WIDTH, r2 + INK_WIDTH);
  ctx.fillStyle = INK;
  ctx.fill();
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const r = (r1 + r2) / 2;
  const fur = ctx.createLinearGradient(mx + nx * r, my + ny * r, mx - nx * r, my - ny * r);
  fur.addColorStop(0, FUR_LIGHT);
  fur.addColorStop(0.5, FUR);
  fur.addColorStop(0.84, FUR_SHADE);
  fur.addColorStop(0.93, POTION_LIGHT);
  fur.addColorStop(1, FUR_SHADE);
  taperedTube(ctx, from, to, r1, r2);
  ctx.fillStyle = fur;
  ctx.fill();
}

/** Three little points of fur sticking out of the elbow, on its outer side, as painted. */
function drawTufts(ctx: Ctx, arm: Arm): void {
  const [ex, ey] = arm.elbow;
  // outwards: away from the middle of the shoulder and the wrist
  let ox = ex - (arm.shoulder[0] + arm.wrist[0]) / 2;
  let oy = ey - (arm.shoulder[1] + arm.wrist[1]) / 2;
  const ol = Math.hypot(ox, oy);
  if (ol < 2) return;
  ox /= ol;
  oy /= ol;
  const px = -oy;
  const py = ox;
  const r = ARM_RADII.elbow;
  ctx.save();
  ctx.lineJoin = 'round';
  for (const k of [-1, 0, 1]) {
    const bx = ex + ox * (r - 1.6) + px * k * r * 0.5;
    const by = ey + oy * (r - 1.6) + py * k * r * 0.5;
    const len = 4.2 - Math.abs(k) * 1.2;
    const tx = bx + ox * len + px * k * 1.4;
    const ty = by + oy * len + py * k * 1.4;
    ctx.beginPath();
    ctx.moveTo(bx - px * 2.1, by - py * 2.1);
    ctx.lineTo(tx, ty);
    ctx.lineTo(bx + px * 2.1, by + py * 2.1);
    ctx.fillStyle = FUR_SHADE;
    ctx.fill();
    ctx.lineWidth = INK_WIDTH * 0.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();
}

/** Path round two circles and the lines touching both: a tube tapering from r1 to r2. */
function taperedTube(ctx: Ctx, a: Point, b: Point, r1: number, r2: number): void {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy);
  ctx.beginPath();
  if (d <= Math.abs(r1 - r2) + 1e-3) {
    // one circle holds the other
    const [c, r] = r1 >= r2 ? [a, r1] : [b, r2];
    ctx.arc(c[0], c[1], r, 0, TAU);
    return;
  }
  const base = Math.atan2(dy, dx);
  const spread = Math.acos((r1 - r2) / d);
  ctx.arc(a[0], a[1], r1, base + spread, base - spread + TAU);
  ctx.arc(b[0], b[1], r2, base - spread, base + spread);
  ctx.closePath();
}

/**
 * The potion going round: light streaks circling the middle the way the spoon goes (left,
 * towards us, right, away), a little slower than the spoon.
 */
function drawSwirl(ctx: Ctx, t: number, potion: PotionSurface): void {
  const spin = (-TAU * t * 0.8) / STIR_SECONDS;
  ctx.save();
  clipToPotion(ctx, potion);
  ctx.translate(potion.x, potion.y);
  ctx.scale(1, potion.ry / potion.rx);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const r = potion.rx * (0.22 + 0.13 * i);
    const from = spin * (1.25 - 0.08 * i) + i * 2.1;
    const span = 0.9 + 0.25 * Math.sin(i * 1.7);
    // a streak brightest at its head, fading along its tail
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(0, 0, r, from + (span * k) / 3, from + span, false);
      ctx.strokeStyle = `rgba(190,255,170,${0.12 + 0.06 * k})`;
      ctx.lineWidth = 2.2 + 0.9 * k;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Rings spreading on the potion where the handle goes in. */
function drawRipples(ctx: Ctx, t: number, pose: StirPose, potion: PotionSurface): void {
  const [cx, cy] = onSpoon(SPOON_NECK, pose);
  ctx.save();
  clipToPotion(ctx, potion);
  for (let i = 0; i < 3; i++) {
    const k = (((t / 0.9 + i / 3) % 1) + 1) % 1;
    const rx = 6 + 18 * k;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, rx, rx * 0.3, 0, 0, TAU);
    ctx.strokeStyle = `rgba(214,255,206,${0.6 * (1 - k)})`;
    ctx.lineWidth = 2.2 * (1 - k) + 0.5;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The potion heaped round the bowl: a frothy wave on the surface, its back half behind the
 * spoon and its front half over the bowl, so the bowl is in the potion, not on it. The wave
 * is higher on the side the bowl is pushing towards.
 */
function drawWave(
  ctx: Ctx,
  t: number,
  pose: StirPose,
  potion: PotionSurface,
  part: 'behind' | 'in front',
): void {
  const [cx, cy] = onSpoon(BOWL_WATERLINE, pose);
  const push = pose.sweep;
  const rx = 13.5;
  const ry = 4.2;
  const [a0, a1] = part === 'in front' ? [0, Math.PI] : [Math.PI, TAU];
  ctx.save();
  clipToPotion(ctx, potion);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(cx + push * 1.5, cy, rx, ry, 0, a0, a1);
  ctx.strokeStyle = 'rgba(40,150,80,0.55)';
  ctx.lineWidth = 3.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + push * 1.5, cy - 0.6, rx, ry, 0, a0, a1);
  ctx.strokeStyle = 'rgba(170,255,170,0.9)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  if (part === 'in front') {
    // froth: little bubbles along the front of the wave, bigger where it is pushed
    for (let i = 0; i < 7; i++) {
      const a = 0.25 + (i / 6) * (Math.PI - 0.5);
      const wobble = Math.sin(t * 7 + i * 1.9);
      const x = cx + push * 1.5 + Math.cos(a) * rx;
      const y = cy + Math.sin(a) * ry - 0.8 + wobble * 0.4;
      const side = Math.cos(a) * push;
      const r = 0.8 + 0.5 * (1 + wobble) * 0.5 + Math.max(0, side) * 0.7;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = 'rgba(225,255,215,0.85)';
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Drops flung off the bowl, a burst each time it sweeps fastest across. */
function drawSplashes(ctx: Ctx, t: number, potion: PotionSurface): void {
  const turns = t / STIR_SECONDS;
  for (let half = Math.floor(turns * 2) - 1; half <= Math.floor(turns * 2); half++) {
    // the sweep is fastest a quarter of the way into each half turn
    const at = (half / 2 + 0.25) * STIR_SECONDS;
    const age = (t - at) / 0.65;
    if (age < 0 || age > 1) continue;
    const dir = half % 2 === 0 ? 1 : -1;
    const [bx, by] = onSpoon(BOWL_WATERLINE, stirPose(at));
    for (let i = 0; i < 6; i++) {
      const seed = half * 7.31 + i * 1.97;
      const r = (x: number) => {
        const v = Math.sin(seed * 12.9898 + x * 78.233) * 43758.5453;
        return v - Math.floor(v);
      };
      const vx = dir * (8 + 24 * r(1));
      const vy = -(26 + 26 * r(2));
      const gravity = 80;
      const x = bx + dir * (6 + 8 * r(3)) + vx * age * 0.65;
      const y = by - 2 + (vy * age + gravity * age * age) * 0.65;
      if (age > 0.5 && y > potion.y + potion.ry * 0.6) continue;
      const size = 1.9 + 1.7 * r(4);
      const heading = Math.atan2(vy + 2 * gravity * age, vx);
      drawDrop(ctx, x, y, size, heading, 1 - age * age);
    }
  }
}

/** A green drop of potion with a glint, pointed at its tail (it flies along `heading`). */
function drawDrop(ctx: Ctx, x: number, y: number, r: number, heading: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.beginPath();
  ctx.moveTo(-r * 2.2, 0);
  ctx.quadraticCurveTo(-r * 0.6, -r, r * 0.2, -r);
  ctx.arc(r * 0.2, 0, r, -Math.PI / 2, Math.PI / 2);
  ctx.quadraticCurveTo(-r * 0.6, r, -r * 2.2, 0);
  ctx.closePath();
  ctx.fillStyle = '#7DEB86';
  ctx.fill();
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = 'rgba(20,92,50,0.75)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(r * 0.45, -r * 0.35, r * 0.32, 0, TAU);
  ctx.fillStyle = 'rgba(245,255,240,0.95)';
  ctx.fill();
  ctx.restore();
}

function clipToPotion(ctx: Ctx, potion: PotionSurface): void {
  ctx.beginPath();
  ctx.ellipse(potion.x, potion.y, potion.rx, potion.ry, 0, 0, TAU);
  ctx.clip();
}

function drawPiece(ctx: Ctx, p: Piece, alpha = 1): void {
  if (alpha <= 0) return;
  const { x, y, width, height } = p.rect;
  if (alpha < 1) {
    ctx.save();
    ctx.globalAlpha *= alpha;
  }
  p.picture.draw(ctx, x, y, width, height);
  if (alpha < 1) ctx.restore();
}

/** Scene units each band of a bending piece spans (and how far each overlaps the next). */
const BAND = 2.2;
const BAND_OVERLAP = 0.5;

/**
 * Draws a piece bent sideways: unmoved down to `bend.from`, then shifted by `amount` scene units
 * at `bend.to`, growing with the square of the way down — an ear swaying from where it hangs.
 */
function drawBent(ctx: Ctx, p: Piece, bend: { from: number; to: number }, amount: number): void {
  const { x, y, width, height } = p.rect;
  const top = clamp(bend.from, y, y + height);
  const still = (top - y) / height;
  if (still > 0) {
    const bottom = Math.min(1, still + BAND_OVERLAP / height);
    p.picture.drawBand(ctx, 0, bottom, x, y, width, top - y + BAND_OVERLAP);
  }
  for (let y0 = top; y0 < y + height; y0 += BAND) {
    const y1 = Math.min(y0 + BAND + BAND_OVERLAP, y + height);
    const s = clamp((y0 + BAND / 2 - bend.from) / (bend.to - bend.from), 0, 1.2);
    const dx = amount * s * s;
    p.picture.drawBand(ctx, (y0 - y) / height, (y1 - y) / height, x + dx, y0, width, y1 - y0);
  }
}
