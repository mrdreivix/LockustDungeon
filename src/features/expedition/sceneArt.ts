import barrel0Url from '../../assets/storeroom/barrel-0.webp';
import barrel1Url from '../../assets/storeroom/barrel-1.webp';
import barrel2Url from '../../assets/storeroom/barrel-2.webp';
import barrel3Url from '../../assets/storeroom/barrel-3.webp';
import bricks0Url from '../../assets/storeroom/bricks-0.webp';
import bricks1Url from '../../assets/storeroom/bricks-1.webp';
import bricks2Url from '../../assets/storeroom/bricks-2.webp';
import bricks3Url from '../../assets/storeroom/bricks-3.webp';
import crate0Url from '../../assets/storeroom/crate-0.webp';
import crate1Url from '../../assets/storeroom/crate-1.webp';
import crate2Url from '../../assets/storeroom/crate-2.webp';
import crate3Url from '../../assets/storeroom/crate-3.webp';
import dustUrl from '../../assets/storeroom/dust.webp';
import junk0Url from '../../assets/storeroom/junk-0.webp';
import junk1Url from '../../assets/storeroom/junk-1.webp';
import junk2Url from '../../assets/storeroom/junk-2.webp';
import junk3Url from '../../assets/storeroom/junk-3.webp';
import quartermasterUrl from '../../assets/quartermaster/room.webp';
import planks0Url from '../../assets/storeroom/planks-0.webp';
import planks1Url from '../../assets/storeroom/planks-1.webp';
import planks2Url from '../../assets/storeroom/planks-2.webp';
import planks3Url from '../../assets/storeroom/planks-3.webp';
import storeroomUrl from '../../assets/storeroom/room.webp';
import shard0Url from '../../assets/storeroom/shard-0.webp';
import shard1Url from '../../assets/storeroom/shard-1.webp';
import shard2Url from '../../assets/storeroom/shard-2.webp';
import shard3Url from '../../assets/storeroom/shard-3.webp';
import shard4Url from '../../assets/storeroom/shard-4.webp';
import splinter0Url from '../../assets/storeroom/splinter-0.webp';
import splinter1Url from '../../assets/storeroom/splinter-1.webp';
import splinter2Url from '../../assets/storeroom/splinter-2.webp';
import splinter3Url from '../../assets/storeroom/splinter-3.webp';
import splinter4Url from '../../assets/storeroom/splinter-4.webp';
import stave0Url from '../../assets/storeroom/stave-0.webp';
import stave1Url from '../../assets/storeroom/stave-1.webp';
import stave2Url from '../../assets/storeroom/stave-2.webp';
import stave3Url from '../../assets/storeroom/stave-3.webp';
import stave4Url from '../../assets/storeroom/stave-4.webp';
import type { StashKind } from '../../domain/expedition/items';
import { GOLEM_ART } from './golemArt';

/*
 * The painted rooms to search (in the test rooms for now): a room's picture and the things on it
 * to dig through, cut from the player's pictures (docs/komnaty/sklad/) by
 * art/v40/storeroom_assets.py (the room, the bricks, the dust),
 * art/v42/storeroom_things_assets.py (the crate, the junk, splinters and shards) and
 * art/v43/storeroom_wood_assets.py (the barrel, the planks, staves); Schowek kwatermistrza's picture
 * by art/v44/quartermaster_assets.py. Sizes are in the pictures' own pixels; places are shares of
 * the room's picture.
 */

/** A bit that flies off a thing dug through: its picture and size. */
export interface ChipArt {
  readonly url: string;
  readonly w: number;
  readonly h: number;
}

/** Something to dig through, tap by tap: its pictures from whole to dug out, all in one box. */
export interface DigLook {
  readonly stages: readonly string[];
  readonly w: number;
  readonly h: number;
  /** How many taps each layer takes before the picture turns into the next, smaller one. */
  readonly tapsPerStage: number;
  /** What flies off it at a tap, and how wide (the least and the most, shares of its width). */
  readonly chips: readonly ChipArt[];
  readonly chipSize: readonly [number, number];
  /** What a tap sounds like: a thud on stone or a knock on wood. */
  readonly knock: 'stone' | 'wood';
  /** Whether stones (or pots) crumble as a layer comes off. */
  readonly crumble: boolean;
}

const SPLINTERS: readonly ChipArt[] = [
  { url: splinter0Url, w: 61, h: 19 },
  { url: splinter1Url, w: 46, h: 16 },
  { url: splinter2Url, w: 36, h: 16 },
  { url: splinter3Url, w: 32, h: 12 },
  { url: splinter4Url, w: 54, h: 31 },
];

const STAVES: readonly ChipArt[] = [
  { url: stave0Url, w: 29, h: 13 },
  { url: stave1Url, w: 26, h: 13 },
  { url: stave2Url, w: 26, h: 13 },
  { url: stave3Url, w: 34, h: 12 },
  { url: stave4Url, w: 26, h: 11 },
];

const SHARDS: readonly ChipArt[] = [
  { url: shard0Url, w: 76, h: 42 },
  { url: shard1Url, w: 30, h: 16 },
  { url: shard2Url, w: 18, h: 12 },
  { url: shard3Url, w: 24, h: 14 },
  { url: shard4Url, w: 22, h: 14 },
];

