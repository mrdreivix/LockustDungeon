import { bump } from '../core/math';
import type { Ctx } from '../core/paint';
import type { CreatureLook } from '../creature/creature';

/** Every room is drawn on the same canvas size, so all rooms fit the same screen layout. */
export const ROOM_WIDTH = 780;
export const ROOM_HEIGHT = 960;

export interface RoomSceneProps {
  readonly creature: CreatureLook;
  /** False on the house map, where Pufek is shown only in the salon. Default: true. */
  readonly showCreature?: boolean;
}

/** A short blink once every `every` seconds. */
export function blink(t: number, at: number, every = 4): number {
  return bump(t % every, at, at + 0.16);
}

/** Plain wall and floor in a painting's colours, for the moment before the painting loads. */
export function drawStandIn(ctx: Ctx, wall: string, floor: string, floorY: number): void {
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, ROOM_WIDTH, floorY);
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorY, ROOM_WIDTH, ROOM_HEIGHT - floorY);
}
