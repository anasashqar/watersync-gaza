/**
 * @watersync/shared — Authentication Types
 *
 * Types related to authentication, sessions, and user management.
 * Based on Supabase Auth + custom profiles table (SPEC.md).
 *
 * Used by:
 * - Web Dashboard (src/services/authService.ts)
 * - Mobile Driver App (apps/mobile/services/authService.ts)
 */

import type { UserRole } from './database';

// ============================================
// Auth Session
// ============================================

/** Represents an authenticated user session with tokens and profile data */
export interface AuthSession {
  /** JWT access token for API requests */
  access_token: string;
  /** Token used to refresh the access token */
  refresh_token: string;
  /** Unix timestamp (seconds) when the access token expires */
  expires_at: number;
  /** Authenticated user with profile data */
  user: AuthUser;
}

/** Authenticated user with profile data merged from auth.users + profiles table */
export interface AuthUser {
  /** UUID from auth.users — same as profiles.id */
  id: string;
  /** Fake email: username@watersync.local */
  email: string;
  /** User role: admin | ngo | driver */
  role: UserRole;
  /** Full display name */
  full_name: string;
  /** Organization ID (null for admin users) */
  org_id: string | null;
  /** Whether the user account is active */
  is_active: boolean;
}

// ============================================
// Auth Credentials
// ============================================

/** Credentials for signing in */
export interface LoginCredentials {
  /** Username (not email — converted to username@watersync.local internally) */
  username: string;
  /** Password (min 6 characters per SPEC.md) */
  password: string;
}

/** Input for creating a new driver account (by NGO) */
export interface CreateDriverInput {
  full_name: string;
  phone: string;
  username: string;
  password: string;
  truck_plate?: string;
  truck_capacity?: number;
}

/** Input for creating a new organization (NGO application) */
export interface CreateOrganizationInput {
  name: string;
  contact_phone: string;
  contact_name: string;
  operating_area?: string;
}

// ============================================
// Auth State (for stores / state management)
// ============================================

/** Authentication lifecycle status */
export type AuthStatus =
  | 'idle'             // Initial state — not yet checked
  | 'loading'          // Checking session / signing in
  | 'authenticated'    // User is signed in
  | 'unauthenticated'  // No session / signed out
  | 'error';           // Auth operation failed

/** Complete auth state for Zustand / React state */
export interface AuthState {
  /** Current auth lifecycle status */
  status: AuthStatus;
  /** Active session (null when not authenticated) */
  session: AuthSession | null;
  /** Current user profile (null when not authenticated) */
  user: AuthUser | null;
  /** Last error message (null when no error) */
  error: string | null;
}

// ============================================
// Auth Events
// ============================================

/** Events emitted by onAuthStateChange */
export type AuthEvent =
  | 'SIGNED_IN'
  | 'SIGNED_OUT'
  | 'TOKEN_REFRESHED'
  | 'USER_UPDATED'
  | 'PASSWORD_RECOVERY'
  | 'INITIAL_SESSION';

// ============================================
// Auth Response Wrappers
// ============================================

/** Generic result type for auth operations */
export interface AuthResult<T = void> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code: string;
  };
}
