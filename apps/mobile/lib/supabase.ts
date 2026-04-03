/**
 * Supabase Client — Mobile Driver App
 *
 * Singleton Supabase client for React Native (Expo).
 * Uses AsyncStorage for session persistence to survive app restarts.
 *
 * Note: In React Native, localStorage is not available.
 * We must provide a custom storage adapter via AsyncStorage.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ---------------------------------------------------------------------------
// Environment — Expo Constants
// ---------------------------------------------------------------------------
// In Expo, env vars are typically loaded via app.json extras or expo-constants.
// For now, these can be configured here or via a config file.

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn(
    '[WaterSync Mobile] ⚠️ Missing Supabase environment variables.\n' +
    'Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.'
  );
}

// ---------------------------------------------------------------------------
// AsyncStorage Adapter for Supabase Auth
// ---------------------------------------------------------------------------
const ExpoSecureStorageAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    await AsyncStorage.removeItem(key);
  },
};

// ---------------------------------------------------------------------------
// Client Singleton
// ---------------------------------------------------------------------------
export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      storage: ExpoSecureStorageAdapter,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'watersync-mobile-auth',
      flowType: 'pkce',
    },
    global: {
      headers: {
        'x-watersync-client': 'mobile-driver',
      },
    },
  },
);
