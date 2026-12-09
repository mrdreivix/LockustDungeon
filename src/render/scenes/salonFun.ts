import { bump, hash01, TAU, wave } from '../core/math';
import { addGlow, dot, fill, sparkle, stroke, type Ctx, type Point } from '../core/paint';
import { drawSproutAt } from '../props/sprout';
import { glyph, heart, musicNote } from '../props/charms';
import { butterfly, firefly, fireflyPath, mouse } from '../props/critters';
import { blink } from './common';
import { showOnce, showPhase, type SpotReaction } from './salonSpots';

/*
 * The little shows the salon puts on when something is pointed at (see `salonSpots.ts`).
 * Every place below is measured on the painting, in scene units. Each show grows with the
 * reaction's `level`, and times itself with its `age` (still, finished poses when the player
 * prefers reduced motion).
 */

// ----- the empty pot on the window sill: a sprout pops out -----

/** The soil in the pot; the sprout is drawn only above the pot's front rim. */
const POT_SOIL: Point = [535, 375];
const POT_RIM_Y = 375.5;

export function drawPotSprout(ctx: Ctx, t: number, reaction: SpotReaction): void {
  if (reaction.level <= 0) return;
  const grow = reaction.level * backOut(showOnce(reaction.age, 0.55));
  ctx.save();
  ctx.beginPath();
  ctx.rect(480, 280, 110, POT_RIM_Y - 280);
  ctx.clip();
  const scale = 0.38 * Math.max(0.25, grow);
  const sink = 12 * (1 - Math.min(1, grow));
  drawSproutAt(ctx, POT_SOIL[0], POT_SOIL[1] + sink, scale, 0.15 * wave(t, 0.8));
  ctx.restore();
  const pop = bump(showOnce(reaction.age, 1.2), 0.3, 1);
  sparkle(ctx, 550, 352, 6 * pop, 0.5, '#FFF8D0', pop * reaction.level);
}

// ----- under the armchair: a mouse peeks out from behind the front leg -----

/** The left edge of the armchair's front corner: the mouse is hidden to the right of it. */
const CHAIR_CORNER_X = 433;
/** The mouse's chin once it has peeked out. */
const MOUSE_OUT: Point = [418, 809];
/** Out of hiding, the mouse twitches its ears at the start of every this many scene seconds. */
export const MOUSE_EAR_TWITCH_SECONDS = 3;

export function drawPeekingMouse(ctx: Ctx, t: number, reaction: SpotReaction): void {
  if (reaction.level <= 0) return;
  const out = easeOut(reaction.level);
  const hiddenX = CHAIR_CORNER_X + 18;
  const x = hiddenX + (MOUSE_OUT[0] - hiddenX) * out;
  ctx.save();
  ctx.beginPath();
  ctx.rect(300, 740, CHAIR_CORNER_X - 300, 120);
  ctx.clip();
  mouse(ctx, x, MOUSE_OUT[1], 1.05, {
    blink: blink(t, 1.2, 3.1),
    sniff: Math.sin(t * 22) * (0.5 + 0.5 * wave(t, 0.5)),
    ears: Math.sin(t * 9) * bump(t % MOUSE_EAR_TWITCH_SECONDS, 0, 0.6),
    turn: -0.35 + 0.3 * wave(t, 0.4),
  });
  ctx.restore();
}

// ----- the big plant: a butterfly flutters out -----

const PLANT_NEST: Point = [730, 712];
const PLANT_LOOP: Point = [706, 640];

export function drawPlantButterfly(ctx: Ctx, t: number, reaction: SpotReaction): void {
  if (reaction.level <= 0) return;
  const out = easeInOut(showOnce(reaction.age, 0.9));
  const angle = TAU * ((t * 0.32) % 1);
  const loopX = PLANT_LOOP[0] + 42 * Math.sin(angle);
  const loopY = PLANT_LOOP[1] + 20 * Math.sin(2 * angle);
  const x = PLANT_NEST[0] + (loopX - PLANT_NEST[0]) * out;
  const y = PLANT_NEST[1] + (loopY - PLANT_NEST[1]) * out;
  butterfly(ctx, x, y, 16, t * TAU * 3.2, 0.35 * Math.cos(angle), reaction.level);
}

// ----- the lantern: fireflies circle it -----

const LANTERN_GLASS: Point = [104, 756];

export function drawFireflies(ctx: Ctx, t: number, reaction: SpotReaction): void {
  if (reaction.level <= 0) return;
  for (let i = 0; i < 4; i++) {
    const [x, y] = fireflyPath(...LANTERN_GLASS, 66 + i * 8, t, i);
    firefly(ctx, x, y, reaction.level * (0.7 + 0.3 * wave(t, 2, i * 1.7)));
  }
}

