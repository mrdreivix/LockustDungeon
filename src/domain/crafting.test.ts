import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canCraft,
  checkIngredients,
  CRAFTING_STATIONS,
  EMPTY_PANTRY,
  RECIPES,
  recipesAt,
  type Recipe,
} from './crafting';

const cookies: Recipe = {
  id: 'oatCookies',
  station: 'stove',
  ingredients: [
    { ingredient: 'oats', amount: 2 },
    { ingredient: 'honey', amount: 1 },
  ],
};

describe('recipe book', () => {
  it('has recipes for every station, each listed only at its own station', () => {
    for (const station of CRAFTING_STATIONS) {
      const recipes = recipesAt(station);
      assert.ok(recipes.length > 0, `no recipes at ${station}`);
      assert.ok(recipes.every((recipe) => recipe.station === station));
    }
    const listed = CRAFTING_STATIONS.flatMap((station) => recipesAt(station));
    assert.equal(listed.length, RECIPES.length);
  });

  it('gives every recipe a unique id', () => {
    const ids = RECIPES.map((recipe) => recipe.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it('asks for whole, positive amounts of different ingredients', () => {
    for (const recipe of RECIPES) {
      assert.ok(recipe.ingredients.length > 0, `${recipe.id} has no ingredients`);
      const names = recipe.ingredients.map((item) => item.ingredient);
      assert.equal(new Set(names).size, names.length, `${recipe.id} repeats an ingredient`);
      for (const { amount } of recipe.ingredients) {
        assert.ok(Number.isInteger(amount) && amount > 0, `${recipe.id} amount ${amount}`);
      }
    }
  });
});

describe('crafting', () => {
  it('counts owned ingredients, treating missing ones as zero', () => {
    assert.deepEqual(checkIngredients(cookies, { oats: 5 }), [
      { ingredient: 'oats', amount: 2, owned: 5 },
      { ingredient: 'honey', amount: 1, owned: 0 },
    ]);
  });

  it('needs every ingredient in the full amount', () => {
    assert.equal(canCraft(cookies, EMPTY_PANTRY), false);
    assert.equal(canCraft(cookies, { oats: 1, honey: 1 }), false);
    assert.equal(canCraft(cookies, { oats: 2, honey: 1 }), true);
    assert.equal(canCraft(cookies, { oats: 9, honey: 3, milk: 1 }), true);
  });
});
