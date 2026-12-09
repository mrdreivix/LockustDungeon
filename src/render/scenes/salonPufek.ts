import armchairEmptyUrl from '../../assets/rooms/salon-armchair-empty.webp';
import deskAuraUrl from '../../assets/rooms/salon-desk-aura.webp';
import deskEmptyChairUrl from '../../assets/rooms/salon-desk-empty-chair.webp';
import deskKeyUrl from '../../assets/rooms/salon-desk-key.webp';
import deskPawUrl from '../../assets/rooms/salon-desk-paw.webp';
import deskPufekUrl from '../../assets/rooms/salon-desk-pufek.webp';
import eyesClosedUrl from '../../assets/rooms/salon-pufek-eyes-closed.webp';
import eyesHappyUrl from '../../assets/rooms/salon-pufek-eyes-happy.webp';
import headUrl from '../../assets/rooms/salon-pufek-head.webp';
import keyUrl from '../../assets/rooms/salon-pufek-key.webp';
import leavesUrl from '../../assets/rooms/salon-pufek-leaves.webp';
import scarfUrl from '../../assets/rooms/salon-pufek-scarf.webp';
import { bump, clamp, hash01, hashRange, smoothstep, TAU, wave } from '../core/math';
import { addGlow, rotateAround, sparkle, type Ctx, type Point } from '../core/paint';
import { picture, type Picture } from '../core/picture';
import type { Rect } from '../core/scene';
import { lyingBook } from '../props/decor';
import { blink } from './common';
import type { SalonActivity, SalonSceneProps } from './salon';
import { drawPufekHearts } from './salonFun';
import { lookedAtSpot, SPOT_GAZE, type SpotReaction } from './salonSpots';

/*
 * Pufek in the salon. Resting (and on a cocoa break) he sits in his armchair, painted into the
 * salon under the blanket with a mug of cocoa; the pieces of him that move are cut out of the
 * same painting (his head with the whole beret, the leaves on it, the key, his eyes shut or
 * smiling): he breathes, blinks, smiles with his eyes, the key and the leaves sway, and steam
 * rises from his cocoa. His chair stands empty at the desk meanwhile. Studying, he sits on that
 * chair instead, seen from behind, reading — and his focus shows as a soft golden light round
 * him and little stars that fly from the book into the star on his beret.
 */

/** A cut-out piece and the rectangle it covers (scene units). */
interface Piece {
  readonly picture: Picture;
  readonly rect: Rect;
}
const piece = (url: string, rect: Rect): Piece => ({ picture: picture(url), rect });

/**
 * The pieces of the seated Pufek that move, cut out of the salon's painting: his head with the
 * beret and the ears, the leaves on the beret, the key on its hook, and his eyes shut or smiling,
 * painted over the open ones. The scarf is drawn again over the head's lower edge, so the head
 * can drift under it (the painting has a band inside every moving outline painted over with what
 * is around it).
 */
const SEATED = {
  head: piece(headUrl, { x: 304, y: 444, width: 222, height: 154 }),
  leaves: piece(leavesUrl, { x: 414, y: 419, width: 71, height: 43 }),
  key: piece(keyUrl, { x: 486, y: 502, width: 35, height: 49 }),
  scarf: piece(scarfUrl, { x: 345, y: 551, width: 134, height: 72 }),
  eyesClosed: piece(eyesClosedUrl, { x: 353, y: 522, width: 86, height: 36 }),
  eyesHappy: piece(eyesHappyUrl, { x: 353, y: 522, width: 86, height: 36 }),
} as const;
/** The head turns on his neck, the leaves on their stems, the key on its hook. */
const NECK: Point = [407.5, 580];
const LEAF_STEM: Point = [437.5, 452.5];
const KEY_HOOK: Point = [502, 511];
/** Centre of his face: he glances from here at whatever is pointed at. */
const FACE: Point = [395, 540];
/** On a cocoa break, his book waits on the armrest. */
const BOOK_ON_ARMREST: Point = [468, 641];
/** The middle of the cocoa in his mug: the steam rises from here. */
const COCOA: Point = [380, 596];
/** The wisps of steam: where each starts (across the cocoa), how high it climbs, how it curls. */
const STEAM_WISPS: readonly {
  readonly x: number;
  readonly height: number;
  readonly sway: number;
  readonly curls: number;
  readonly speed: number;
  readonly phase: number;
}[] = [
  { x: -6, height: 48, sway: 3.2, curls: 1.1, speed: 0.33, phase: 0 },
  { x: 4, height: 40, sway: 2.7, curls: 1.3, speed: 0.41, phase: 2.1 },
  { x: -1, height: 31, sway: 2.2, curls: 1.5, speed: 0.5, phase: 4.2 },
];

