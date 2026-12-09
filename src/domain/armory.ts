import type { AchievementId } from './achievements';
import { isOwned, type ItemSource, type Unlocks } from './itemSource';
import { HOUR, type Millis } from './time';

/*
 * The armory: gear for Pufek's expeditions — weapons, armour, shields and charms. Pufek carries
 * one piece of each kind (his equipment); the rest hangs on the rack. Like the clothes in the
 * wardrobe, gear is there from the start, comes with achievements or lies in the dungeons.
 *
 * The chest is a stash. It opens after some hours of study and gets roomier as the study goes
 * on. Whatever lies in it is off the rack; taking it out, or picking it up to carry, puts it
 * back in use. What Pufek carries and what lies in the chest is saved; ownership is not.
 */

export type GearSlot = 'weapon' | 'armor' | 'shield' | 'charm';

export const GEAR_SLOTS: readonly GearSlot[] = ['weapon', 'armor', 'shield', 'charm'];

export type GearId =
  | 'woodenSword'
  | 'dagger'
  | 'steelSword'
  | 'magicStaff'
  | 'knightSword'
  | 'leatherVest'
  | 'chainmail'
  | 'plateArmor'
  | 'mageRobe'
  | 'woodenShield'
  | 'crestShield'
  | 'crystalShield'
  | 'luckyClover'
  | 'owlAmulet'
  | 'sunAmulet'
  | 'dragonEye';

/** What a piece of gear adds to Pufek's strength on expeditions. */
export interface GearStats {
  readonly attack: number;
  readonly defense: number;
  readonly magic: number;
}

export const GEAR_STAT_KEYS: readonly (keyof GearStats)[] = ['attack', 'defense', 'magic'];

export const NO_STATS: GearStats = { attack: 0, defense: 0, magic: 0 };

export interface Gear {
  readonly id: GearId;
  readonly slot: GearSlot;
  readonly source: ItemSource;
  readonly stats: GearStats;
}

const STARTER: ItemSource = { kind: 'starter' };
const reward = (achievement: AchievementId): ItemSource => ({ kind: 'achievement', achievement });
const dungeon = (floor: number): ItemSource => ({ kind: 'dungeon', floor });
const power = (attack: number, defense: number, magic: number): GearStats => ({
  attack,
  defense,
  magic,
});

/** Everything the armory can hold, in the order it is shown. */
export const GEAR: readonly Gear[] = [
  { id: 'woodenSword', slot: 'weapon', source: STARTER, stats: power(1, 0, 0) },
  { id: 'dagger', slot: 'weapon', source: reward('hour1'), stats: power(2, 0, 0) },
  { id: 'steelSword', slot: 'weapon', source: reward('hours5'), stats: power(3, 0, 0) },
  { id: 'magicStaff', slot: 'weapon', source: reward('topics'), stats: power(1, 0, 3) },
  { id: 'knightSword', slot: 'weapon', source: dungeon(5), stats: power(5, 1, 0) },
  { id: 'leatherVest', slot: 'armor', source: STARTER, stats: power(0, 1, 0) },
  { id: 'chainmail', slot: 'armor', source: reward('sessions10'), stats: power(0, 2, 0) },
  { id: 'plateArmor', slot: 'armor', source: reward('hours25'), stats: power(0, 4, 0) },
  { id: 'mageRobe', slot: 'armor', source: dungeon(15), stats: power(0, 1, 3) },
  { id: 'woodenShield', slot: 'shield', source: reward('firstKey'), stats: power(0, 1, 0) },
  { id: 'crestShield', slot: 'shield', source: reward('streak7'), stats: power(0, 3, 0) },
  { id: 'crystalShield', slot: 'shield', source: dungeon(8), stats: power(0, 3, 2) },
  { id: 'luckyClover', slot: 'charm', source: reward('weekend'), stats: power(0, 0, 1) },
  { id: 'owlAmulet', slot: 'charm', source: reward('nightOwl'), stats: power(0, 0, 2) },
  { id: 'sunAmulet', slot: 'charm', source: reward('earlyBird'), stats: power(1, 0, 1) },
  { id: 'dragonEye', slot: 'charm', source: dungeon(22), stats: power(1, 1, 3) },
];

export function getGear(id: GearId): Gear {
  const item = GEAR.find((candidate) => candidate.id === id);
  if (!item) throw new Error(`Unknown gear: ${id}`);
  return item;
}

export function isGearId(value: unknown): value is GearId {
  return GEAR.some((item) => item.id === value);
}

// ----- the chest -----

/** The chest opens after 5 h of study, with room for 3 things… */
export const CHEST_OPENS_AT: Millis = 5 * HOUR;
export const CHEST_FIRST_SPACES = 3;
/** …and gets one more space for every 2 h of study after that, up to 12. */
export const CHEST_SPACE_EVERY: Millis = 2 * HOUR;
export const CHEST_MAX_SPACES = 12;

/** How many things fit in the chest after `totalStudyMs` of study: none while it is shut. */
export function chestSpaces(totalStudyMs: Millis): number {
  if (totalStudyMs < CHEST_OPENS_AT) return 0;
  const extra = Math.floor((totalStudyMs - CHEST_OPENS_AT) / CHEST_SPACE_EVERY);
  return Math.min(CHEST_MAX_SPACES, CHEST_FIRST_SPACES + extra);
}