// ----- the books on the desk: letters float up out of them -----

const LETTERS: readonly { readonly char: string; readonly from: Point }[] = [
  { char: 'A', from: [568, 432] },
  { char: '?', from: [604, 430] },
  { char: 'b', from: [641, 444] },
  { char: '2', from: [586, 430] },
  { char: '!', from: [662, 452] },
  { char: '+', from: [622, 438] },
];

export function drawBookLetters(ctx: Ctx, reaction: SpotReaction): void {
  if (reaction.level <= 0) return;
  const show = showPhase(reaction.age, 2.6, 0.1);
  LETTERS.forEach(({ char, from: [x, y] }, i) => {
    const phase = (show + i / LETTERS.length) % 1;
    glyph(
      ctx,
      char,
      x + 8 * Math.sin(phase * TAU + i),
      y - 70 * phase,
      16 + 5 * hash01(i + 7),
      0.3 * Math.sin(phase * 4 + i),
      reaction.level * bump(phase, 0, 1),
    );
  });
}

// ----- the trophy: a gleam sweeps over it and it sparkles -----

const TROPHY_SPARKLES: readonly Point[] = [
  [177, 247],
  [230, 251],
  [214, 236],
  [188, 291],
];

export function drawTrophyShine(ctx: Ctx, t: number, reaction: SpotReaction): void {
  if (reaction.level <= 0) return;
  const level = reaction.level;
  addGlow(ctx, 202, 266, 42, '#FFE08A', 0.28 * level);
  const sweep = showPhase(reaction.age, 2.2, 0.4) / 0.45;
  if (sweep < 1) {
    ctx.save();
    // the bowl (under the curve of its rim) and the stem
    ctx.beginPath();
    ctx.ellipse(202, 252, 20, 3.5, 0, Math.PI, 0);
    ctx.bezierCurveTo(222, 268, 212, 280, 202, 281);
    ctx.bezierCurveTo(192, 280, 182, 268, 182, 252);
    ctx.rect(198, 279, 8, 10);
    ctx.clip();
    // a soft slanted band of light, brightest in its middle
    ctx.translate(172 + 62 * sweep, 270);
    ctx.transform(1, 0, -0.3, 1, 0, 0);
    const gleam = ctx.createLinearGradient(-11, 0, 11, 0);
    gleam.addColorStop(0, 'rgba(255,252,226,0)');
    gleam.addColorStop(0.5, `rgba(255,252,226,${0.75 * level})`);
    gleam.addColorStop(1, 'rgba(255,252,226,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gleam;
    ctx.fillRect(-11, -31, 22, 62);
    ctx.restore();
  }
  TROPHY_SPARKLES.forEach(([x, y], i) => {
    const k = (showPhase(reaction.age, 1.5, 0.3) + i / TROPHY_SPARKLES.length) % 1;
    const size = bump(k, 0, 1);
    sparkle(ctx, x, y, 7 * size, k * 2 + t * 0.6, '#FFF6C8', level * size);
  });
}

// ----- the portrait: Pufek in it blushes and hearts float up -----

const PORTRAIT_CHEEKS: readonly Point[] = [
  [100, 263.5],
  [126, 263.5],
];
const PORTRAIT_TOP: Point = [112, 222];

export function drawPortraitLove(ctx: Ctx, reaction: SpotReaction): void {
  if (reaction.level <= 0) return;
  for (const [x, y] of PORTRAIT_CHEEKS) {
    ctx.beginPath();
    ctx.ellipse(x, y, 4.5, 2.6, 0, 0, TAU);
    fill(ctx, `rgba(255,120,150,${0.55 * reaction.level})`);
  }
  floatHearts(ctx, PORTRAIT_TOP, 40, 34, 10, reaction, 1.9);
}

// ----- the treasure map: the trail lights up towards the X -----

const MAP_TRAIL: readonly Point[] = [
  [183, 172],
  [195, 167],
  [206, 162],
  [217, 159],
];
const MAP_X: Point = [229, 160];

export function drawMapTrail(ctx: Ctx, t: number, reaction: SpotReaction): void {
  if (reaction.level <= 0) return;
  const level = reaction.level;
  const walk = showPhase(reaction.age, 1.6, 0.7);
  MAP_TRAIL.forEach(([x, y], i) => {
    const lit = bump(walk * 1.5 - i * 0.16, 0, 0.55);
    addGlow(ctx, x, y, 12, '#FFD36B', 0.7 * lit * level);
    dot(ctx, x, y, 1.8, `rgba(255,240,190,${lit * level})`);
  });
  addGlow(ctx, ...MAP_X, 26, '#FF5A4A', (0.4 + 0.2 * wave(t, 2)) * level);
  const ring = showPhase(reaction.age, 1.2, 0.5);
  ctx.beginPath();
  ctx.arc(...MAP_X, 6 + 18 * ring, 0, TAU);
  stroke(ctx, `rgba(255,214,120,${(1 - ring) * 0.9 * level})`, 2);
  sparkle(ctx, MAP_X[0] + 10, MAP_X[1] - 10, 5 + 2 * wave(t, 3), 0.4, '#FFF6C8', level);
}

// ----- the clock: music notes float out of it -----

const NOTE_SOURCES: readonly { readonly from: Point; readonly drift: number }[] = [
  { from: [438, 116], drift: 18 },
  { from: [336, 120], drift: -18 },
  { from: [420, 96], drift: 10 },
];

export function drawClockNotes(ctx: Ctx, reaction: SpotReaction): void {
  if (reaction.level <= 0) return;
  const show = showPhase(reaction.age, 2.1, 0.2);
  NOTE_SOURCES.forEach(({ from: [x, y], drift }, i) => {
    const phase = (show + i / NOTE_SOURCES.length) % 1;
    musicNote(
      ctx,
      x + drift * phase + 4 * Math.sin(phase * TAU * 1.5),
      y - 52 * phase,
      16,
      0.3 * Math.sin(phase * TAU + i),
      reaction.level * bump(phase, 0, 1),
    );
  });
}

// ----- Pufek: hearts above his head -----

const PUFEK_HEAD_TOP: Point = [412, 414];

export function drawPufekHearts(
  ctx: Ctx,
  reaction: SpotReaction,
  from: Point = PUFEK_HEAD_TOP,
): void {
  floatHearts(ctx, from, 84, 70, 18, reaction, 1.8);
}

/** Three hearts rising from `from`, spread over `spread` and rising `rise`, again and again. */
function floatHearts(
  ctx: Ctx,
  [x, y]: Point,
  spread: number,
  rise: number,
  size: number,
  reaction: SpotReaction,
  period: number,
): void {
  if (reaction.level <= 0) return;
  const show = showPhase(reaction.age, period, 0.35);
  for (let i = 0; i < 3; i++) {
    const phase = (show + i / 3) % 1;
    heart(
      ctx,
      x + (i - 1) * (spread / 2) + 5 * Math.sin(phase * TAU + i * 2),
      y - rise * phase,
      size * (0.8 + 0.3 * phase),
      reaction.level * bump(phase, 0, 1),
    );
  }
}

// ----- the desk lamp: a beam of light falls on the desk -----

/** The shade's open rim (left and right end) and the desk below it. */
const LAMP_RIM: readonly [Point, Point] = [
  [664, 404],
  [722, 444],
];
const DESK_Y = 506;
const LAMP_BULB: Point = [692, 422];

export function drawLampBeam(ctx: Ctx, t: number, power: number): void {
  if (power <= 0) return;
  const [[ax, ay], [bx, by]] = LAMP_RIM;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(706, DESK_Y);
  ctx.lineTo(560, DESK_Y);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(...LAMP_BULB, 622, DESK_Y);
  gradient.addColorStop(0, `rgba(255,220,140,${0.34 * power})`);
  gradient.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 9; i++) {
    const k = (t * 0.12 + hash01(i + 30)) % 1;
    const x = 590 + 105 * hash01(i + 31) + 6 * Math.sin(t + i);
    const y = 440 + 62 * k;
    dot(ctx, x, y, 1.1, `rgba(255,244,200,${0.8 * power * bump(k, 0, 1)})`);
  }
  addGlow(ctx, ...LAMP_BULB, 60, '#FFE6A0', 0.45 * power);
}

/** A lamp switched on in a hurry: on, off, on, a wobble, on. */
export function switchOn(age: number): number {
  if (!Number.isFinite(age)) return 1;
  if (age < 0.07) return 1;
  if (age < 0.15) return 0.1;
  if (age < 0.25) return 1;
  if (age < 0.3) return 0.45;
  return 1;
}

// ----- easing -----

function easeOut(x: number): number {
  return 1 - (1 - x) * (1 - x);
}

function easeInOut(x: number): number {
  return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x);
}

/** Overshoots a little and settles: things that pop. */
function backOut(x: number): number {
  const c = 1.70158;
  const k = x - 1;
  return 1 + (c + 1) * k * k * k + c * k * k;
}

/** Shared by the clock: eases its hands round one full turn. */
export function spinTurn(age: number): number {
  const turn = showOnce(age, 1.4);
  return turn >= 1 ? 0 : easeInOut(turn) * TAU;
}

