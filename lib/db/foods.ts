/** Custom foods and the Open Food Facts cache. */
import { getDb } from './database';
import { uid } from '../id';
import type { Food, Nutrition, FoodServing } from '../types';

interface CustomFoodRow {
  id: string;
  name: string;
  brand: string | null;
  barcode: string | null;
  serving_description: string;
  serving_weight_grams: number | null;
  nutrition: string;
  servings: string | null;
  created_at: number;
}

function rowToFood(r: CustomFoodRow): Food {
  return {
    id: r.id,
    name: r.name,
    brand: r.brand ?? undefined,
    barcode: r.barcode ?? undefined,
    servingDescription: r.serving_description,
    servingWeightGrams: r.serving_weight_grams ?? undefined,
    nutritionPerServing: JSON.parse(r.nutrition) as Nutrition,
    servings: r.servings ? (JSON.parse(r.servings) as FoodServing[]) : undefined,
    source: 'custom',
  };
}

export type NewCustomFood = Omit<Food, 'id' | 'source'>;

export async function createCustomFood(food: NewCustomFood): Promise<Food> {
  const db = await getDb();
  const full: Food = { ...food, id: uid('cf_'), source: 'custom' };
  await db.runAsync(
    `INSERT INTO custom_foods
       (id, name, brand, barcode, serving_description, serving_weight_grams, nutrition, servings, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    full.id,
    full.name,
    full.brand ?? null,
    full.barcode ?? null,
    full.servingDescription,
    full.servingWeightGrams ?? null,
    JSON.stringify(full.nutritionPerServing),
    full.servings ? JSON.stringify(full.servings) : null,
    Date.now(),
  );
  return full;
}

export async function getCustomFoods(): Promise<Food[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<CustomFoodRow>(
    'SELECT * FROM custom_foods ORDER BY created_at DESC',
  );
  return rows.map(rowToFood);
}

export async function searchCustomFoods(query: string): Promise<Food[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<CustomFoodRow>(
    'SELECT * FROM custom_foods WHERE name LIKE ? OR brand LIKE ? ORDER BY created_at DESC',
    `%${query}%`,
    `%${query}%`,
  );
  return rows.map(rowToFood);
}

export async function getCustomFoodByBarcode(barcode: string): Promise<Food | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<CustomFoodRow>(
    'SELECT * FROM custom_foods WHERE barcode = ? LIMIT 1',
    barcode,
  );
  return r ? rowToFood(r) : null;
}

export async function deleteCustomFood(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM custom_foods WHERE id = ?', id);
}

// --------------------------- Open Food Facts cache -------------------------

export async function cacheFood(food: Food): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO cached_foods (id, barcode, name, brand, json, fetched_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    food.id,
    food.barcode ?? null,
    food.name,
    food.brand ?? null,
    JSON.stringify(food),
    Date.now(),
  );
}

export async function getCachedFoodByBarcode(barcode: string): Promise<Food | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ json: string }>(
    'SELECT json FROM cached_foods WHERE barcode = ? LIMIT 1',
    barcode,
  );
  return r ? (JSON.parse(r.json) as Food) : null;
}

export async function getCachedFood(id: string): Promise<Food | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ json: string }>(
    'SELECT json FROM cached_foods WHERE id = ? LIMIT 1',
    id,
  );
  return r ? (JSON.parse(r.json) as Food) : null;
}