/**
 * At the desk (cut out of `docs/pufek-biurko.jpg` and `docs/salon-pusty-fotel.jpg`): his chair
 * standing empty, for when he is in the armchair; and, while he studies, the armchair empty
 * (a patch blended into the painting), Pufek on the chair with the book (set in front of the
 * salon's own desk, with a soft shadow under the chair), the pieces of him that move — the key
 * on his beret and his hand on the book — and the golden light of his focus, drawn behind him
 * so that only its rim shows.
 */
const DESK = {
  emptyChair: piece(deskEmptyChairUrl, { x: 559, y: 513, width: 119, height: 226 }),
  emptyArmchair: piece(armchairEmptyUrl, { x: 296, y: 413, width: 246, height: 292 }),
  aura: piece(deskAuraUrl, { x: 542, y: 381, width: 224, height: 192 }),
  pufek: piece(deskPufekUrl, { x: 550, y: 396, width: 202, height: 351 }),
  key: piece(deskKeyUrl, { x: 556, y: 435, width: 27, height: 45 }),
  paw: piece(deskPawUrl, { x: 670, y: 519, width: 26, height: 27 }),
} as const;
/** At the desk: the key's hook on the beret, the hand's wrist, the star on the beret. */
const DESK_KEY_HOOK: Point = [573.65, 438.89];
const DESK_WRIST: Point = [679.95, 539.34];
const DESK_STAR: Point = [651, 441];
/** Where hearts rise from when he is at the desk. */
const DESK_HEAD_TOP: Point = [622, 402];

const PIECES: readonly Piece[] = [...Object.values(SEATED), ...Object.values(DESK)];

/** Whether every piece of him has loaded (until then the salon shows a stand-in). */
export function salonPufekReady(): boolean {
  return PIECES.every((p) => p.picture.ready);
}

/**
 * The desk, drawn right over the painting: Pufek studying at it, or his chair standing empty
 * there while he sits in the armchair.
 */
export function drawSalonDesk(ctx: Ctx, t: number, activity: SalonActivity): void {
  if (activity === 'studying') drawStudyingPufek(ctx, t);
  else drawPiece(ctx, DESK.emptyChair);
}

/**
 * Pufek himself, drawn over the room's lights: in his armchair, or — studying at the desk —
 * the sparks of his focus. Pointed at, he shows hearts.
 */
export function drawSalonPufek(
  ctx: Ctx,
  t: number,
  props: SalonSceneProps,
  reaction: SpotReaction,
): void {
  if (props.activity === 'studying') {
    drawFocusSparks(ctx, t);
    drawPufekHearts(ctx, reaction, DESK_HEAD_TOP);
  } else {
    drawSeatedPufek(ctx, t, props.activity, props.focuses, reaction);
    drawPufekHearts(ctx, reaction);
  }
}

// ----- in the armchair -----

/** How the seated Pufek looks: where (−1…1 on both axes), with what eyes, bobbing how much. */
interface SeatedPose {
  readonly look: Point;
  readonly eyes: 'open' | 'happy';
  /** 0 = eyes open … 1 = closed (a blink). */
  readonly blink: number;
  /** A giggle bobs his head (scene units). */
  readonly bob: number;
}

