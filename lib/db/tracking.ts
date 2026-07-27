/** Weight, body-measurement and water repositories. */
import { getDb } from './database';
import { uid } from '../id';
import type { MeasurementEntry, WaterEntry, WeightEntry } from '../types';

// ------------------------------- Weight ------------------------------------

export async function logWeight(date: string, weightKg: number): Promise<WeightEntry> {
  const db = await getDb();
  // One weight per day — replace an existing entry for that date.
  await db.runAsync('DELETE FROM weight_entries WHERE date = ?', date);
  const entry: WeightEntry = { id: uid('w_'), date, weightKg, createdAt: Date.now() };
  await db.runAsync(
    'INSERT INTO weight_entries (id, date, weight_kg, created_at) VALUES (?, ?, ?, ?)',
    entry.id,
    entry.date,
    entry.weightKg,
    entry.createdAt,
  );
  return entry;
}

export async function getWeightHistory(): Promise<WeightEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; date: string; weight_kg: number; created_at: number }>(
    'SELECT * FROM weight_entries ORDER BY date ASC',
  );
  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    weightKg: r.weight_kg,
    createdAt: r.created_at,
  }));
}

export async function getLatestWeight(): Promise<WeightEntry | null> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ id: string; date: string; weight_kg: number; created_at: number }>(
    'SELECT * FROM weight_entries ORDER BY date DESC LIMIT 1',
  );
  return r ? { id: r.id, date: r.date, weightKg: r.weight_kg, createdAt: r.created_at } : null;
}

export async function deleteWeight(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM weight_entries WHERE id = ?', id);
}

// ---------------------------- Measurements ---------------------------------

export const MEASUREMENT_TYPES = [
  { key: 'waist', label: 'Waist' },
  { key: 'neck', label: 'Neck' },
  { key: 'hips', label: 'Hips' },
  { key: 'chest', label: 'Chest' },
  { key: 'arm', label: 'Arm' },
  { key: 'forearm', label: 'Forearm' },
  { key: 'thigh', label: 'Thigh' },
  { key: 'calf', label: 'Calf' },
] as const;

export async function logMeasurement(
  date: string,
  key: string,
  valueCm: number,
): Promise<MeasurementEntry> {
  const db = await getDb();
  await db.runAsync('DELETE FROM measurement_entries WHERE date = ? AND key = ?', date, key);
  const entry: MeasurementEntry = { id: uid('m_'), date, key, valueCm, createdAt: Date.now() };
  await db.runAsync(
    'INSERT INTO measurement_entries (id, date, key, value_cm, created_at) VALUES (?, ?, ?, ?, ?)',
    entry.id,
    entry.date,
    entry.key,
    entry.valueCm,
    entry.createdAt,
  );
  return entry;
}

export async function getMeasurementHistory(key: string): Promise<MeasurementEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; date: string; key: string; value_cm: number; created_at: number }>(
    'SELECT * FROM measurement_entries WHERE key = ? ORDER BY date ASC',
    key,
  );
  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    key: r.key,
    valueCm: r.value_cm,
    createdAt: r.created_at,
  }));
}

export async function getLatestMeasurements(): Promise<Record<string, MeasurementEntry>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ id: string; date: string; key: string; value_cm: number; created_at: number }>(
    `SELECT * FROM measurement_entries
     WHERE created_at IN (SELECT MAX(created_at) FROM measurement_entries GROUP BY key)`,
  );
  const out: Record<string, MeasurementEntry> = {};
  for (const r of rows) {
    out[r.key] = { id: r.id, date: r.date, key: r.key, valueCm: r.value_cm, createdAt: r.created_at };
  }
  return out;
}

// ------------------------------- Water -------------------------------------

export async function addWater(date: string, amountMl: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO water_entries (id, date, amount_ml, created_at) VALUES (?, ?, ?, ?)',
    uid('h_'),
    date,
    amountMl,
    Date.now(),
  );
}

export async function getWaterTotal(date: string): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(amount_ml) as total FROM water_entries WHERE date = ?',
    date,
  );
  return Math.round(row?.total ?? 0);
}

/** Remove the most recent water entry for a day (undo). */
export async function removeLastWater(date: string): Promise<void> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM water_entries WHERE date = ? ORDER BY created_at DESC LIMIT 1',
    date,
  );
  if (row) await db.runAsync('DELETE FROM water_entries WHERE id = ?', row.id);
}

export async function clearWater(date: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM water_entries WHERE date = ?', date);
}