export const DIG_LOOKS = {
  /**
   * A pile of bricks, three layers from the tallest heap to a ring of stones on dug-up earth,
   * each three taps deep: stone chips fly off it, it thuds, and stones crumble as a layer goes.
   */
  bricks: {
    stages: [bricks0Url, bricks1Url, bricks2Url, bricks3Url],
    w: 560,
    h: 340,
    tapsPerStage: 3,
    chips: GOLEM_ART.chips,
    chipSize: [0.045, 0.075],
    knock: 'stone',
    crumble: true,
  },
  /** An old iron-bound crate, from whole through cracked and holed to smashed open: splinters. */
  crate: {
    stages: [crate0Url, crate1Url, crate2Url, crate3Url],
    w: 420,
    h: 330,
    tapsPerStage: 3,
    chips: SPLINTERS,
    chipSize: [0.045, 0.075],
    knock: 'wood',
    crumble: false,
  },
  /**
   * A heap of junk (planks, sacks, rope, stones, broken pots), smaller and smaller down to dug-up
   * earth: bits of pots, stones and splinters; its pots crumble as a layer goes.
   */
  junk: {
    stages: [junk0Url, junk1Url, junk2Url, junk3Url],
    w: 560,
    h: 373,
    tapsPerStage: 3,
    chips: [...SHARDS, ...SPLINTERS.slice(0, 3)],
    chipSize: [0.045, 0.075],
    knock: 'wood',
    crumble: true,
  },
  /**
   * An old barrel, from whole through cracked and holed down to its smashed bottom with the hoops
   * lying around: broken staves fly off it (bigger, for a narrow thing).
   */
  barrel: {
    stages: [barrel0Url, barrel1Url, barrel2Url, barrel3Url],
    w: 360,
    h: 384,
    tapsPerStage: 3,
    chips: STAVES,
    chipSize: [0.11, 0.16],
    knock: 'wood',
    crumble: false,
  },
  /** A pile of planks, flatter and flatter down to bare earth with a few planks left: splinters. */
  planks: {
    stages: [planks0Url, planks1Url, planks2Url, planks3Url],
    w: 520,
    h: 327,
    tapsPerStage: 3,
    chips: SPLINTERS,
    chipSize: [0.05, 0.08],
    knock: 'wood',
    crumble: false,
  },
} as const satisfies Record<string, DigLook>;

export type DigLookId = keyof typeof DIG_LOOKS;

/** A puff of dust: twelve frames in a row, from a burst to the last motes. */
export const DUST = { url: dustUrl, frames: 12, w: 300, h: 270 } as const;

export interface DigSpot {
  readonly id: string;
  readonly look: DigLookId;
  /** What lies under it (its loot). */
  readonly stash: StashKind;
  /** Its middle across and the line it stands on (shares of the room's picture), its width. */
  readonly x: number;
  readonly y: number;
  readonly w: number;
}

export interface Scene {
  readonly picture: string;
  readonly w: number;
  readonly h: number;
  /** How the things are tinted to sit in the room's light (a CSS filter). */
  readonly tint: string;
  readonly spots: readonly DigSpot[];
}

/**
 * Zapomniany skład: further back an old barrel in the middle, an old crate on the right and a pile
 * of planks on the left; in front a pile of bricks on the left and a heap of junk in the right
 * corner. They are listed from the back to the front, so the nearer ones stand over the farther.
 */
export const STOREROOM: Scene = {
  picture: storeroomUrl,
  w: 900,
  h: 1440,
  // a dim room: the things a little darker and warmer
  tint: 'brightness(0.86) saturate(0.9) sepia(0.12)',
  spots: [
    { id: 'barrel', look: 'barrel', stash: 'barrel', x: 0.5, y: 0.615, w: 0.2 },
    { id: 'crate', look: 'crate', stash: 'crate', x: 0.73, y: 0.64, w: 0.28 },
    { id: 'planks', look: 'planks', stash: 'planks', x: 0.245, y: 0.665, w: 0.38 },
    { id: 'bricks', look: 'bricks', stash: 'rubble', x: 0.31, y: 0.855, w: 0.44 },
    { id: 'junk', look: 'junk', stash: 'junk', x: 0.745, y: 0.975, w: 0.5 },
  ],
};

/**
 * Schowek kwatermistrza: the player's room, painted once with an old barrel by the wheelbarrow and
 * an iron-bound chest in front and once without them; our barrel and crate stand where those
 * stood (the spots from art/v44/quartermaster_assets.py), the barrel further back.
 */
export const QUARTERMASTER: Scene = {
  picture: quartermasterUrl,
  w: 864,
  h: 1152,
  // warm lamplight: the things warmer, as brown as the room's own crates and barrels
  tint: 'sepia(0.35) saturate(1.3) brightness(0.92)',
  spots: [
    { id: 'barrel', look: 'barrel', stash: 'barrel', x: 0.313, y: 0.697, w: 0.127 },
    { id: 'crate', look: 'crate', stash: 'crate', x: 0.298, y: 0.94, w: 0.233 },
  ],
};