type ArmchairActivity = Exclude<SalonActivity, 'studying'>;

/**
 * Pufek in his armchair, under the blanket, with cocoa (the painted mug); on a cocoa break his
 * book waits on the armrest. He breathes — his head rises and sinks a hair — and it turns a
 * little towards what he looks at; the leaves on his beret and the key sway on their own.
 */
function drawSeatedPufek(
  ctx: Ctx,
  t: number,
  activity: ArmchairActivity,
  focuses: SalonSceneProps['focuses'],
  reaction: SpotReaction,
): void {
  const pose = reactingPose(activityPose(activity, t), t, focuses, reaction);
  const breath = Math.sin((TAU * t) / 4.2);
  const drift = Math.sin((TAU * t) / 6.1 + 0.4);
  ctx.save();
  ctx.translate(1.2 * pose.look[0], -0.6 * breath + 0.9 * pose.look[1] + pose.bob);
  rotateAround(ctx, NECK, 0.006 * drift + 0.003 * breath + 0.01 * pose.look[0]);
  drawPiece(ctx, SEATED.head);
  if (pose.eyes === 'happy') drawPiece(ctx, SEATED.eyesHappy);
  else drawPiece(ctx, SEATED.eyesClosed, clamp(pose.blink * 2.5 - 0.5, 0, 1));
  ctx.save();
  rotateAround(ctx, LEAF_STEM, 0.04 * Math.sin((TAU * t) / 2.7 + 0.9));
  drawPiece(ctx, SEATED.leaves);
  ctx.restore();
  rotateAround(ctx, KEY_HOOK, 0.06 * Math.sin((TAU * t) / 3.1) + 0.02 * drift);
  drawPiece(ctx, SEATED.key);
  ctx.restore();
  drawPiece(ctx, SEATED.scarf);
  drawSteam(ctx, t);
  if (activity === 'onBreak') lyingBook(ctx, ...BOOK_ON_ARMREST, 46, 9, '#C94F4F');
}

/**
 * Resting, he smiles with his eyes shut most of the time and now and then opens them; on a break
 * he smiles.
 */
function activityPose(activity: ArmchairActivity, t: number): SeatedPose {
  if (activity === 'onBreak') return { look: [0.2, 0.2], eyes: 'happy', blink: 0, bob: 0 };
  return {
    look: [0.1, 0.3],
    eyes: t % 7 < 4.6 ? 'happy' : 'open',
    blink: blink(t, 5.6, 7),
    bob: 0,
  };
}

/** Pointed at himself, Pufek giggles. Otherwise he glances at whatever else is pointed at. */
function reactingPose(
  pose: SeatedPose,
  t: number,
  focuses: SalonSceneProps['focuses'],
  reaction: SpotReaction,
): SeatedPose {
  if (reaction.level > 0.05) {
    return { ...pose, eyes: 'happy', bob: pose.bob + 1.3 * reaction.level * wave(t, 3) };
  }
  const looked = lookedAtSpot(focuses, t);
  if (!looked || looked.spot === 'pufek') return pose;
  const [tx, ty] = SPOT_GAZE[looked.spot];
  const dx = tx - FACE[0];
  const dy = ty - FACE[1];
  const length = Math.hypot(dx, dy) || 1;
  const k = looked.level;
  const [lookX, lookY] = pose.look;
  return {
    ...pose,
    look: [lookX + (0.95 * (dx / length) - lookX) * k, lookY + (0.95 * (dy / length) - lookY) * k],
    eyes: k > 0.3 ? 'open' : pose.eyes,
  };
}

/**
 * Steam rising from the cocoa all the time: thin wisps that curl as they climb (their curls
 * travel upwards), sway in the warm air and fade out at the top; each one thickens and thins
 * on its own, so the steam never looks the same twice.
 */
