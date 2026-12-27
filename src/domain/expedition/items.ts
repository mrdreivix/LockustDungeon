import type { KeyRarity } from '../keys';
import { between, chance, pick, weighted, type Random } from './random';

/*
 * Things to find in the dungeons (a prototype, tried out from the developer tools). Each has a
 * rarity — the same four as the keys, in the same colours — and takes one or two places in the
 * backpack. Some belong to sets; mysteries hide another thing and chests hold several (both to be
 * opened at home, once there is a home for the loot).
 */

export type Rarity = KeyRarity;

export const RARITIES: readonly Rarity[] = ['common', 'rare', 'epic', 'legendary'];

export function rarityRank(rarity: Rarity): number {
  return RARITIES.indexOf(rarity);
}

export type ItemKind = 'treasure' | 'useful' | 'page' | 'mystery' | 'chest' | 'shard' | 'egg';

/** What a useful thing does when used during an expedition. */
export type ItemUse = 'oil' | 'strength' | 'treat';

/** How a mystery is revealed at home. */
export type Reveal = 'dust' | 'lockpick' | 'unroll';

export type SetId = 'ratKing' | 'dwarf' | 'dragon';

export interface ItemDef {
  readonly kind: ItemKind;
  readonly rarity: Rarity;
  readonly emoji: string;
  /** Places it takes in the backpack. */
  readonly size: 1 | 2;
  /** What the merchant pays for it, in gold. */
  readonly value: number;
  readonly set?: SetId;
  readonly use?: ItemUse;
  readonly reveal?: Reveal;
}

export const ITEMS = {
  coins: { kind: 'treasure', rarity: 'common', emoji: '💰', size: 1, value: 5 },
  cheese: { kind: 'treasure', rarity: 'common', emoji: '🧀', size: 1, value: 3 },
  bone: { kind: 'treasure', rarity: 'common', emoji: '🦴', size: 1, value: 2 },
  fork: { kind: 'treasure', rarity: 'common', emoji: '🍴', size: 1, value: 6, set: 'ratKing' },
  plate: { kind: 'treasure', rarity: 'common', emoji: '🍽️', size: 1, value: 6, set: 'ratKing' },
  buttons: { kind: 'treasure', rarity: 'common', emoji: '🪙', size: 1, value: 8, set: 'dwarf' },
  page: { kind: 'page', rarity: 'common', emoji: '📄', size: 1, value: 4 },
  treat: { kind: 'useful', rarity: 'common', emoji: '🍪', size: 1, value: 4, use: 'treat' },
  oil: { kind: 'useful', rarity: 'common', emoji: '🪔', size: 1, value: 5, use: 'oil' },
  parcel: { kind: 'mystery', rarity: 'common', emoji: '📦', size: 1, value: 0, reveal: 'dust' },
  chestCommon: { kind: 'chest', rarity: 'common', emoji: '🧰', size: 2, value: 10 },
  goblet: { kind: 'treasure', rarity: 'rare', emoji: '🏆', size: 1, value: 25, set: 'ratKing' },
  candlestick: {
    kind: 'treasure',
    rarity: 'rare',
    emoji: '🕯️',
    size: 1,
    value: 20,
    set: 'ratKing',
  },
  fireflies: { kind: 'treasure', rarity: 'rare', emoji: '🫙', size: 1, value: 18 },
  helmet: { kind: 'treasure', rarity: 'rare', emoji: '🪖', size: 2, value: 30, set: 'dwarf' },
  map: { kind: 'treasure', rarity: 'rare', emoji: '🗺️', size: 1, value: 18 },
  stashKey: { kind: 'treasure', rarity: 'rare', emoji: '🗝️', size: 1, value: 15 },
  strength: { kind: 'useful', rarity: 'rare', emoji: '🧪', size: 1, value: 15, use: 'strength' },
  shard: { kind: 'shard', rarity: 'rare', emoji: '🔷', size: 1, value: 20 },
  casket: { kind: 'mystery', rarity: 'rare', emoji: '🎁', size: 1, value: 0, reveal: 'lockpick' },
  scroll: { kind: 'mystery', rarity: 'rare', emoji: '📜', size: 1, value: 0, reveal: 'unroll' },
  chestRare: { kind: 'chest', rarity: 'rare', emoji: '🧰', size: 2, value: 40 },
  hammer: { kind: 'treasure', rarity: 'epic', emoji: '🔨', size: 2, value: 60, set: 'dwarf' },
  crystalBall: { kind: 'treasure', rarity: 'epic', emoji: '🔮', size: 1, value: 70 },
  catStatue: { kind: 'treasure', rarity: 'epic', emoji: '🗿', size: 2, value: 80 },
  scale: { kind: 'treasure', rarity: 'epic', emoji: '🐉', size: 1, value: 90, set: 'dragon' },
  tooth: { kind: 'treasure', rarity: 'epic', emoji: '🦷', size: 1, value: 90, set: 'dragon' },
  petEgg: { kind: 'egg', rarity: 'epic', emoji: '🪺', size: 2, value: 100 },
  chestEpic: { kind: 'chest', rarity: 'epic', emoji: '🧰', size: 2, value: 90 },
  crown: { kind: 'treasure', rarity: 'legendary', emoji: '👑', size: 2, value: 250, set: 'dragon' },
  dragonEgg: { kind: 'egg', rarity: 'legendary', emoji: '🥚', size: 2, value: 280, set: 'dragon' },
  pufekStatue: { kind: 'treasure', rarity: 'legendary', emoji: '🏅', size: 2, value: 300 },
  chestLegendary: { kind: 'chest', rarity: 'legendary', emoji: '🧰', size: 2, value: 250 },
} as const satisfies Readonly<Record<string, ItemDef>>;

