import burstUrl from '../../assets/golem/fx-burst.webp';
import bannerUrl from '../../assets/golem/fx-banner.webp';
import chip0 from '../../assets/golem/fx-chip-0.webp';
import chip1 from '../../assets/golem/fx-chip-1.webp';
import chip2 from '../../assets/golem/fx-chip-2.webp';
import chip3 from '../../assets/golem/fx-chip-3.webp';
import chip4 from '../../assets/golem/fx-chip-4.webp';
import mush0 from '../../assets/golem/fx-mush-0.webp';
import orbBurstUrl from '../../assets/golem/fx-orb-burst.webp';
import orbUrl from '../../assets/golem/fx-orb.webp';
import runeNodeUrl from '../../assets/golem/fx-rune-node.webp';
import shotUrl from '../../assets/golem/fx-shot.webp';
import mush1 from '../../assets/golem/fx-mush-1.webp';
import shard0 from '../../assets/golem/fx-shard-0.webp';
import shard1 from '../../assets/golem/fx-shard-1.webp';
import shard2 from '../../assets/golem/fx-shard-2.webp';
import shard3 from '../../assets/golem/fx-shard-3.webp';
import shard4 from '../../assets/golem/fx-shard-4.webp';
import shard5 from '../../assets/golem/fx-shard-5.webp';
import shard6 from '../../assets/golem/fx-shard-6.webp';
import shard7 from '../../assets/golem/fx-shard-7.webp';
import shard8 from '../../assets/golem/fx-shard-8.webp';
import shard9 from '../../assets/golem/fx-shard-9.webp';
import shard10 from '../../assets/golem/fx-shard-10.webp';
import shard11 from '../../assets/golem/fx-shard-11.webp';
import shard12 from '../../assets/golem/fx-shard-12.webp';
import slimeUrl from '../../assets/golem/fx-slime.webp';
import sparkUrl from '../../assets/golem/fx-spark.webp';
import twinkleUrl from '../../assets/golem/fx-twinkle.webp';
import comboUrl from '../../assets/golem/combo-badge.webp';
import crosshairUrl from '../../assets/golem/crosshair.webp';
import dungeonUrl from '../../assets/golem/dungeon.webp';
import hpBarUrl from '../../assets/golem/hp-bar.webp';
import hpFillUrl from '../../assets/golem/hp-fill.png';
import lanternBarUrl from '../../assets/golem/lantern-bar.webp';
import lanternFillUrl from '../../assets/golem/lantern-fill.webp';
import lanternUrl from '../../assets/golem/lantern.webp';
import shieldBarUrl from '../../assets/golem/shield-bar.webp';
import shieldFillUrl from '../../assets/golem/shield-fill.png';
import turnAttackUrl from '../../assets/golem/turn-attack.webp';
import turnDarkUrl from '../../assets/golem/turn-dark.webp';
import turnHealUrl from '../../assets/golem/turn-heal.webp';
import turnHiddenUrl from '../../assets/golem/turn-hidden.webp';
import turnTurboUrl from '../../assets/golem/turn-turbo.webp';
import turnVolleyUrl from '../../assets/golem/turn-volley.webp';
import turnsRingUrl from '../../assets/golem/turns-ring.webp';
import turnsTopUrl from '../../assets/golem/turns-top.webp';
import turnsTrackUrl from '../../assets/golem/turns-track.webp';
import elixirUrl from '../../assets/golem/skill-elixir.webp';
import frostUrl from '../../assets/golem/skill-frost.webp';
import sparkSkillUrl from '../../assets/golem/skill-spark.webp';
import beetleGlowUrl from '../../assets/guardians/beetle-glow.webp';
import beetleUrl from '../../assets/guardians/beetle.webp';
import dragonGlowUrl from '../../assets/guardians/dragon-glow.webp';
import dragonUrl from '../../assets/guardians/dragon.webp';
import forgeGlowUrl from '../../assets/guardians/forge-glow.webp';
import forgeUrl from '../../assets/guardians/forge.webp';
import golemGlowUrl from '../../assets/guardians/golem-glow.webp';
import golemUrl from '../../assets/guardians/golem.webp';
import keeperGlowUrl from '../../assets/guardians/keeper-glow.webp';
import keeperUrl from '../../assets/guardians/keeper.webp';
import mushroomGlowUrl from '../../assets/guardians/mushroom-glow.webp';
import mushroomUrl from '../../assets/guardians/mushroom.webp';
import type { GolemSkill, GuardianId } from '../../domain/expedition/golemFight';
import type { TurnKind } from '../../domain/expedition/guardianTurns';
import { GUARDIAN_SHAPES } from './guardianShapes';
import { KEEPER_SHAPE } from './keeperShape';

