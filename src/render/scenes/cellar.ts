import keeperUrl from '../../assets/guardians/keeper.webp';
import chainsUrl from '../../assets/rooms/cellar-chains.webp';
import keyringUrl from '../../assets/rooms/cellar-keyring.webp';
import cellarPaintingUrl from '../../assets/rooms/cellar.webp';
import {
  bump,
  clamp,
  easeInOut,
  easeOut,
  hash01,
  hashRange,
  lerp,
  loopPhase,
  progress,
  TAU,
  wave,
} from '../core/math';
import {
  addGlow,
  aroundPoint,
  dot,
  ellipse,
  fade,
  fill,
  rotateAround,
  sparkle,
  vignette,
  type Ctx,
  type Point,
} from '../core/paint';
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
 *
 * Until Pufek beats him, Klucznik the troll stands in front of the door, the door and the key
 * ring are chained shut, and Pufek waits to one side. When he is beaten the chains drop, the
 * troll fades away and Pufek walks up to the door.
 */

export interface CellarSceneProps extends RoomSceneProps {
  /** The way down is pointed at. */
  readonly highlight?: boolean;
  /** The key ring on the wall is pointed at. */
  readonly keyringHighlight?: boolean;
  /** Klucznik stands in front of the door, and the chains are on. */
  readonly keeper?: boolean;
  /** Klucznik is pointed at. */
  readonly keeperHighlight?: boolean;
  /** When he was beaten (scene time, s): the chains drop and he fades away from then on. */
  readonly freedAt?: number | null;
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

/**
 * Klucznik (his picture is 1000 × 1218 px) stands in front of the door with his feet on the
 * floor, his body over the middle of the doorway, so the padlock of the chains shows above his
 * horns. His staff reaches to the left, his key ring to the right.
 */
const KEEPER: Rect = { x: 197, y: 400, width: 369.5, height: 450 };
/** Under his feet: the shadow, and the point he breathes from. */
const KEEPER_FEET: Point = [385, 848];
/** His lantern's flame, which flickers like the cellar's own. */
const KEEPER_FLAME: Point = [468, 695];
/** The tappable place over his body (his staff's head and the keys' ends left out). */
export const CELLAR_KEEPER: Rect = { x: 232, y: 432, width: 324, height: 418 };
/** His tag hangs low on his apron (fractions of the spot), clear of his face and padlocks. */
export const CELLAR_KEEPER_TAG: readonly [number, number] = [0.52, 0.84];

/**
 * The chains (640 × 535 px, crossing at a padlock): hung by the padlock in the doorway, above
 * Klucznik's horns, and smaller over the key ring.
 */
const CHAINS_RATIO = 535 / 640;
const CHAINS_PADLOCK: Point = [0.4854, 0.6192];
const DOOR_CHAINS = { padlock: [393, 402] as Point, width: 252 };
const KEYRING_CHAINS = { padlock: [622, 404] as Point, width: 142 };
/**
 * Once he is beaten (from `freedAt`, a moment after his fight's window closes): how long the
 * chains take to drop and the troll to fade, and when Pufek walks up to the door (s).
 */
const FREED_CHAINS_S = 1.4;
const FREED_KEEPER_S = 1.2;
const FREED_WALK = { from: 0.9, to: 2.1 } as const;

export const cellarScene: Scene<CellarSceneProps> = {
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
  draw: drawCellar,
};

const painting = picture(cellarPaintingUrl);
const keyring = picture(keyringUrl);
const keeperPicture = picture(keeperUrl);
const chains = picture(chainsUrl);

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
/** While Klucznik blocks the door, Pufek waits to the left of him, looking up at him. */
const PUFEK_WAITING: Point = [128, 886];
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
  const keeper = props.keeper === true;
  // since he was beaten, in seconds: the chains drop, he fades, Pufek walks to the door. A still
  // picture (reduced motion) has a time of its own, far from the moment: it shows them gone.
  let since = keeper ? -Infinity : props.freedAt != null ? t - props.freedAt : Infinity;
  if (!keeper && since < -1) since = Infinity;
  drawPassage(ctx, t, props.highlight === true && !keeper);
  addGlow(ctx, ...CRYSTALS, 90, '#8FD8FF', 0.2 + 0.12 * wave(t, 1));
  const flicker = 0.5 + 0.3 * wave(t, 5) + 0.2 * wave(t, 11, 1.7);
  addGlow(ctx, ...LANTERN_FLAME, 60 + 10 * flicker, '#FFC46B', 0.25 + 0.2 * flicker);
  const chainsDrop = clamp(since / FREED_CHAINS_S);
  if (chainsDrop < 1) drawChains(ctx, DOOR_CHAINS, chainsDrop, 0);
  drawKeyring(ctx, t, props.keyringHighlight === true && !keeper);
  if (chainsDrop < 1) drawChains(ctx, KEYRING_CHAINS, chainsDrop, 1);
  drawTreasure(ctx, t);
  const gone = clamp(since / FREED_KEEPER_S);
  if (gone < 1) drawKeeper(ctx, t, flicker, gone, props.keeperHighlight === true && keeper);
  if (props.showCreature !== false) {
    drawExplorer(ctx, t, props, progress(since, FREED_WALK.from, FREED_WALK.to));
  }
  vignette(ctx, ROOM_WIDTH, ROOM_HEIGHT, 0.32, 393, 480, '20,10,40');
}

