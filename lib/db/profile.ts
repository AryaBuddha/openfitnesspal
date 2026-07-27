import { getDb } from './database';
import type { UserProfile } from '../types';
import { DEFAULT_MACRO_SPLIT } from '../nutrition/calculations';

const PROFILE_KEY = 'profile';

export const DEFAULT_PROFILE: UserProfile = {
  sex: 'female',
  birthYear: 1995,
  heightCm: 170,
  weightKg: 70,
  goalWeightKg: 65,
  activityLevel: 'lightly_active',
  goalType: 'lose',
  weeklyRateKg: 0.5,
  units: 'imperial',
  calorieGoal: 1500,
  macroSplit: { ...DEFAULT_MACRO_SPLIT },
  waterGoalMl: 2000,
  stepGoal: 10000,
  exerciseCaloriesPerWeek: 1500,
  workoutsPerWeek: 3,
  addExerciseCalories: true,
  onboarded: false,
};

export async function getProfile(): Promise<UserProfile> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM kv WHERE key = ?',
    PROFILE_KEY,
  );
  if (!row) return { ...DEFAULT_PROFILE };
  try {
    return { ...DEFAULT_PROFILE, ...(JSON.parse(row.value) as Partial<UserProfile>) };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)',
    PROFILE_KEY,
    JSON.stringify(profile),
  );
}

/** Generic KV helpers for lightweight settings/state. */
export async function getKV(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM kv WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setKV(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, value);
}
