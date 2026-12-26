import burstUrl from '../../assets/golem/fx-burst.webp';
import bannerUrl from '../../assets/golem/fx-banner.webp';
import chip0 from '../../assets/golem/fx-chip-0.webp';
import chip1 from '../../assets/golem/fx-chip-1.webp';
import chip2 from '../../assets/golem/fx-chip-2.webp';
import chip3 from '../../assets/golem/fx-chip-3.webp';
import chip4 from '../../assets/golem/fx-chip-4.webp';
import mush0 from '../../assets/golem/fx-mush-0.webp';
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
import glowUrl from '../../assets/golem/golem-glow.webp';
import golemUrl from '../../assets/golem/golem.webp';
import hpBarUrl from '../../assets/golem/hp-bar.webp';
import hpFillUrl from '../../assets/golem/hp-fill.png';
import lanternBarUrl from '../../assets/golem/lantern-bar.webp';
import lanternFillUrl from '../../assets/golem/lantern-fill.webp';
import lanternUrl from '../../assets/golem/lantern.webp';
import shieldBarUrl from '../../assets/golem/shield-bar.webp';
import shieldFillUrl from '../../assets/golem/shield-fill.png';
import elixirUrl from '../../assets/golem/skill-elixir.webp';
import frostUrl from '../../assets/golem/skill-frost.webp';
import sparkSkillUrl from '../../assets/golem/skill-spark.webp';
import type { GolemSkill } from '../../domain/expedition/golemFight';

/*
 * The pictures of Mszysty Strażnik and where things are on them, as cut by
 * art/v33/golem_assets.py from the player's mock-up (docs/golem/). Sizes are in the pictures'
 * own pixels; places on the monster are fractions of its picture.
 */

export const GOLEM_ART = {
  dungeon: dungeonUrl,
  golem: { url: golemUrl, w: 1000, h: 1145 },
  /** The shield's glow: the monster's outline, padded on every side by this much of its size. */
  glow: { url: glowUrl, padX: 0.0643, padY: 0.0571 },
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
} as const;

/** The monster's runes, where the weak point lights up (fractions of its picture). */
export const RUNES: readonly { readonly x: number; readonly y: number }[] = [
  { x: 0.537, y: 0.4 }, // chest, right
  { x: 0.325, y: 0.386 }, // chest, left
  { x: 0.166, y: 0.236 }, // shoulder, left
  { x: 0.667, y: 0.293 }, // shoulder, right (under the moss)
  { x: 0.063, y: 0.516 }, // forearm, left
  { x: 0.92, y: 0.518 }, // forearm, right
  { x: 0.049, y: 0.65 }, // fist, left
  { x: 0.913, y: 0.661 }, // fist, right
];

/** Where a spell or a poison lands when there is no weak point: the middle of the chest. */
export const CHEST = { x: 0.43, y: 0.42 } as const;

/**
 * Where the monster is solid, in a 30-wide grid over its picture (one cell of slack around it),
 * so taps between its legs or above its arms miss.
 */
const HIT_MAP = [
  '.........#########............',
  '........##########.#####......',
  '........#################.....',
  '.......###################....',
  '......####################....',
  '....#######################...',
  '...########################...',
  '...########################...',
  '..##########################..',
  '..##########################..',
  '..##########################..',
  '..##########################..',
  '..###########################.',
  '.#############################',
  '.#############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############################',
  '##############.###############',
  '..###########...#############.',
  '......#######...########......',
  '......#######...########......',
  '.....########...#########.....',
  '....#########....########.....',
  '....#########....########.....',
  '....#########....########.....',
  '....#######......########.....',
];

/** Whether a point (fractions of the monster's picture) is on the monster. */
export function onGolem(x: number, y: number): boolean {
  if (x < 0 || x >= 1 || y < 0 || y >= 1) return false;
  const row = HIT_MAP[Math.floor(y * HIT_MAP.length)];
  return row?.[Math.floor(x * row.length)] === '#';
}