function drawSteam(ctx: Ctx, t: number): void {
  const segments = 18;
  ctx.save();
  ctx.lineCap = 'round';
  STEAM_WISPS.forEach((wisp, i) => {
    const strength = 0.72 + 0.28 * Math.sin((TAU * t) / (3.3 + 0.7 * i) + 1.7 * i);
    const height = wisp.height * (0.88 + 0.12 * Math.sin((TAU * t) / 4.6 + i));
    const point = (s: number): Point => [
      COCOA[0] +
        wisp.x +
        wisp.sway * (0.35 + s) * Math.sin(TAU * (wisp.curls * s - wisp.speed * t) + wisp.phase) +
        1.4 * s * Math.sin((TAU * t) / 4.1),
      COCOA[1] - height * s,
    ];
    for (const [width, alpha] of [
      [4.8, 0.16],
      [1.9, 0.82],
    ] as const) {
      ctx.lineWidth = width;
      for (let j = 0; j < segments; j++) {
        const s0 = j / segments;
        const s1 = (j + 1) / segments;
        const mid = (s0 + s1) / 2;
        // fading in just above the cocoa, out towards the top
        const fade = clamp(mid / 0.18) * (1 - mid) ** 1.4;
        ctx.strokeStyle = `rgba(255,251,242,${alpha * strength * fade})`;
        ctx.beginPath();
        ctx.moveTo(...point(s0));
        ctx.lineTo(...point(s1));
        ctx.stroke();
      }
    }
  });
  ctx.restore();
}

// ----- at the desk -----

/**
 * Pufek studying at the desk, from behind: the armchair stands empty, he reads on the chair.
 * The key on his beret swings on its hook, his hand on the book rocks from side to side as he
 * follows the lines (slowly along a line, quicker back to the next), and the star on his
 * beret glimmers. The light of his focus breathes round his head, shoulders and book, and
 * brightens a little each time a line's star reaches his beret (`drawFocusSparks`).
 */
function drawStudyingPufek(ctx: Ctx, t: number): void {
  drawPiece(ctx, DESK.emptyArmchair);
  const { flare } = readLine(t);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawPiece(ctx, DESK.aura, 0.36 + 0.09 * Math.sin((TAU * t) / 4.8) + 0.2 * flare);
  ctx.restore();
  drawPiece(ctx, DESK.pufek);
  ctx.save();
  const swing = 0.07 * Math.sin((TAU * t) / 2.9) + 0.02 * Math.sin((TAU * t) / 7.3);
  rotateAround(ctx, DESK_KEY_HOOK, swing);
  drawPiece(ctx, DESK.key);
  ctx.restore();
  ctx.save();
  rotateAround(ctx, DESK_WRIST, readingRock(t));
  drawPiece(ctx, DESK.paw);
  ctx.restore();
  drawStarGlimmer(ctx, t, flare);
}

/** Lines of the book take this long each: the hand follows one, then goes back for the next. */
const LINE_SECONDS = 3.2;
/** Where in a line's time the hand reaches its end (the rest is the way back). */
const LINE_END = 0.78;
/** A read line's star flies from the page to his beret in this long. */
const STAR_FLIGHT = 1.5;

/** The hand's tilt while reading: from left to right along a line, then back, softly. */
function readingRock(t: number): number {
  const phase = (t / LINE_SECONDS) % 1;
  const along =
    phase < LINE_END
      ? smoothstep(phase / LINE_END)
      : 1 - smoothstep((phase - LINE_END) / (1 - LINE_END));
  return 0.1 * (2 * along - 1) + 0.015 * Math.sin((TAU * t) / 0.9);
}

interface ReadLine {
  /** The line read last (its number picks where on the page its star starts). */
  readonly line: number;
  /** How far that line's star has flown, 0…1; null once it has reached the beret. */
  readonly flight: number | null;
  /** The beret's flash as a star arrives: 1 right then, gone within a second. */
  readonly flare: number;
  /** Seconds since the last star reached the beret. */
  readonly sinceArrival: number;
}

