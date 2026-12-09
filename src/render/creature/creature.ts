import type { Point } from '../core/paint';

/**
 * Pufek's look: his stats and what the player dressed him in. He is drawn from his painting
 * (`paintedPufek.ts`), in his own beret, scarf, cape and satchel; the wardrobe's and the
 * armory's things do not show on the painting yet, but the choices are kept here for when they
 * do. (Stats are kept for creature training.)
 */
export interface CreatureStats {
  readonly int: number;
  readonly str: number;
  readonly agi: number;
}

export type Species = 'pufek';

export interface CreatureLook {
  readonly species: Species;
  readonly stats: CreatureStats;
  /** What the player dressed him in, in the wardrobe. Without it: his own outfit. */
  readonly outfit?: CreatureOutfit;
}

/** The wardrobe's slots, as the drawing takes them. A slot left out keeps his own piece. */
export interface CreatureOutfit {
  readonly hat?: HatKind;
  /** Reading glasses, or sunglasses (`'sun'`). */
  readonly glasses?: boolean | 'sun';
  readonly neck?: NeckKind;
  readonly back?: BackKind;
}

/** Everything he wears (the satchel goes with him always). */
export interface Clothes {
  readonly hat: HatKind;
  readonly glasses: boolean | 'sun';
  readonly neck: NeckKind;
  readonly back: BackKind;
}

/**
 * An outfit with Pufek's own pieces in the empty slots: the beret, no glasses, the knitted
 * scarf and the patched cape.
 */
export function wornClothes(outfit: CreatureOutfit = {}): Clothes {
  return {
    hat: outfit.hat ?? 'beret',
    glasses: outfit.glasses ?? false,
    neck: outfit.neck ?? 'knit',
    back: outfit.back ?? 'cape',
  };
}

/** Hats: Pufek's own beret, and the ones from the wardrobe. */
export type HatKind = 'beret' | 'beanie' | 'mortar' | 'explorer' | 'crown' | 'wizard';

/** Round the neck: Pufek's knitted scarf, the striped one or the bow tie from the wardrobe. */
export type NeckKind = 'knit' | 'striped' | 'bowtie';

/** On the back: Pufek's patched cape, the red one or the wings from the wardrobe. */
export type BackKind = 'cape' | 'redCape' | 'wings';

/** Armour from the armory, worn over the body. */
export type ArmorKind = 'leather' | 'chainmail' | 'plate' | 'robe';

/** Charms from the armory, hung on a chain around the neck. */
export type CharmKind = 'clover' | 'owl' | 'sun' | 'dragon';

/** Points on the drawn Pufek (in scene coordinates), for things the rooms put next to him. */
export interface CreatureAnchors {
  readonly head: Point;
  readonly body: Point;
  readonly headRadius: number;
  readonly handLeft: Point;
  readonly handRight: Point;
  /** Radius of a paw, for things held in it. */
  readonly handRadius: number;
}
