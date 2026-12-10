import keyringUrl from '../../assets/rooms/cellar-keyring.webp';
import cellarPaintingUrl from '../../assets/rooms/cellar.webp';
import { bump, hash01, hashRange, loopPhase, TAU, wave } from '../core/math';
import { addGlow, dot, rotateAround, sparkle, vignette, type Ctx, type Point } from '../core/paint';
import { picture } from '../core/picture';
import type { Rect, Scene } from '../core/scene';
import { drawPufek } from '../creature/paintedPufek';
import { blink, drawStandIn, ROOM_HEIGHT, ROOM_WIDTH, type RoomSceneProps } from './common';

/*
 * The cellar is a painted picture (1 scene unit = 2 px of the 1560 × 1920 image).
 * Drawn on top, at places measured on the painting: the glowing passage down to the
 * dungeons, crystals, the lantern, the key ring on the wall, glittering treasure and Pufek
 * ready for an expedition. The passage can be tapped (it leads to the dungeons), and so can
 * the key ring (it shows the keys); pointed at, they glow brighter.
 */

export interface CellarSceneProps extends RoomSceneProps {
  /** The way down is pointed at. */
  readonly highlight?: boolean;
  /** The key ring on the wall is pointed at. */
  readonly keyringHighlight?: boolean;
}

/** The open door and the arch over the stairs — also the tappable way to the dungeons. */
export const CELLAR_DOOR: Rect = { x: 214, y: 232, width: 300, height: 455 };

/**
 * The tag of the way down hangs in the purple light of the passage, above Pufek's hat
 * (fractions of the door's box). At the bottom of the box it would cover Pufek's face, and
 * any higher it would slip under the top bar on short phones.
 */
export const CELLAR_DOOR_TAG: readonly [number, number] = [0.6, 0.52];

/**
 * The key ring (the player's picture, 300 × 303 px) hangs on the wall under the chains: its
 * leather strap is riveted to the middle of the iron plate above the cell door.
 */
const KEYRING: Rect = { x: 562.5, y: 337, width: 120, height: 121.2 };
/** The rivet: the ring sways a little around it. */
const KEYRING_RIVET: Point = [621.5, 344];
/** The legendary key's gem: besides glowing, it twinkles now and then. */
const LEGENDARY_GEM: Point = [649, 397];
/** The gems of the rare, epic and legendary keys, and the colour each one glows. */
const KEY_GEMS: readonly (readonly [Point, string])[] = [
  [[607, 405], '#8CCBFF'],
  [[630, 409], '#D59CFF'],
  [LEGENDARY_GEM, '#FFD36B'],
];
/** Twinkles around the keys while the key ring is pointed at. */
const KEYRING_SPARKLES: readonly Point[] = [
  [589, 398],
  [618, 383],
  [664, 380],
  [676, 418],
  [640, 440],
  [598, 446],
];

/** The tappable place around the key ring: a little bigger than the keys, for fingers. */
export const CELLAR_KEYRING: Rect = { x: 558, y: 334, width: 128, height: 126 };

/** Its tag hangs just under the keys (fractions of the spot), so it never hides them. */
export const CELLAR_KEYRING_TAG: readonly [number, number] = [0.5, 1.22];

export const cellarScene: Scene<CellarSceneProps> = {
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
  draw: drawCellar,
};

const painting = picture(cellarPaintingUrl);
const keyring = picture(keyringUrl);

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
  drawKeyring(ctx, t, props.keyringHighlight === true);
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

/**
 * The key ring sways a hair around its rivet; the gems of the magic keys glow softly and the
 * legendary one twinkles now and then. Pointed at, all of them shine brighter, among sparkles.
 */
function drawKeyring(ctx: Ctx, t: number, highlight: boolean): void {
  ctx.save();
  rotateAround(ctx, KEYRING_RIVET, 0.012 * Math.sin((TAU * t) / 5.5));
  const { x, y, width, height } = KEYRING;
  keyring.draw(ctx, x, y, width, height);
  ctx.restore();
  KEY_GEMS.forEach(([[gx, gy], colour], i) => {
    const breath = 0.5 + 0.5 * wave(t, 0.4, i * 0.7);
    addGlow(
      ctx,
      gx,
      gy,
      highlight ? 26 : 17,
      colour,
      highlight ? 0.3 + 0.1 * breath : 0.1 + 0.08 * breath,
    );
  });
  const [lx, ly] = LEGENDARY_GEM;
  const k = loopPhase(t, 0.3);
  sparkle(ctx, lx + 4, ly - 6, 7, k, '#FFFBEA', bump(k, 0, 0.25));
  if (!highlight) return;
  KEYRING_SPARKLES.forEach(([sx, sy], i) => {
    const phase = loopPhase(t, 0.9, i / KEYRING_SPARKLES.length);
    sparkle(ctx, sx, sy, 5 + 4 * phase, 0.6 * phase, '#FFF6E0', bump(phase, 0, 1));
  });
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
