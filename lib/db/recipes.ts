/** Recipes and saved meals. */
import { getDb } from './database';
import { uid } from '../id';
import { scaleNutrition, sumNutrition } from '../nutrition/calculations';
import type { Nutrition, Recipe, RecipeIngredient, SavedMeal } from '../types';

// ------------------------------- Recipes -----------------------------------

export type NewRecipe = Omit<Recipe, 'id' | 'createdAt'>;

export async function createRecipe(recipe: NewRecipe): Promise<Recipe> {
  const db = await getDb();
  const full: Recipe = { ...recipe, id: uid('r_'), createdAt: Date.now() };
  await db.runAsync(
    'INSERT INTO recipes (id, name, servings, ingredients, created_at) VALUES (?, ?, ?, ?, ?)',
    full.id,
    full.name,
    full.servings,
    JSON.stringify(full.ingredients),
    full.createdAt,
  );
  return full;
}

export async function getRecipes(): Promise<Recipe[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; name: string; servings: number; ingredients: string; created_at: number }>(
    'SELECT * FROM recipes ORDER BY created_at DESC',
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    servings: r.servings,
    ingredients: JSON.parse(r.ingredients) as RecipeIngredient[],
    createdAt: r.created_at,
  }));
}

export async function deleteRecipe(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM recipes WHERE id = ?', id);
}

/** Total nutrition of a recipe across all servings. */
export function recipeTotalNutrition(recipe: Recipe): Nutrition {
  return sumNutrition(
    recipe.ingredients.map((i) => scaleNutrition(i.nutrition, i.quantity)),
  );
}

/** Nutrition for a single serving of a recipe. */
export function recipePerServing(recipe: Recipe): Nutrition {
  const total = recipeTotalNutrition(recipe);
  const servings = Math.max(1, recipe.servings);
  return scaleNutrition(total, 1 / servings);
}

// ----------------------------- Saved meals ---------------------------------

export type NewSavedMeal = Omit<SavedMeal, 'id' | 'createdAt'>;

export async function createSavedMeal(meal: NewSavedMeal): Promise<SavedMeal> {
  const db = await getDb();
  const full: SavedMeal = { ...meal, id: uid('sm_'), createdAt: Date.now() };
  await db.runAsync(
    'INSERT INTO saved_meals (id, name, items, created_at) VALUES (?, ?, ?, ?)',
    full.id,
    full.name,
    JSON.stringify(full.items),
    full.createdAt,
  );
  return full;
}

export async function getSavedMeals(): Promise<SavedMeal[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; name: string; items: string; created_at: number }>(
    'SELECT * FROM saved_meals ORDER BY created_at DESC',
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    items: JSON.parse(r.items) as SavedMeal['items'],
    createdAt: r.created_at,
  }));
}

export async function deleteSavedMeal(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM saved_meals WHERE id = ?', id);
}
