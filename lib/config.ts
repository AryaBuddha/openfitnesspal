/**
 * Supabase connection config.
 *
 * These are read from EXPO_PUBLIC_* env vars (see .env). The publishable/anon
 * key is safe to ship in the client — access is gated by Row-Level Security.
 * NEVER put the service-role (sb_secret_...) key here.
 *
 * When these are empty the app runs fully local (offline SQLite only) and all
 * cloud auth/sync is disabled — so it works before Supabase is wired up.
 */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;