/** Where the reading is: each line ends as the hand gets to its right side. */
function readLine(t: number): ReadLine {
  const since = t - LINE_END * LINE_SECONDS;
  const line = Math.floor(since / LINE_SECONDS);
  const sinceEnd = since - line * LINE_SECONDS;
  const flying = sinceEnd < STAR_FLIGHT;
  const sinceArrival = flying ? sinceEnd + LINE_SECONDS - STAR_FLIGHT : sinceEnd - STAR_FLIGHT;
  return {
    line,
    flight: flying ? sinceEnd / STAR_FLIGHT : null,
    flare: clamp(1 - sinceArrival / 1.1) ** 2,
    sinceArrival,
  };
}

/** The little star on his beret: a soft glow that swells and fades, now and then a twinkle. */
function drawStarGlimmer(ctx: Ctx, t: number, flare: number): void {
  const [x, y] = DESK_STAR;
  const pulse = 0.5 + 0.5 * Math.sin((TAU * t) / 2.4);
  addGlow(ctx, x, y, 13 + 4 * pulse + 9 * flare, '#FFE89A', 0.35 + 0.35 * pulse + 0.45 * flare);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.2);
  ctx.scale(1 + 0.18 * flare, 1 + 0.18 * flare);
  starPath(ctx, 6.4, 2.9);
  ctx.lineJoin = 'round';
  // flashing, it goes paler (nearly white) and fully opaque
  const warm = (from: number, to: number): number => Math.round(from + (to - from) * flare);
  const opacity = 0.85 + 0.15 * Math.max(pulse, flare);
  ctx.fillStyle = `rgba(255,${warm(236, 252)},${warm(140, 230)},${opacity})`;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(120,80,30,0.8)';
  ctx.stroke();
  ctx.restore();
  const twinkle = Math.max(Math.max(0, Math.sin((TAU * t) / 3.7)) ** 12, flare);
  if (twinkle > 0.02) {
    const color = `rgba(255,250,220,${twinkle})`;
    sparkle(ctx, x + 4, y - 4, 7 * twinkle + 3 * flare, 0.3 + 0.6 * flare, color);
  }
}

/** Tiny twinkles that rise off the pages now and then while he reads. */
const BOOK_GLINTS: readonly {
  readonly x: number;
  readonly y: number;
  readonly period: number;
  readonly phase: number;
}[] = [
  { x: 699, y: 517, period: 3.1, phase: 0.05 },
  { x: 715, y: 511, period: 3.7, phase: 0.45 },
  { x: 729, y: 518, period: 2.9, phase: 0.7 },
  { x: 707, y: 523, period: 4.3, phase: 0.25 },
  { x: 722, y: 514, period: 3.4, phase: 0.9 },
];

/**
 * His focus, as light: tiny twinkles rise off the pages, and at the end of every line a little
 * star pops up from the page, flies in an arc over his shoulder and lands on the star of his
 * beret, which flashes (the light round him brightens with it: `drawStudyingPufek`).
 */
function drawFocusSparks(ctx: Ctx, t: number): void {
  BOOK_GLINTS.forEach((glint, i) => {
    const cycle = t / glint.period + glint.phase;
    const k = Math.floor(cycle);
    const p = cycle - k;
    const x = glint.x + hashRange(k * 13 + i, -6, 6) + 2.5 * Math.sin(p * 5 + i);
    const y = glint.y - 34 * p;
    const alpha = 0.9 * bump(p, 0, 1) ** 1.4;
    const size = (3.4 + 2 * hash01(k * 5 + i)) * (0.5 + 0.5 * Math.sin(Math.PI * p));
    addGlow(ctx, x, y, 3 * size, '#FFE7A0', 0.35 * alpha);
    twinkle(ctx, x, y, size, 0.6 * Math.sin(1.3 * p + i), alpha);
  });
  const { line, flight, sinceArrival } = readLine(t);
  if (flight !== null) drawLineStar(ctx, line, flight);
  // the star lands with a tiny burst of sparks round the beret's star
  if (sinceArrival < 0.6) {
    const e = sinceArrival / 0.6;
    const [x, y] = DESK_STAR;
    for (let i = 0; i < 5; i++) {
      const angle = (i * TAU) / 5 + line * 0.7;
      const reach = 7 + 13 * (1 - (1 - e) ** 2);
      const sx = x + reach * Math.cos(angle);
      const sy = y + reach * Math.sin(angle);
      twinkle(ctx, sx, sy, 3 * (1 - e) + 0.8, angle, (1 - e) ** 1.5);
    }
  }
}

