/**
 * Auth Service — Supabase Authentication
 *
 * Handles all authentication operations via Supabase Auth.
 * Username-based login (converted to fake email format).
 * Based on SPEC.md Auth Flow.
 */

import { supabase } from '@/lib/supabase';
import type { AuthSession, AuthUser, LoginCredentials, CreateDriverInput } from '@watersync/shared';

// ============================================
// Sign In
// ============================================

/**
 * Sign in with username + password.
 * Converts username to fake email: username@watersync.local
 */
export async function signIn(credentials: LoginCredentials): Promise<AuthSession> {
  // TODO: Implement signIn via supabase.auth.signInWithPassword
  throw new Error('Not implemented');
}

// ============================================
// Sign Out
// ============================================

/** Sign out the current user and clear local session. */
export async function signOut(): Promise<void> {
  // TODO: Implement signOut via supabase.auth.signOut
  throw new Error('Not implemented');
}

// ============================================
// Get Current User
// ============================================

/** Get the currently authenticated user with profile data. */
export async function getCurrentUser(): Promise<AuthUser | null> {
  // TODO: Implement via supabase.auth.getUser + profiles query
  throw new Error('Not implemented');
}

// ============================================
// Session Management
// ============================================

/** Get the current session (from local storage). */
export async function getSession(): Promise<AuthSession | null> {
  // TODO: Implement via supabase.auth.getSession
  throw new Error('Not implemented');
}

/** Listen for auth state changes. */
export function onAuthStateChange(
  callback: (event: string, session: AuthSession | null) => void
): { unsubscribe: () => void } {
  // TODO: Implement via supabase.auth.onAuthStateChange
  return { unsubscribe: () => {} };
}

// ============================================
// User Management (Admin / NGO)
// ============================================

/** Create a new driver account (called by NGO). */
export async function createDriverAccount(
  orgId: string,
  data: CreateDriverInput
): Promise<AuthUser> {
  // TODO: Implement via supabase.auth.admin.createUser + drivers insert
  throw new Error('Not implemented');
}

/** Reset a user's password (called by Admin/NGO). */
export async function resetPassword(userId: string, newPassword: string): Promise<void> {
  // TODO: Implement via supabase.auth.admin.updateUserById
  throw new Error('Not implemented');
}
