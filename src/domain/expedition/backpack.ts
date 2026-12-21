import { ITEMS, type Item } from './items';

/*
 * The backpack of an expedition (a prototype): limited places, big things take two. Things go
 * in only when the player takes them; when it is full, something has to be thrown out first.
 */

export interface Backpack {
  readonly items: readonly Item[];
  readonly slots: number;
}

export function emptyBackpack(slots: number): Backpack {
  return { items: [], slots };
}

export function usedSlots(backpack: Backpack): number {
  return backpack.items.reduce((sum, item) => sum + ITEMS[item.id].size, 0);
}

export function hasRoomFor(backpack: Backpack, item: Item): boolean {
  return usedSlots(backpack) + ITEMS[item.id].size <= backpack.slots;
}

export function contains(backpack: Backpack, uid: string): boolean {
  return backpack.items.some((item) => item.uid === uid);
}

/** Puts a thing in, if it fits (if not, the backpack is as it was). */
export function putIn(backpack: Backpack, item: Item): Backpack {
  if (contains(backpack, item.uid) || !hasRoomFor(backpack, item)) return backpack;
  return { ...backpack, items: [...backpack.items, item] };
}

export function throwOut(backpack: Backpack, uid: string): Backpack {
  return { ...backpack, items: backpack.items.filter((item) => item.uid !== uid) };
}
