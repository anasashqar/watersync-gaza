/**
 * Supabase Client — Web Dashboard
 *
 * Singleton Supabase client instance with Database type safety.
 * All Supabase interactions go through services/, not directly from components.
 *
 * Configuration:
 * - persistSession: keeps JWT in localStorage for offline usage
 * - autoRefreshToken: silently refreshes before 7-day expiry
 * - detectSessionInUrl: disabled (no OAuth / magic-link flow)
 * - storage key: prefixed with 'watersync-' to avoid collisions
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

// ---------------------------------------------------------------------------
// Environment Variables
// ---------------------------------------------------------------------------
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[WaterSync] ⚠️ Missing Supabase environment variables.\n' +
    'Copy .env.example to .env and fill in your credentials.\n' +
    'The app will work in offline/demo mode until configured.'
  );
}

// ---------------------------------------------------------------------------
// Client Singleton
// ---------------------------------------------------------------------------

/**
 * Typed Supabase client for the web dashboard.
 *
 * Usage:
 * ```ts
 * import { supabase } from '@/lib/supabase';
 * const { data } = await supabase.from('profiles').select('*');
 * ```
 */
export const supabase: SupabaseClient<Database> = createClient<Database>(
  supabaseUrl ?? '',
  supabaseAnonKey ?? '',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'watersync-auth',
      // flowType 'pkce' is the default in v2 and most secure for SPAs
      flowType: 'pkce',
    },
    realtime: {
      params: {
        // Heartbeat interval for Realtime (ms). Default is 30 s.
        eventsPerSecond: 10,
      },
    },
    global: {
      headers: {
        'x-watersync-client': 'web-dashboard',
      },
    },
  },
);

// ---------------------------------------------------------------------------
// Convenience Helpers
// ---------------------------------------------------------------------------

/**
 * Shorthand to get the current session synchronously from localStorage cache.
 * Returns null when no session exists.
 */
export async function getSupabaseSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

/**
 * Shorthand to get the current authenticated user ID.
 * Returns null when not signed in.
 */
export async function getSupabaseUserId(): Promise<string | null> {
  const session = await getSupabaseSession();
  return session?.user?.id ?? null;
}
