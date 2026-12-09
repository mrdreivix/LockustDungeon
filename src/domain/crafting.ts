/**
 * Kitchen crafting: what can be made, where and from what.
 * Potions brew in the cauldron and give study bonuses; food cooks on the stove and keeps
 * Pufek happy and fit for expeditions. Ingredients will drop in the dungeons and grow in the
 * greenhouse — until those open, the pantry stays empty and recipes can only be browsed.
 */

/** The two workplaces in the kitchen. */
export type CraftingStation = 'cauldron' | 'stove';

export const CRAFTING_STATIONS: readonly CraftingStation[] = ['cauldron', 'stove'];

export type IngredientId =
  | 'glowshroom'
  | 'focusCrystal'
  | 'lavender'
  | 'emberMoss'
  | 'oats'
  | 'honey'
  | 'cocoa'
  | 'milk'
  | 'pumpkin';

export type RecipeId =
  | 'focusElixir'
  | 'streakTonic'
  | 'luckDraught'
  | 'oatCookies'
  | 'hotCocoa'
  | 'pumpkinSoup';

export interface IngredientAmount {
  readonly ingredient: IngredientId;
  readonly amount: number;
}

export interface Recipe {
  readonly id: RecipeId;
  readonly station: CraftingStation;
  readonly ingredients: readonly IngredientAmount[];
}

/** The recipe book, in the order recipes are shown. */
export const RECIPES: readonly Recipe[] = [
  {
    id: 'focusElixir',
    station: 'cauldron',
    ingredients: [
      { ingredient: 'glowshroom', amount: 2 },
      { ingredient: 'focusCrystal', amount: 1 },
    ],
  },
  {
    id: 'streakTonic',
    station: 'cauldron',
    ingredients: [
      { ingredient: 'emberMoss', amount: 2 },
      { ingredient: 'lavender', amount: 1 },
    ],
  },
  {
    id: 'luckDraught',
    station: 'cauldron',
    ingredients: [
      { ingredient: 'focusCrystal', amount: 1 },
      { ingredient: 'lavender', amount: 2 },
    ],
  },
  {
    id: 'oatCookies',
    station: 'stove',
    ingredients: [
      { ingredient: 'oats', amount: 2 },
      { ingredient: 'honey', amount: 1 },
    ],
  },
  {
    id: 'hotCocoa',
    station: 'stove',
    ingredients: [
      { ingredient: 'cocoa', amount: 1 },
      { ingredient: 'milk', amount: 1 },
    ],
  },
  {
    id: 'pumpkinSoup',
    station: 'stove',
    ingredients: [
      { ingredient: 'pumpkin', amount: 1 },
      { ingredient: 'milk', amount: 1 },
    ],
  },
];

/** Ingredients the player owns; a missing entry means none. */
export type Pantry = Readonly<Partial<Record<IngredientId, number>>>;

export const EMPTY_PANTRY: Pantry = {};

export function recipesAt(station: CraftingStation): Recipe[] {
  return RECIPES.filter((recipe) => recipe.station === station);
}

export interface IngredientCheck extends IngredientAmount {
  readonly owned: number;
}

/** Every ingredient of the recipe next to how many the player has. */
export function checkIngredients(recipe: Recipe, pantry: Pantry): IngredientCheck[] {
  return recipe.ingredients.map((item) => ({ ...item, owned: pantry[item.ingredient] ?? 0 }));
}

export function canCraft(recipe: Recipe, pantry: Pantry): boolean {
  return checkIngredients(recipe, pantry).every((item) => item.owned >= item.amount);
}
