/**
 * Supabase Client — Web Dashboard
 *
 * Singleton Supabase client for the web application.
 * Uses localStorage for session persistence.
 *
 * All services import this client — never instantiate directly.
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from '@watersync/shared';

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn(
    '[WaterSync] ⚠️ Missing Supabase environment variables.\n' +
    'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env'
  );
}

// ---------------------------------------------------------------------------
// Client Singleton
// ---------------------------------------------------------------------------

export const supabase = createClient<Database>(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storageKey: 'watersync-web-auth',
    },
    global: {
      headers: {
        'x-watersync-client': 'web-dashboard',
      },
    },
  },
);