/**
 * The chains crossing at their padlock, hung by it. `drop` 0 … 1: once Klucznik is beaten they
 * slip down and fade away, swinging a little (`side` sends the two sets different ways).
 */
function drawChains(
  ctx: Ctx,
  { padlock, width }: { readonly padlock: Point; readonly width: number },
  drop: number,
  side: number,
): void {
  if (!chains.ready) return;
  const height = width * CHAINS_RATIO;
  const fall = drop * drop;
  const [px, py] = padlock;
  ctx.save();
  fade(ctx, 1 - clamp(drop) ** 1.6);
  ctx.translate(0, fall * 140);
  rotateAround(ctx, padlock, (side === 0 ? -1 : 1) * 0.12 * easeOut(clamp(drop * 1.4)));
  chains.draw(ctx, px - CHAINS_PADLOCK[0] * width, py - CHAINS_PADLOCK[1] * height, width, height);
  ctx.restore();
}

/**
 * Klucznik breathes slowly, his lantern flickers; pointed at, a warm light rises behind him.
 * `gone` 0 … 1: beaten, he sinks a little and fades away among sparkles.
 */
function drawKeeper(ctx: Ctx, t: number, flicker: number, gone: number, highlight: boolean): void {
  if (!keeperPicture.ready) return;
  const [fx, fy] = KEEPER_FEET;
  const g = clamp(gone);
  if (highlight) addGlow(ctx, fx, fy - 220, 280, '#FFD9A0', 0.3 + 0.08 * wave(t, 1));
  ctx.save();
  fade(ctx, 1 - easeInOut(g));
  ellipse(ctx, fx + 6, fy + 2, 146, 22);
  fill(ctx, 'rgba(36,26,63,0.28)');
  ctx.translate(0, g * 24);
  aroundPoint(ctx, KEEPER_FEET, () => ctx.scale(1, 1 + 0.008 * Math.sin((TAU * t) / 3.2)));
  const { x, y, width, height } = KEEPER;
  keeperPicture.draw(ctx, x, y, width, height);
  ctx.restore();
  addGlow(ctx, ...KEEPER_FLAME, 34 + 6 * flicker, '#FFC46B', (0.22 + 0.18 * flicker) * (1 - g));
  if (g <= 0) return;
  for (let i = 0; i < 7; i++) {
    const k = clamp(g * 1.3 - i * 0.06);
    const sx = x + width * hashRange(i + 900, 0.15, 0.85);
    const sy = y + height * hashRange(i + 901, 0.1, 0.8) - k * 40;
    sparkle(ctx, sx, sy, 10 + 8 * k, k, '#FFF6E0', bump(k, 0, 1));
  }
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

/**
 * Pufek, ready for an expedition, looking at the way down — or, while Klucznik blocks it,
 * waiting to one side and looking up at him. `walk` 0 … 1 takes him from there to the door.
 */
function drawExplorer(ctx: Ctx, t: number, props: CellarSceneProps, walk: number): void {
  const step = easeInOut(clamp(walk));
  const x = lerp(PUFEK_WAITING[0], PUFEK_FEET[0], step);
  const y = lerp(PUFEK_WAITING[1], PUFEK_FEET[1], step) - 10 * bump(clamp(walk), 0, 1);
  const look: Point = [lerp(0.55, 0.1, step), lerp(-0.45, -0.35, step)];
  drawPufek(ctx, x, y, 1.15, props.creature, { t, look, blink: blink(t, 0.8) });
}
