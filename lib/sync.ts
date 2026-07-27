/**
 * Offline-first sync engine.
 *
 * Local SQLite is the working store; Supabase is the synced backup / cross-
 * device source of truth. Sync is a union-merge: local rows are upserted to
 * Supabase (keyed by id + user_id), and remote rows missing locally are pulled
 * down. This makes the app fully usable offline and backs data up when online.
 *
 * v1 scope: additive merge with last-write-wins on push. Deletions are not yet
 * propagated across devices (a tombstone table is the planned follow-up).
 */
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { getDb } from './db/database';
import { getProfile, saveProfile } from './db/profile';
import type { UserProfile } from './types';

// Tables whose rows carry a globally-unique `id` and a `user_id` column.
const ID_TABLES = [
  'diary_entries',
  'exercise_entries',
  'weight_entries',
  'measurement_entries',
  'water_entries',
  'custom_foods',
  'recipes',
  'saved_meals',
] as const;

// ------------------------------ status store -------------------------------

export interface SyncStatus {
  syncing: boolean;
  lastSyncAt: number | null;
  lastError: string | null;
}

let status: SyncStatus = { syncing: false, lastSyncAt: null, lastError: null };
const listeners = new Set<(s: SyncStatus) => void>();

function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch };
  listeners.forEach((l) => l(status));
}

export function useSyncStatus(): SyncStatus {
  const [s, setS] = useState(status);
  useEffect(() => {
    listeners.add(setS);
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}

// -------------------------------- sync core --------------------------------

let inFlight: Promise<void> | null = null;

export function runSync(): Promise<void> {
  if (!supabase) return Promise.resolve();
  if (inFlight) return inFlight;
  inFlight = doSync().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function doSync(): Promise<void> {
  if (!supabase) return;
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return;

  setStatus({ syncing: true, lastError: null });
  try {
    await syncProfile(userId);
    for (const table of ID_TABLES) {
      await syncIdTable(table, userId);
    }
    setStatus({ syncing: false, lastSyncAt: Date.now() });
  } catch (e: any) {
    setStatus({ syncing: false, lastError: e?.message ?? 'Sync failed' });
  }
}

async function syncIdTable(table: string, userId: string): Promise<void> {
  if (!supabase) return;
  const db = await getDb();

  // Push: upsert every local row (tagged with user_id).
  const localRows = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${table}`);
  if (localRows.length) {
    const payload = localRows.map((r) => ({ ...r, user_id: userId }));
    const { error } = await supabase.from(table).upsert(payload, { onConflict: 'id' });
    if (error) throw new Error(`${table}: ${error.message}`);
  }

  // Pull: fetch this user's remote rows and insert any missing locally.
  const { data: remoteRows, error: pullErr } = await supabase.from(table).select('*').eq('user_id', userId);
  if (pullErr) throw new Error(`${table}: ${pullErr.message}`);
  const localIds = new Set(localRows.map((r) => String(r.id)));
  for (const remote of remoteRows ?? []) {
    if (localIds.has(String(remote.id))) continue;
    const { user_id, ...rest } = remote as Record<string, unknown>;
    const cols = Object.keys(rest);
    const placeholders = cols.map(() => '?').join(', ');
    await db.runAsync(
      `INSERT OR IGNORE INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`,
      ...cols.map((c) => rest[c] as any),
    );
  }
}

/** Profile is stored one-row-per-user in a `profiles` table (jsonb data). */
async function syncProfile(userId: string): Promise<void> {
  if (!supabase) return;
  const local = await getProfile();

  // Pull remote profile; adopt it only if this device hasn't onboarded yet.
  const { data: remote } = await supabase.from('profiles').select('data, updated_at').eq('user_id', userId).maybeSingle();
  if (remote?.data && !local.onboarded) {
    await saveProfile({ ...(remote.data as UserProfile), onboarded: true });
  }

  // Push local profile up.
  await supabase.from('profiles').upsert(
    { user_id: userId, data: local, updated_at: new Date().toISOString() },
    { onConflict: 'user_id' },
  );
}
