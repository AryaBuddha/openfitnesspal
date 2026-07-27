import { getDb } from './database';
import { uid } from '../id';
import { scaleNutrition, sumNutrition } from '../nutrition/calculations';
import type { DiaryEntry, MealKey, Nutrition } from '../types';

interface DiaryRow {
  id: string;
  date: string;
  meal: MealKey;
  food_id: string;
  name: string;
  brand: string | null;
  serving_description: string;
  quantity: number;
  nutrition: string;
  source: DiaryEntry['source'];
  created_at: number;
}

function rowToEntry(r: DiaryRow): DiaryEntry {
  return {
    id: r.id,
    date: r.date,
    meal: r.meal,
    foodId: r.food_id,
    name: r.name,
    brand: r.brand ?? undefined,
    servingDescription: r.serving_description,
    quantity: r.quantity,
    nutrition: JSON.parse(r.nutrition) as Nutrition,
    source: r.source,
    createdAt: r.created_at,
  };
}

export type NewDiaryEntry = Omit<DiaryEntry, 'id' | 'createdAt'>;

export async function addDiaryEntry(entry: NewDiaryEntry): Promise<DiaryEntry> {
  const db = await getDb();
  const full: DiaryEntry = { ...entry, id: uid('d_'), createdAt: Date.now() };
  await db.runAsync(
    `INSERT INTO diary_entries
       (id, date, meal, food_id, name, brand, serving_description, quantity, nutrition, source, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    full.id,
    full.date,
    full.meal,
    full.foodId,
    full.name,
    full.brand ?? null,
    full.servingDescription,
    full.quantity,
    JSON.stringify(full.nutrition),
    full.source,
    full.createdAt,
  );
  return full;
}

export async function updateDiaryEntry(
  id: string,
  patch: Partial<Pick<DiaryEntry, 'quantity' | 'meal' | 'servingDescription' | 'nutrition'>>,
): Promise<void> {
  const db = await getDb();
  const sets: string[] = [];
  const vals: SQLValue[] = [];
  if (patch.quantity != null) {
    sets.push('quantity = ?');
    vals.push(patch.quantity);
  }
  if (patch.meal != null) {
    sets.push('meal = ?');
    vals.push(patch.meal);
  }
  if (patch.servingDescription != null) {
    sets.push('serving_description = ?');
    vals.push(patch.servingDescription);
  }
  if (patch.nutrition != null) {
    sets.push('nutrition = ?');
    vals.push(JSON.stringify(patch.nutrition));
  }
  if (!sets.length) return;
  vals.push(id);
  await db.runAsync(`UPDATE diary_entries SET ${sets.join(', ')} WHERE id = ?`, ...vals);
}

export async function deleteDiaryEntry(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM diary_entries WHERE id = ?', id);
}

export async function getEntriesForDate(date: string): Promise<DiaryEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DiaryRow>(
    'SELECT * FROM diary_entries WHERE date = ? ORDER BY created_at ASC',
    date,
  );
  return rows.map(rowToEntry);
}

/** Group a day's entries by meal. */
export async function getEntriesByMeal(
  date: string,
): Promise<Record<MealKey, DiaryEntry[]>> {
  const entries = await getEntriesForDate(date);
  const out: Record<MealKey, DiaryEntry[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: [],
  };
  for (const e of entries) out[e.meal].push(e);
  return out;
}

/** Total scaled nutrition (quantity applied) for a set of entries. */
export function totalNutrition(entries: DiaryEntry[]): Nutrition {
  return sumNutrition(entries.map((e) => scaleNutrition(e.nutrition, e.quantity)));
}

export async function getDayNutrition(date: string): Promise<Nutrition> {
  return totalNutrition(await getEntriesForDate(date));
}

/** Copy all entries from one date (optionally a single meal) to another. */
export async function copyDay(
  fromDate: string,
  toDate: string,
  meal?: MealKey,
): Promise<number> {
  const db = await getDb();
  const src = (await getEntriesForDate(fromDate)).filter((e) => !meal || e.meal === meal);
  for (const e of src) {
    await db.runAsync(
      `INSERT INTO diary_entries
         (id, date, meal, food_id, name, brand, serving_description, quantity, nutrition, source, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      uid('d_'),
      toDate,
      meal ?? e.meal,
      e.foodId,
      e.name,
      e.brand ?? null,
      e.servingDescription,
      e.quantity,
      JSON.stringify(e.nutrition),
      e.source,
      Date.now(),
    );
  }
  return src.length;
}

/** Distinct recently-logged foods, most recent first. */
export async function getRecentFoods(limit = 40): Promise<DiaryEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DiaryRow>(
    `SELECT * FROM diary_entries
     WHERE created_at IN (
       SELECT MAX(created_at) FROM diary_entries GROUP BY food_id
     )
     ORDER BY created_at DESC LIMIT ?`,
    limit,
  );
  return rows.map(rowToEntry);
}

/** Most frequently logged foods. */
export async function getFrequentFoods(limit = 40): Promise<DiaryEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DiaryRow & { n: number }>(
    `SELECT *, COUNT(*) as n FROM diary_entries
     GROUP BY food_id ORDER BY n DESC, created_at DESC LIMIT ?`,
    limit,
  );
  return rows.map(rowToEntry);
}

/** All dates that have at least one diary entry, for streak calculations. */
export async function getLoggedDates(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ date: string }>(
    'SELECT DISTINCT date FROM diary_entries ORDER BY date DESC',
  );
  return rows.map((r) => r.date);
}

type SQLValue = string | number | null;
