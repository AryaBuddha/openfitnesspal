import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from './config';

/**
 * The shared Supabase client, or null when the app isn't configured for cloud
 * sync yet. Callers must handle the null case (offline-only mode).
 *
 * Sessions persist in localStorage (the supabase-js default on web) and
 * `detectSessionInUrl` completes magic-link / OAuth redirects automatically.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;

export { isSupabaseConfigured };