/**
 * Where a line's star is along its flight (0…1): up from the end of the line, over his shoulder
 * and down onto the beret's star.
 */
function lineStarAt(line: number, s: number): Point {
  const from: Point = [hashRange(line * 7.1 + 1, 722, 737), hashRange(line * 7.1 + 2, 509, 519)];
  const [tx, ty] = DESK_STAR;
  const control: Point = [Math.max(from[0], tx) + 4, Math.min(from[1], ty) - 30];
  const u = 1 - s;
  return [
    u * u * from[0] + 2 * u * s * control[0] + s * s * tx,
    u * u * from[1] + 2 * u * s * control[1] + s * s * ty,
  ];
}

/**
 * A line's star in flight, with a fading trail: it pops up from the page at the start and shrinks
 * into the beret's star at the end.
 */
function drawLineStar(ctx: Ctx, line: number, flight: number): void {
  // a little past full size as it pops up, a little smaller as it lands
  const pop = clamp(flight / 0.14);
  const grow = pop < 1 ? pop * (1 + 0.35 * Math.sin(Math.PI * pop)) : 1;
  const scale = grow * (1 - 0.55 * smoothstep((flight - 0.82) / 0.18));
  const [px, py] = lineStarAt(line, 0);
  addGlow(ctx, px, py, 16, '#FFE7A0', 0.45 * clamp(1 - flight / 0.3));
  for (let k = 6; k >= 1; k--) {
    const [x, y] = lineStarAt(line, smoothstep(flight - 0.028 * k));
    const fade = (1 - k / 7) * clamp((flight - 0.028 * k) / 0.1);
    addGlow(ctx, x, y, 5 - 0.45 * k, '#FFE39A', 0.5 * fade);
  }
  const [x, y] = lineStarAt(line, smoothstep(flight));
  addGlow(ctx, x, y, 16 * scale, '#FFE39A', 0.65);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(2.4 * flight - 0.3);
  ctx.scale(scale, scale);
  starPath(ctx, 6.2, 2.7);
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(255,246,200,0.95)';
  ctx.fill();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = 'rgba(190,130,40,0.7)';
  ctx.stroke();
  ctx.restore();
  if (pop < 1) sparkle(ctx, px, py, 9 * Math.sin(Math.PI * pop), 0.4, '#FFF8DC', 0.9);
}

/**
 * A little four-pointed star, pale gold with a thin warm outline, so that it shows on the light
 * page and the lamp-lit wall as well as on the dark.
 */
function twinkle(ctx: Ctx, x: number, y: number, r: number, rotation: number, alpha: number): void {
  if (alpha <= 0.01 || r <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha *= clamp(alpha);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    ctx.quadraticCurveTo(0, 0, r * Math.cos(a + Math.PI / 2), r * Math.sin(a + Math.PI / 2));
  }
  ctx.closePath();
  ctx.fillStyle = '#FFF3C4';
  ctx.fill();
  ctx.lineWidth = Math.min(0.8, 0.18 * r);
  ctx.strokeStyle = 'rgba(176,118,40,0.75)';
  ctx.stroke();
  ctx.restore();
}

/** A five-pointed star round the origin, its first tip up (a path, to be filled). */
function starPath(ctx: Ctx, outer: number, inner: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  ctx.closePath();
}

function drawPiece(ctx: Ctx, { picture: image, rect }: Piece, alpha = 1): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  image.draw(ctx, rect.x, rect.y, rect.width, rect.height);
  ctx.restore();
}
