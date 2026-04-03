/**
 * @watersync/shared — Authentication Types
 *
 * Types related to authentication, sessions, and user management.
 * Based on Supabase Auth + custom profiles table (SPEC.md).
 */

import type { UserRole } from './database';

// ============================================
// Auth Session
// ============================================
export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: AuthUser;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  full_name: string;
  org_id: string | null;
  is_active: boolean;
}

// ============================================
// Auth Credentials
// ============================================
export interface LoginCredentials {
  username: string;
  password: string;
}

export interface CreateDriverInput {
  full_name: string;
  phone: string;
  username: string;
  password: string;
  truck_plate?: string;
  truck_capacity?: number;
}

export interface CreateOrganizationInput {
  name: string;
  contact_phone: string;
  contact_name: string;
  operating_area?: string;
}

// ============================================
// Auth State
// ============================================
export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated' | 'error';

export interface AuthState {
  status: AuthStatus;
  session: AuthSession | null;
  user: AuthUser | null;
  error: string | null;
}