/*
 * The pictures of the guardians' clicker and where things are on them: the screen's pieces cut
 * by art/v33/golem_assets.py from the player's mock-up, the guardians by
 * art/v34/guardians_assets.py, the pictures of their moves by art/v37/guardian_moves_assets.py,
 * the turn bar by art/v39/turn_bar_assets.py (sources in docs/golem/). Sizes are in the pictures'
 * own pixels; places on a guardian are fractions of its picture.
 */

export const GOLEM_ART = {
  dungeon: dungeonUrl,
  crosshair: crosshairUrl,
  hpBar: { url: hpBarUrl, fill: hpFillUrl, w: 518, h: 79, inner: [11, 15, 506, 64] },
  shieldBar: { url: shieldBarUrl, fill: shieldFillUrl, w: 516, h: 39, inner: [9, 11, 506, 26] },
  combo: { url: comboUrl, w: 372, h: 102, text: [100, 13, 333, 77] },
  lantern: {
    bar: { url: lanternBarUrl, w: 1406, h: 150, inner: [23, 28, 1382, 120] },
    fill: { url: lanternFillUrl, w: 622, h: 93 },
    icon: { url: lanternUrl, w: 200, h: 204, x: 7, y: -25 },
  },
  skills: { spark: sparkSkillUrl, elixir: elixirUrl, frost: frostUrl } satisfies Readonly<
    Record<GolemSkill, string>
  >,
  /** The spark with its trail: from the tail (bottom left) to the burst at its head. */
  spark: { url: sparkUrl, w: 590, h: 701, head: [386.3, 191.3], tail: [66, 648] },
  burst: { url: burstUrl, w: 461, h: 461 },
  banner: { url: bannerUrl, w: 445, h: 245 },
  slime: { url: slimeUrl, w: 184, h: 227 },
  twinkle: { url: twinkleUrl, w: 85, h: 90 },
  shards: [
    { url: shard0, w: 95, h: 123 },
    { url: shard1, w: 103, h: 76 },
    { url: shard2, w: 100, h: 88 },
    { url: shard3, w: 90, h: 70 },
    { url: shard4, w: 72, h: 99 },
    { url: shard5, w: 63, h: 79 },
    { url: shard6, w: 94, h: 68 },
    { url: shard7, w: 81, h: 65 },
    { url: shard8, w: 54, h: 43 },
    { url: shard9, w: 65, h: 69 },
    { url: shard10, w: 63, h: 63 },
    { url: shard11, w: 46, h: 36 },
    { url: shard12, w: 74, h: 63 },
  ],
  chips: [
    { url: chip0, w: 38, h: 48 },
    { url: chip1, w: 45, h: 48 },
    { url: chip2, w: 34, h: 41 },
    { url: chip3, w: 34, h: 30 },
    { url: chip4, w: 29, h: 25 },
  ],
  mushrooms: [
    { url: mush0, w: 95, h: 111 },
    { url: mush1, w: 74, h: 74 },
  ],
  /** A healing orb in its ring, and the green burst of a popped one. */
  orb: { url: orbUrl, w: 255, h: 256 },
  orbBurst: { url: orbBurstUrl, w: 379, h: 384 },
  /** A node of a rune: a cyan star in its ring. */
  runeNode: { url: runeNodeUrl, w: 191, h: 192 },
  /** An amethyst shard flying tip first: its tip, its trail's end and its middle (fractions). */
  shot: {
    url: shotUrl,
    w: 320,
    h: 315,
    tip: [0.081, 0.914],
    tail: [0.966, 0.032],
    middle: [0.3, 0.7],
  },
  /**
   * The turn bar: the track (its four rings painted over: they ride with the icons), the TERAZ
   * medallion and the closed end ring drawn over the icons (`top`, the track's size), one ring to
   * ride with an icon (its hole is `hole` of its half side) and the turns' round paintings. Places
   * are in the track's pixels: the medallion's hole, the four rings' holes, the end ring's inside.
   */
  turns: {
    track: turnsTrackUrl,
    top: turnsTopUrl,
    w: 1200,
    h: 258,
    /** The track's lower edge (only the TERAZ plate hangs below it, on the left). */
    bottom: 232,
    now: { x: 127, y: 130, r: 65.1 },
    slots: [364.6, 558.1, 751.6, 944.6],
    slotY: 131.7,
    slotR: 56.7,
    end: { x: 1138, y: 131.6, r: 32.6 },
    ring: { url: turnsRingUrl, hole: 0.8216 },
    icons: {
      attack: turnAttackUrl,
      turbo: turnTurboUrl,
      heal: turnHealUrl,
      volley: turnVolleyUrl,
      dark: turnDarkUrl,
    } satisfies Readonly<Record<TurnKind, string>>,
    hidden: turnHiddenUrl,
  },
} as const;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface GuardianArt {
  readonly url: string;
  readonly w: number;
  readonly h: number;
  /** The shield's glow: the outline, padded on every side by this much of the glow's size. */
  readonly glow: { readonly url: string; readonly padX: number; readonly padY: number };
  /** Its glowing spots, where the weak point lights up (as many as the guardian's `spots`). */
  readonly spots: readonly Point[];
  /** Where spells land when no weak point is lit, and where poison and regrowth show. */
  readonly chest: Point;
  /** The most it may fill of the dungeon's width, and of the room left above the panel. */
  readonly fit: { readonly w: number; readonly h: number };
  /** The colour of its land: a tint over the dungeon and the motes floating in it. */
  readonly mood: string | null;
  /** Where its shards fly from, and the filter that colours them (amethyst as drawn). */
  readonly muzzle: Point;
  readonly shot: string;
}