export type ItemId = keyof typeof ITEMS;

export const ITEM_IDS = Object.keys(ITEMS) as readonly ItemId[];

export function itemDef(id: ItemId): ItemDef {
  return ITEMS[id];
}

export const SETS: Readonly<Record<SetId, readonly ItemId[]>> = {
  ratKing: ['fork', 'plate', 'goblet', 'candlestick'],
  dwarf: ['buttons', 'helmet', 'hammer'],
  dragon: ['scale', 'tooth', 'crown', 'dragonEgg'],
};

/** One thing actually found: `contains` is what a mystery or chest hides. */
export interface Item {
  readonly uid: string;
  readonly id: ItemId;
  readonly contains?: readonly Item[];
}

/**
 * Where things are found in a room, each searched for a while. Some belong to one room: the brick
 * is hidden first, the vault is behind a door that has to be opened, the niche behind runes that
 * all have to glow (it holds one precious thing, never a plain one), the lost pack lies past the
 * blades, the crystal opens when the light reaches it, the sarcophagus when the sphinx is
 * answered, and the guardian's chest when the guardian is beaten. A pile of rubble, an old crate,
 * a heap of junk and a pile of planks are not held but dug through, tap by tap (SearchScene.tsx),
 * as is a barrel there: what lay under the rubble is good, the crate holds a little more, under the
 * planks it is fair, the junk holds mostly plain things.
 */
export type StashKind =
  | 'sack'
  | 'barrel'
  | 'cabinet'
  | 'chest'
  | 'brick'
  | 'vault'
  | 'niche'
  | 'pack'
  | 'crystal'
  | 'sarcophagus'
  | 'guardianChest'
  | 'rubble'
  | 'crate'
  | 'junk'
  | 'planks';

interface StashRules {
  readonly searchMs: number;
  readonly count: readonly [number, number];
  readonly weights: Readonly<Record<Rarity, number>>;
  /** Whether chests can turn up in it (they are big). */
  readonly chests: boolean;
}

export const STASHES: Readonly<Record<StashKind, StashRules>> = {
  sack: {
    searchMs: 900,
    count: [1, 1],
    weights: { common: 80, rare: 18, epic: 2, legendary: 0 },
    chests: false,
  },
  barrel: {
    searchMs: 1300,
    count: [1, 2],
    weights: { common: 75, rare: 22, epic: 3, legendary: 0 },
    chests: false,
  },
  cabinet: {
    searchMs: 2000,
    count: [2, 2],
    weights: { common: 65, rare: 28, epic: 6, legendary: 1 },
    chests: false,
  },
  chest: {
    searchMs: 2800,
    count: [2, 3],
    weights: { common: 50, rare: 35, epic: 12, legendary: 3 },
    chests: true,
  },
  brick: {
    searchMs: 1200,
    count: [1, 2],
    weights: { common: 30, rare: 45, epic: 20, legendary: 5 },
    chests: false,
  },
  vault: {
    searchMs: 3000,
    count: [3, 3],
    weights: { common: 28, rare: 42, epic: 24, legendary: 6 },
    chests: true,
  },
  niche: {
    searchMs: 2200,
    count: [1, 1],
    weights: { common: 0, rare: 50, epic: 38, legendary: 12 },
    chests: false,
  },
  pack: {
    searchMs: 1600,
    count: [2, 2],
    weights: { common: 40, rare: 42, epic: 15, legendary: 3 },
    chests: false,
  },
  crystal: {
    searchMs: 1800,
    count: [1, 2],
    weights: { common: 15, rare: 45, epic: 32, legendary: 8 },
    chests: false,
  },
  sarcophagus: {
    searchMs: 3200,
    count: [2, 3],
    weights: { common: 10, rare: 45, epic: 35, legendary: 10 },
    chests: true,
  },
  guardianChest: {
    searchMs: 3500,
    count: [3, 4],
    weights: { common: 15, rare: 45, epic: 30, legendary: 10 },
    chests: true,
  },
  rubble: {
    // dug by taps; the time is only for a room that would show it as a plain stash
    searchMs: 1500,
    count: [1, 2],
    weights: { common: 45, rare: 38, epic: 14, legendary: 3 },
    chests: false,
  },
  crate: {
    // smashed open by taps, as the rubble is dug
    searchMs: 1500,
    count: [1, 3],
    weights: { common: 50, rare: 35, epic: 12, legendary: 3 },
    chests: false,
  },
  junk: {
    searchMs: 1500,
    count: [1, 2],
    weights: { common: 62, rare: 29, epic: 8, legendary: 1 },
    chests: false,
  },
  planks: {
    searchMs: 1500,
    count: [1, 2],
    weights: { common: 55, rare: 33, epic: 10, legendary: 2 },
    chests: false,
  },
};