/** The study total at which space number `index` (from 0) of the chest opens. */
export function chestSpaceOpensAt(index: number): Millis {
  return CHEST_OPENS_AT + Math.max(0, index - CHEST_FIRST_SPACES + 1) * CHEST_SPACE_EVERY;
}

// ----- what is saved, and what the player sees -----

/** What Pufek carries: at most one piece of gear per slot. */
export type Equipment = Readonly<Partial<Record<GearSlot, GearId>>>;

/** The saved part of the armory. */
export interface ArmoryState {
  readonly equipped: Equipment;
  /** What lies in the chest, in the order it went in. */
  readonly stored: readonly GearId[];
}

/** A new Pufek holds the wooden sword and wears the leather vest. */
export const STARTER_ARMORY: ArmoryState = {
  equipped: { weapon: 'woodenSword', armor: 'leatherVest' },
  stored: [],
};

/** The armory as the player sees it: only gear the player has, each piece in one place. */
export interface Armory {
  /** Gear the player has, in catalogue order. */
  readonly owned: readonly Gear[];
  /** What Pufek carries, slot by slot. */
  readonly equipped: Readonly<Partial<Record<GearSlot, Gear>>>;
  /** What lies in the chest, in the order it went in — never more than fits. */
  readonly stored: readonly Gear[];
  /** How many things fit in the chest (0 while it is shut). */
  readonly spaces: number;
}

/** Where a piece of gear is: carried, in the chest, on the rack, or not the player's yet. */
export type GearPlace = 'equipped' | 'chest' | 'rack' | 'missing';

export function armoryOf(state: ArmoryState, unlocks: Unlocks, totalStudyMs: Millis): Armory {
  const owned = GEAR.filter((item) => isOwned(item.source, unlocks));
  const has = (id: GearId) => owned.some((item) => item.id === id);
  const equipped: Partial<Record<GearSlot, Gear>> = {};
  for (const slot of GEAR_SLOTS) {
    const id = state.equipped[slot];
    if (id && has(id) && getGear(id).slot === slot) equipped[slot] = getGear(id);
  }
  const carried = (id: GearId) => equipped[getGear(id).slot]?.id === id;
  const spaces = chestSpaces(totalStudyMs);
  const stored = [...new Set(state.stored)]
    .filter((id) => has(id) && !carried(id))
    .slice(0, spaces)
    .map(getGear);
  return { owned, equipped, stored, spaces };
}

/** The saved shape of what the player sees (drops whatever the view left out). */
export function armoryState(armory: Armory): ArmoryState {
  const equipped: Partial<Record<GearSlot, GearId>> = {};
  for (const item of Object.values(armory.equipped)) equipped[item.slot] = item.id;
  return { equipped, stored: armory.stored.map(({ id }) => id) };
}

export function gearPlace(armory: Armory, id: GearId): GearPlace {
  const item = getGear(id);
  if (armory.equipped[item.slot]?.id === id) return 'equipped';
  if (armory.stored.some((stored) => stored.id === id)) return 'chest';
  return armory.owned.some((owned) => owned.id === id) ? 'rack' : 'missing';
}

/** Gear on the rack: the player's, neither carried nor in the chest. */
export function rackGear(armory: Armory): Gear[] {
  return armory.owned.filter((item) => gearPlace(armory, item.id) === 'rack');
}

/** Pufek's strength with what he carries. */
export function equipmentStats(armory: Armory): GearStats {
  return Object.values(armory.equipped).reduce<GearStats>(
    (sum, { stats }) => ({
      attack: sum.attack + stats.attack,
      defense: sum.defense + stats.defense,
      magic: sum.magic + stats.magic,
    }),
    NO_STATS,
  );
}

// ----- changes -----

export function canEquip(armory: Armory, id: GearId): boolean {
  const place = gearPlace(armory, id);
  return place === 'rack' || place === 'chest';
}

export function canStore(armory: Armory, id: GearId): boolean {
  const place = gearPlace(armory, id);
  return (place === 'rack' || place === 'equipped') && armory.stored.length < armory.spaces;
}

/**
 * Pufek picks a piece of gear up to carry, in place of whatever he carried in its slot (which
 * goes back on the rack). Picked from the chest, it leaves the chest.
 */
export function equipGear(state: ArmoryState, item: Gear): ArmoryState {
  return {
    equipped: { ...state.equipped, [item.slot]: item.id },
    stored: state.stored.filter((id) => id !== item.id),
  };
}

/** Pufek puts down what he carries in the slot: it goes back on the rack. */
export function unequipSlot(state: ArmoryState, slot: GearSlot): ArmoryState {
  return { ...state, equipped: withoutSlot(state.equipped, slot) };
}

/** Into the chest, at the end; if Pufek carried it, he puts it down first. */
export function storeGear(state: ArmoryState, item: Gear): ArmoryState {
  const carried = state.equipped[item.slot] === item.id;
  return {
    equipped: carried ? withoutSlot(state.equipped, item.slot) : state.equipped,
    stored: [...state.stored.filter((id) => id !== item.id), item.id],
  };
}

/** Out of the chest, back on the rack. */
export function takeOutGear(state: ArmoryState, id: GearId): ArmoryState {
  return { ...state, stored: state.stored.filter((stored) => stored !== id) };
}

function withoutSlot(equipped: Equipment, slot: GearSlot): Equipment {
  return Object.fromEntries(
    Object.entries(equipped).filter(([key]) => key !== slot),
  ) as Equipment;
}
