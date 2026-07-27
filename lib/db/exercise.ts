import { getDb } from './database';
import { uid } from '../id';
import type { ExerciseEntry } from '../types';

interface ExRow {
  id: string;
  date: string;
  type: ExerciseEntry['type'];
  name: string;
  duration_min: number | null;
  calories_burned: number | null;
  sets: number | null;
  reps: number | null;
  weight_kg: number | null;
  created_at: number;
}

function rowToEx(r: ExRow): ExerciseEntry {
  return {
    id: r.id,
    date: r.date,
    type: r.type,
    name: r.name,
    durationMin: r.duration_min ?? undefined,
    caloriesBurned: r.calories_burned ?? undefined,
    sets: r.sets ?? undefined,
    reps: r.reps ?? undefined,
    weightKg: r.weight_kg ?? undefined,
    createdAt: r.created_at,
  };
}

export type NewExercise = Omit<ExerciseEntry, 'id' | 'createdAt'>;

export async function addExercise(ex: NewExercise): Promise<ExerciseEntry> {
  const db = await getDb();
  const full: ExerciseEntry = { ...ex, id: uid('e_'), createdAt: Date.now() };
  await db.runAsync(
    `INSERT INTO exercise_entries
       (id, date, type, name, duration_min, calories_burned, sets, reps, weight_kg, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    full.id,
    full.date,
    full.type,
    full.name,
    full.durationMin ?? null,
    full.caloriesBurned ?? null,
    full.sets ?? null,
    full.reps ?? null,
    full.weightKg ?? null,
    full.createdAt,
  );
  return full;
}

export async function deleteExercise(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM exercise_entries WHERE id = ?', id);
}

export async function getExercisesForDate(date: string): Promise<ExerciseEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ExRow>(
    'SELECT * FROM exercise_entries WHERE date = ? ORDER BY created_at ASC',
    date,
  );
  return rows.map(rowToEx);
}

export async function getCaloriesBurned(date: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(calories_burned) as total FROM exercise_entries WHERE date = ?',
    date,
  );
  return Math.round(row?.total ?? 0);
}

export async function getExerciseMinutes(date: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(duration_min) as total FROM exercise_entries WHERE date = ?',
    date,
  );
  return Math.round(row?.total ?? 0);
}

/** Distinct recent exercises for quick re-logging. */
export async function getRecentExercises(limit = 20): Promise<ExerciseEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ExRow>(
    `SELECT * FROM exercise_entries
     WHERE created_at IN (SELECT MAX(created_at) FROM exercise_entries GROUP BY name)
     ORDER BY created_at DESC LIMIT ?`,
    limit,
  );
  return rows.map(rowToEx);
}