/** How often each kind of thing turns up (once its rarity is drawn). */
const KIND_WEIGHT: Readonly<Record<ItemKind, number>> = {
  treasure: 10,
  useful: 5,
  page: 4,
  mystery: 4,
  shard: 2,
  egg: 1,
  chest: 2,
};

/** Luck multiplies the chances of everything above common (1 = no luck at all). */
export function luckyWeights(
  weights: Readonly<Record<Rarity, number>>,
  luck: number,
): Record<Rarity, number> {
  return {
    common: weights.common,
    rare: weights.rare * luck,
    epic: weights.epic * luck * luck,
    legendary: weights.legendary * luck * luck * luck,
  };
}

/** How lucky a key makes its expedition. */
export const KEY_LUCK: Readonly<Record<KeyRarity, number>> = {
  common: 1,
  rare: 1.25,
  epic: 1.5,
  legendary: 1.8,
};

function drawItemId(random: Random, rarity: Rarity, chests: boolean): ItemId {
  const ids = ITEM_IDS.filter((id) => {
    const def = ITEMS[id];
    return def.rarity === rarity && (chests || def.kind !== 'chest');
  });
  const weights = Object.fromEntries(ids.map((id) => [id, KIND_WEIGHT[ITEMS[id].kind]])) as Record<
    ItemId,
    number
  >;
  return weighted(random, weights);
}

let uidCounter = 0;

/** A fresh id for a found thing (unique within the page). */
export function newUid(): string {
  uidCounter += 1;
  return `i${uidCounter.toString(36)}`;
}

/** A found thing; mysteries and chests get their contents drawn right away. */
export function makeItem(random: Random, id: ItemId): Item {
  const def = ITEMS[id];
  if (def.kind === 'mystery')
    return { uid: newUid(), id, contains: [mysteryContents(random, def.rarity)] };
  if (def.kind === 'chest')
    return { uid: newUid(), id, contains: chestContents(random, def.rarity) };
  return { uid: newUid(), id };
}

/** A mystery hides one thing, sometimes a tier rarer than itself, never another mystery. */
function mysteryContents(random: Random, rarity: Rarity): Item {
  const up = chance(random, 0.35) ? 1 : 0;
  const tier = RARITIES[Math.min(RARITIES.length - 1, rarityRank(rarity) + up)] ?? rarity;
  const ids = ITEM_IDS.filter(
    (id) => ITEMS[id].rarity === tier && ITEMS[id].kind !== 'mystery' && ITEMS[id].kind !== 'chest',
  );
  return { uid: newUid(), id: pick(random, ids) };
}

/** What a chest holds: three things (four in a legendary one), mostly of its own rarity. */
export function chestContents(random: Random, rarity: Rarity): Item[] {
  const rank = rarityRank(rarity);
  const weights: Record<Rarity, number> = {
    common: rank === 0 ? 60 : rank === 1 ? 25 : 10,
    rare: rank === 0 ? 32 : rank === 1 ? 55 : 30,
    epic: rank === 0 ? 7 : rank === 1 ? 17 : rank === 2 ? 50 : 40,
    legendary: rank === 0 ? 1 : rank === 1 ? 3 : rank === 2 ? 10 : 30,
  };
  const count = rarity === 'legendary' ? 4 : 3;
  return Array.from({ length: count }, () =>
    makeItem(random, drawItemId(random, weighted(random, weights), false)),
  );
}

/** What a stash gives once searched; `extra` adds things (the shadow rune). */
export function searchStash(random: Random, stash: StashKind, luck: number, extra = 0): Item[] {
  const rules = STASHES[stash];
  const count = between(random, rules.count[0], rules.count[1]) + extra;
  const weights = luckyWeights(rules.weights, luck);
  return Array.from({ length: count }, () =>
    makeItem(random, drawItemId(random, weighted(random, weights), rules.chests)),
  );
}

/** How long a found thing hides behind a question mark: the rarer, the longer the suspense. */
export function revealDelayMs(rarity: Rarity): number {
  return [450, 750, 1050, 1400][rarityRank(rarity)] ?? 450;
}

export function totalValue(items: readonly Item[]): number {
  return items.reduce((sum, item) => sum + ITEMS[item.id].value, 0);
}
