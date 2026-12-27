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
import type { StashKind } from '../../domain/expedition/items';
import { GOLEM_ART } from './golemArt';

/*
 * The painted rooms to search (in the test rooms for now): a room's picture and the things on it
 * to dig through, cut from the player's pictures (docs/komnaty/sklad/) by
 * art/v40/storeroom_assets.py (the room, the bricks, the dust) and
 * art/v42/storeroom_things_assets.py (the crate, the junk, splinters and shards). Sizes are in the
 * pictures' own pixels; places are shares of the room's picture.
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
  /** What flies off it at a tap. */
  readonly chips: readonly ChipArt[];
}

const SPLINTERS: readonly ChipArt[] = [
  { url: splinter0Url, w: 61, h: 19 },
  { url: splinter1Url, w: 46, h: 16 },
  { url: splinter2Url, w: 36, h: 16 },
  { url: splinter3Url, w: 32, h: 12 },
  { url: splinter4Url, w: 54, h: 31 },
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
   * each three taps deep: stone chips fly off it.
   */
  bricks: {
    stages: [bricks0Url, bricks1Url, bricks2Url, bricks3Url],
    w: 560,
    h: 340,
    tapsPerStage: 3,
    chips: GOLEM_ART.chips,
  },
  /** An old iron-bound crate, from whole through cracked and holed to smashed open: splinters. */
  crate: {
    stages: [crate0Url, crate1Url, crate2Url, crate3Url],
    w: 420,
    h: 330,
    tapsPerStage: 3,
    chips: SPLINTERS,
  },
  /**
   * A heap of junk (planks, sacks, rope, stones, broken pots), smaller and smaller down to dug-up
   * earth: bits of pots, stones and splinters.
   */
  junk: {
    stages: [junk0Url, junk1Url, junk2Url, junk3Url],
    w: 560,
    h: 373,
    tapsPerStage: 3,
    chips: [...SHARDS, ...SPLINTERS.slice(0, 3)],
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
  readonly spots: readonly DigSpot[];
}

/**
 * Zapomniany skład: a pile of bricks on the floor in front, left of the way through, an old crate
 * further back on the right, and a heap of junk in the right front corner.
 */
export const STOREROOM: Scene = {
  picture: storeroomUrl,
  w: 900,
  h: 1440,
  spots: [
    { id: 'crate', look: 'crate', stash: 'crate', x: 0.73, y: 0.64, w: 0.28 },
    { id: 'bricks', look: 'bricks', stash: 'rubble', x: 0.31, y: 0.855, w: 0.44 },
    { id: 'junk', look: 'junk', stash: 'junk', x: 0.745, y: 0.975, w: 0.5 },
  ],
};
