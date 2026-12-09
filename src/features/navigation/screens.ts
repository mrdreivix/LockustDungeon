import type { RoomId } from '../../domain/house';

/** Rooms that have their own screen. A new room screen gets added here. */
export const ROOM_SCREENS = [
  'salon',
  'chronicle',
  'kitchen',
  'wardrobe',
  'cellar',
  'armory',
  'shop',
] as const satisfies readonly RoomId[];

export type RoomScreenId = (typeof ROOM_SCREENS)[number];
/** The house map, the rooms and the dungeons (reached through the cellar). */
export type ScreenId = 'house' | 'dungeon' | RoomScreenId;

/** Rooms in the bottom bar, left to right. */
export const NAV_ROOMS = [
  'salon',
  'kitchen',
  'chronicle',
  'wardrobe',
  'armory',
  'shop',
  'cellar',
] as const satisfies readonly RoomScreenId[];
export type NavRoom = (typeof NAV_ROOMS)[number];

export function hasScreen(room: RoomId): room is RoomScreenId {
  return (ROOM_SCREENS as readonly RoomId[]).includes(room);
}

/** The screen that shows a room, or `null` while the room has no screen yet. */
export function screenForRoom(room: RoomId): RoomScreenId | null {
  return hasScreen(room) ? room : null;
}
