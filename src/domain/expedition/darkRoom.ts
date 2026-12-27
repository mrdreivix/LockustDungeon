/**
 * A dark room lit lamp by lamp: how much light falls on a place in it. Each lit lamp lights a pool
 * around its flame, full at the flame and fading smoothly to nothing at its reach; every lit lamp
 * also brightens the whole room a little, and with every lamp lit the room is fully lit. Lights
 * add up as darkness taken away: each takes its share of what darkness is left, so two pools
 * together are brighter than either, and no place gets more than full light. A thing on which
 * enough light falls can be seen, and dug.
 */

/** A lamp: where its flame is (shares of the room's width and height), how far its light reaches. */
export interface Lamp {
  readonly x: number;
  readonly y: number;
  /** A share of the room's width. */
  readonly reach: number;
}

/** How bright the whole room gets with all but the last lamp lit; the last one lights it fully. */
export const ROOM_GLOW = 0.6;

/** How much light falls on a thing for it to be seen (and dug). */
export const SEEN = 0.45;

/** A lamp's pool of light at a distance (a share of its reach): 1 at the flame, 0 at its reach. */
export function pool(distance: number): number {
  if (distance >= 1) return 0;
  const near = 1 - distance * distance;
  return near * near;
}

/** The light everywhere in the room, from how many of its lamps are lit. */
export function roomGlow(lit: number, lamps: number): number {
  if (lamps === 0 || lit >= lamps) return 1;
  return (ROOM_GLOW * lit) / lamps;
}

/**
 * The light (0 dark … 1 full) at a place in the room (shares of its width and height), with these
 * lamps lit; `aspect` is the room's height over its width (distances are measured in its width).
 */
export function lightAt(
  lamps: readonly Lamp[],
  lit: readonly boolean[],
  x: number,
  y: number,
  aspect: number,
): number {
  const count = lamps.filter((_, i) => lit[i]).length;
  let dark = 1 - roomGlow(count, lamps.length);
  lamps.forEach((lamp, i) => {
    if (!lit[i]) return;
    dark *= 1 - pool(Math.hypot(x - lamp.x, (y - lamp.y) * aspect) / lamp.reach);
  });
  return 1 - dark;
}

/** Whether enough light falls on a place to see what is there. */
export function isSeen(
  lamps: readonly Lamp[],
  lit: readonly boolean[],
  x: number,
  y: number,
  aspect: number,
): boolean {
  return lightAt(lamps, lit, x, y, aspect) >= SEEN;
}
