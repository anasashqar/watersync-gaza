/**
 * Auth Service — Mobile App Authentication
 *
 * Handles driver authentication with Supabase.
 * Session persisted locally for offline access.
 */

import type { AuthSession, LoginCredentials } from '@watersync/shared';
// import { supabase } from '../lib/supabase';

// ============================================
// Authentication
// ============================================

/** Sign in with username + password. */
export async function signIn(credentials: LoginCredentials): Promise<AuthSession> {
  // TODO: Convert username to fake email (username@watersync.local)
  // TODO: Call supabase.auth.signInWithPassword
  // TODO: Store session locally (AsyncStorage)
  // TODO: Return session
  throw new Error('Not implemented');
}

/** Sign out and clear local session. */
export async function signOut(): Promise<void> {
  // TODO: Call supabase.auth.signOut
  // TODO: Clear local session from AsyncStorage
  throw new Error('Not implemented');
}

// ============================================
// Session Management
// ============================================

/** Get stored session (for offline use). */
export async function getStoredSession(): Promise<AuthSession | null> {
  // TODO: Read session from AsyncStorage
  // TODO: Check if expired
  // TODO: Return null if expired or not found
  return null;
}

/** Refresh the auth token. */
export async function refreshToken(): Promise<AuthSession | null> {
  // TODO: Call supabase.auth.refreshSession
  // TODO: Update local storage
  return null;
}
