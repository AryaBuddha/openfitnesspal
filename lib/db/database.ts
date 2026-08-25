/**
 * SQLite database bootstrap for OpenFitnessPal.
 *
 * Everything is stored on-device — there is no server — so the app is free to
 * run and works fully offline. The schema is created idempotently and a simple
 * user_version-based migration lets us evolve it over time.
 */

import * as SQLite from 'expo-sqlite';

const DB_NAME = 'openfitnesspal.db';
const SCHEMA_VERSION = 1;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS kv (
  key   TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS diary_entries (
  id                  TEXT PRIMARY KEY NOT NULL,
  date                TEXT NOT NULL,
  meal                TEXT NOT NULL,
  food_id             TEXT NOT NULL,
  name                TEXT NOT NULL,
  brand               TEXT,
  serving_description TEXT NOT NULL,
  quantity            REAL NOT NULL,
  nutrition           TEXT NOT NULL,
  source              TEXT NOT NULL,
  created_at          INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_diary_date ON diary_entries(date);
CREATE INDEX IF NOT EXISTS idx_diary_food ON diary_entries(food_id);

CREATE TABLE IF NOT EXISTS exercise_entries (
  id             TEXT PRIMARY KEY NOT NULL,
  date           TEXT NOT NULL,
  type           TEXT NOT NULL,
  name           TEXT NOT NULL,
  duration_min   REAL,
  calories_burned REAL,
  sets           INTEGER,
  reps           INTEGER,
  weight_kg      REAL,
  created_at     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_exercise_date ON exercise_entries(date);

CREATE TABLE IF NOT EXISTS weight_entries (
  id         TEXT PRIMARY KEY NOT NULL,
  date       TEXT NOT NULL,
  weight_kg  REAL NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_weight_date ON weight_entries(date);

CREATE TABLE IF NOT EXISTS measurement_entries (
  id         TEXT PRIMARY KEY NOT NULL,
  date       TEXT NOT NULL,
  key        TEXT NOT NULL,
  value_cm   REAL NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_measure_date ON measurement_entries(date);

CREATE TABLE IF NOT EXISTS water_entries (
  id         TEXT PRIMARY KEY NOT NULL,
  date       TEXT NOT NULL,
  amount_ml  REAL NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_water_date ON water_entries(date);

CREATE TABLE IF NOT EXISTS custom_foods (
  id                   TEXT PRIMARY KEY NOT NULL,
  name                 TEXT NOT NULL,
  brand                TEXT,
  barcode              TEXT,
  serving_description  TEXT NOT NULL,
  serving_weight_grams REAL,
  nutrition            TEXT NOT NULL,
  servings             TEXT,
  created_at           INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_custom_food_barcode ON custom_foods(barcode);

CREATE TABLE IF NOT EXISTS cached_foods (
  id         TEXT PRIMARY KEY NOT NULL,
  barcode    TEXT,
  name       TEXT NOT NULL,
  brand      TEXT,
  json       TEXT NOT NULL,
  fetched_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_cached_barcode ON cached_foods(barcode);

CREATE TABLE IF NOT EXISTS recipes (
  id          TEXT PRIMARY KEY NOT NULL,
  name        TEXT NOT NULL,
  servings    REAL NOT NULL,
  ingredients TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_meals (
  id         TEXT PRIMARY KEY NOT NULL,
  name       TEXT NOT NULL,
  items      TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
`;

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  try {
    // WAL speeds up native SQLite; the web (wa-sqlite/OPFS) backend may not
    // support it, in which case the default journal mode is fine.
    await db.execAsync('PRAGMA journal_mode = WAL;');
  } catch {
    // ignore — journal mode is a performance hint, not a requirement
  }
  await db.execAsync(SCHEMA);
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  const current = row?.user_version ?? 0;
  if (current < SCHEMA_VERSION) {
    // Future migrations branch on `current` here.
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
  }
}

/** Get the shared database handle, initializing the schema on first call. */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
      await migrate(db);
      return db;
    });
  }
  return dbPromise;
}

/** Wipe all user data (used by "reset app" in settings). */
export async function resetDatabase(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    DELETE FROM kv;
    DELETE FROM diary_entries;
    DELETE FROM exercise_entries;
    DELETE FROM weight_entries;
    DELETE FROM measurement_entries;
    DELETE FROM water_entries;
    DELETE FROM custom_foods;
    DELETE FROM cached_foods;
    DELETE FROM recipes;
    DELETE FROM saved_meals;
  `);
}