export const GUARDIAN_ART: Readonly<Record<GuardianId, GuardianArt>> = {
  golem: {
    url: golemUrl,
    w: 1000,
    h: 1145,
    glow: { url: golemGlowUrl, padX: 0.0643, padY: 0.0571 },
    spots: [
      { x: 0.537, y: 0.4 }, // chest, right
      { x: 0.325, y: 0.386 }, // chest, left
      { x: 0.166, y: 0.236 }, // shoulder, left
      { x: 0.667, y: 0.293 }, // shoulder, right (under the moss)
      { x: 0.063, y: 0.516 }, // forearm, left
      { x: 0.92, y: 0.518 }, // forearm, right
      { x: 0.049, y: 0.65 }, // fist, left
      { x: 0.913, y: 0.661 }, // fist, right
    ],
    chest: { x: 0.43, y: 0.42 },
    fit: { w: 0.9, h: 1 },
    mood: null,
    muzzle: { x: 0.913, y: 0.6 },
    shot: 'hue-rotate(175deg) saturate(0.75)',
  },
  mushroom: {
    url: mushroomUrl,
    w: 845,
    h: 801,
    glow: { url: mushroomGlowUrl, padX: 0.0927, padY: 0.0968 },
    spots: [
      { x: 0.453, y: 0.451 }, // eye, left
      { x: 0.632, y: 0.449 }, // eye, right
      { x: 0.151, y: 0.71 }, // the lantern on its staff
      { x: 0.335, y: 0.106 }, // little mushrooms on the cap, left
      { x: 0.85, y: 0.121 }, // little mushrooms on the cap, right
      { x: 0.861, y: 0.538 }, // little mushrooms on its side
      { x: 0.56, y: 0.78 }, // belly
    ],
    chest: { x: 0.55, y: 0.66 },
    fit: { w: 0.7, h: 0.78 },
    mood: '#5ac8ff',
    muzzle: { x: 0.62, y: 0.14 },
    shot: 'hue-rotate(-60deg) saturate(1.2)',
  },
  beetle: {
    url: beetleUrl,
    w: 1000,
    h: 897,
    glow: { url: beetleGlowUrl, padX: 0.0619, padY: 0.068 },
    spots: [
      { x: 0.596, y: 0.485 }, // rune on the shoulder
      { x: 0.643, y: 0.754 }, // rune on the right front leg
      { x: 0.14, y: 0.708 }, // rune on the left front leg
      { x: 0.393, y: 0.629 }, // eye, right
      { x: 0.26, y: 0.636 }, // eye, left
      { x: 0.55, y: 0.2 }, // the big crystal
      { x: 0.27, y: 0.47 }, // the horn
      { x: 0.7, y: 0.3 }, // crystal, right
    ],
    chest: { x: 0.48, y: 0.48 },
    fit: { w: 0.98, h: 0.9 },
    mood: '#b77bff',
    muzzle: { x: 0.55, y: 0.2 },
    shot: 'none',
  },
  forge: {
    url: forgeUrl,
    w: 1000,
    h: 1030,
    glow: { url: forgeGlowUrl, padX: 0.0674, padY: 0.0658 },
    spots: [
      { x: 0.538, y: 0.352 }, // grill of the helmet
      { x: 0.517, y: 0.663 }, // grill of the chest
      { x: 0.433, y: 0.533 }, // eye, left
      { x: 0.604, y: 0.525 }, // eye, right
      { x: 0.806, y: 0.42 }, // flames on the right shoulder
      { x: 0.327, y: 0.412 }, // flames on the left shoulder
      { x: 0.864, y: 0.673 }, // glowing cracks of the right arm
    ],
    chest: { x: 0.52, y: 0.62 },
    fit: { w: 0.88, h: 0.97 },
    mood: '#ff7a2e',
    muzzle: { x: 0.517, y: 0.663 },
    shot: 'hue-rotate(105deg) saturate(1.4)',
  },
  dragon: {
    url: dragonUrl,
    w: 1000,
    h: 1187,
    glow: { url: dragonGlowUrl, padX: 0.0698, padY: 0.06 },
    spots: [
      { x: 0.397, y: 0.565 }, // crack in the chest
      { x: 0.295, y: 0.351 }, // glowing jaws
      { x: 0.293, y: 0.281 }, // eye
      { x: 0.651, y: 0.388 }, // vein on the neck
      { x: 0.655, y: 0.622 }, // vein on the arm
      { x: 0.471, y: 0.85 }, // coil, middle
      { x: 0.741, y: 0.868 }, // coil, right
      { x: 0.919, y: 0.72 }, // tail
    ],
    chest: { x: 0.42, y: 0.6 },
    fit: { w: 0.92, h: 1 },
    mood: '#f2c14e',
    muzzle: { x: 0.295, y: 0.351 },
    shot: 'hue-rotate(125deg) saturate(1.25)',
  },
  // Klucznik, from art/v41/keeper_assets.py: his weak points are his iron and his light
  keeper: {
    url: keeperUrl,
    w: 1000,
    h: 1218,
    glow: { url: keeperGlowUrl, padX: 0.0533, padY: 0.0446 },
    spots: [
      { x: 0.57, y: 0.672 }, // the big padlock on his belt
      { x: 0.31, y: 0.305 }, // the iron shoulder plate
      { x: 0.733, y: 0.655 }, // the lantern on its chain
      { x: 0.122, y: 0.085 }, // the head of his key staff
      { x: 0.875, y: 0.57 }, // the key ring in his hand
      { x: 0.465, y: 0.705 }, // the small padlock
      { x: 0.73, y: 0.305 }, // the stones on his shoulder
      { x: 0.15, y: 0.425 }, // the fist on the staff
    ],
    chest: { x: 0.53, y: 0.5 },
    fit: { w: 0.9, h: 1 },
    mood: null,
    muzzle: { x: 0.875, y: 0.55 },
    shot: 'hue-rotate(115deg) saturate(0.75)',
  },
};

const SHAPES: Readonly<Record<GuardianId, readonly string[]>> = {
  ...GUARDIAN_SHAPES,
  keeper: KEEPER_SHAPE,
};

/** Whether a point (fractions of the guardian's picture) is on the guardian. */
export function onGuardian(id: GuardianId, x: number, y: number): boolean {
  if (x < 0 || x >= 1 || y < 0 || y >= 1) return false;
  const shape = SHAPES[id];
  const row = shape[Math.floor(y * shape.length)];
  return row?.[Math.floor(x * row.length)] === '#';
}
