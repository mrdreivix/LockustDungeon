import bricks0Url from '../../assets/storeroom/bricks-0.webp';
import bricks1Url from '../../assets/storeroom/bricks-1.webp';
import bricks2Url from '../../assets/storeroom/bricks-2.webp';
import bricks3Url from '../../assets/storeroom/bricks-3.webp';
import dustUrl from '../../assets/storeroom/dust.webp';
import storeroomUrl from '../../assets/storeroom/room.webp';
import type { StashKind } from '../../domain/expedition/items';

/*
 * The painted rooms to search (in the test rooms for now): a room's picture and the things on it
 * to dig through, cut by art/v40/storeroom_assets.py from the player's pictures
 * (docs/komnaty/sklad/). Sizes are in the pictures' own pixels; places are shares of the room's
 * picture.
 */

/** Something to dig through, tap by tap: its pictures from whole to dug out, all in one box. */
export interface DigLook {
  readonly stages: readonly string[];
  readonly w: number;
  readonly h: number;
  /** How many taps each layer takes before the picture turns into the next, smaller one. */
  readonly tapsPerStage: number;
}

export const DIG_LOOKS = {
  /**
   * A pile of bricks, three layers from the tallest heap to a ring of stones on dug-up earth,
   * each three taps deep.
   */
  bricks: {
    stages: [bricks0Url, bricks1Url, bricks2Url, bricks3Url],
    w: 560,
    h: 340,
    tapsPerStage: 3,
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

/** Zapomniany skład: a pile of bricks on the floor in front, left of the way through. */
export const STOREROOM: Scene = {
  picture: storeroomUrl,
  w: 900,
  h: 1440,
  spots: [{ id: 'bricks', look: 'bricks', stash: 'rubble', x: 0.31, y: 0.855, w: 0.44 }],
};
