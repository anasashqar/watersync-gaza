/**
 * Supabase Client — Web Dashboard
 *
 * Singleton Supabase client instance.
 * All Supabase interactions go through services/, not directly from components.
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[WaterSync] Missing Supabase environment variables. ' +
    'Copy .env.example to .env and fill in your credentials.'
  );
}

export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
