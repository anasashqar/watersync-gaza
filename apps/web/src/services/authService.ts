/**
 * Auth Service — Supabase Authentication (Web Dashboard)
 *
 * Handles all authentication operations via Supabase Auth.
 * Username-based login (converted to fake email format: username@watersync.local).
 * Based on SPEC.md Auth Flow.
 *
 * ⚠️ All Supabase interactions go through this service layer —
 *    never call supabase.auth directly from components.
 */

import { supabase } from '@/lib/supabase';
import { generateFakeEmail, extractUsername } from '@watersync/shared';
import { LoginSchema, CreateDriverSchema } from '@watersync/shared';
import type {
  AuthSession,
  AuthUser,
  LoginCredentials,
  CreateDriverInput,
  UserRole,
  Profile,
} from '@watersync/shared';

// ============================================
// Error Types
// ============================================

/** Auth-specific error with user-friendly Arabic messages */
export class AuthError extends Error {
  readonly code: string;
  readonly originalError: unknown;

  constructor(
    message: string,
    code: string = 'AUTH_ERROR',
    originalError?: unknown,
  ) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.originalError = originalError;
  }
}

/** Map Supabase error codes to Arabic user-friendly messages */
function mapAuthError(error: { message: string; status?: number }): AuthError {
  const msg = error.message.toLowerCase();

  if (msg.includes('invalid login credentials')) {
    return new AuthError('اسم المستخدم أو كلمة المرور غير صحيحة', 'INVALID_CREDENTIALS');
  }
  if (msg.includes('email not confirmed')) {
    return new AuthError('الحساب غير مفعّل. تواصل مع المسؤول.', 'EMAIL_NOT_CONFIRMED');
  }
  if (msg.includes('user already registered')) {
    return new AuthError('اسم المستخدم مسجّل مسبقاً', 'USER_EXISTS');
  }
  if (msg.includes('too many requests') || error.status === 429) {
    return new AuthError('محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.', 'RATE_LIMITED');
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return new AuthError('لا يوجد اتصال بالإنترنت. تحقق من الشبكة.', 'NETWORK_ERROR');
  }

  return new AuthError(
    error.message || 'حدث خطأ غير متوقع',
    'UNKNOWN_ERROR',
  );
}

// ============================================
// Sign In
// ============================================

/**
 * Sign in with username + password.
 *
 * Converts the username to a fake email (username@watersync.local)
 * as Supabase Auth requires email format.
 *
 * @returns Full AuthSession with user profile data
 * @throws AuthError with Arabic error message
 */
export async function signIn(credentials: LoginCredentials): Promise<AuthSession> {
  // 1. Validate input with Zod
  const validation = LoginSchema.safeParse(credentials);
  if (!validation.success) {
    const firstError = validation.error.errors[0];
    throw new AuthError(firstError.message, 'VALIDATION_ERROR');
  }

  const { username, password } = validation.data;
  const email = generateFakeEmail(username);

  // 2. Sign in via Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError) {
    throw mapAuthError(authError);
  }

  if (!authData.session || !authData.user) {
    throw new AuthError('فشل تسجيل الدخول — لم يتم إنشاء جلسة', 'NO_SESSION');
  }

  // 3. Fetch user profile from profiles table
  const profile = await fetchUserProfile(authData.user.id);

  // 4. Check if user is active
  if (!profile.is_active) {
    // Sign out immediately — inactive users cannot access the system
    await supabase.auth.signOut();
    throw new AuthError('هذا الحساب معطّل. تواصل مع المسؤول.', 'ACCOUNT_DISABLED');
  }

  // 5. Build and return AuthSession
  return {
    access_token: authData.session.access_token,
    refresh_token: authData.session.refresh_token,
    expires_at: authData.session.expires_at ?? 0,
    user: {
      id: authData.user.id,
      email: authData.user.email ?? email,
      role: profile.role as UserRole,
      full_name: profile.full_name,
      org_id: profile.org_id,
      is_active: profile.is_active ?? true,
    },
  };
}

// ============================================
// Sign Out
// ============================================

/**
 * Sign out the current user.
 * Clears the Supabase session from localStorage.
 */
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();

  if (error) {
    // Log but don't throw — we want to clear local state regardless
    console.error('[WaterSync] Sign out error:', error.message);
  }
}

// ============================================
// Get Current User
// ============================================

/**
 * Get the currently authenticated user with complete profile data.
 * Returns null if no active session exists.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  // 1. Get current auth session
  const { data: { session } } = await supabase.auth.getSession();

  if (!session?.user) {
    return null;
  }

  try {
    // 2. Fetch profile
    const profile = await fetchUserProfile(session.user.id);

    return {
      id: session.user.id,
      email: session.user.email ?? '',
      role: profile.role as UserRole,
      full_name: profile.full_name,
      org_id: profile.org_id,
      is_active: profile.is_active ?? true,
    };
  } catch {
    // Profile missing or error — return null (session exists but incomplete)
    console.warn('[WaterSync] Failed to fetch profile for authenticated user');
    return null;
  }
}

// ============================================
// Session Management
// ============================================

/**
 * Get the current session from local storage cache.
 * Does NOT make a network request to verify the token.
 */
export async function getSession(): Promise<AuthSession | null> {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session?.user) {
    return null;
  }

  // Fetch profile for the session
  try {
    const profile = await fetchUserProfile(session.user.id);

    return {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: session.expires_at ?? 0,
      user: {
        id: session.user.id,
        email: session.user.email ?? '',
        role: profile.role as UserRole,
        full_name: profile.full_name,
        org_id: profile.org_id,
        is_active: profile.is_active ?? true,
      },
    };
  } catch {
    return null;
  }
}

/**
 * Listen for auth state changes (sign in, sign out, token refresh).
 * Returns an unsubscribe function.
 *
 * @example
 * ```ts
 * const { unsubscribe } = onAuthStateChange((event, session) => {
 *   if (event === 'SIGNED_OUT') { router.push('/login'); }
 * });
 * // Later: unsubscribe();
 * ```
 */
export function onAuthStateChange(
  callback: (event: string, session: AuthSession | null) => void,
): { unsubscribe: () => void } {
  const { data: { subscription } } = supabase.auth.onAuthStateChange(
    async (event: string, session: { user: { id: string; email?: string }; access_token: string; refresh_token: string; expires_at?: number } | null) => {
      if (!session) {
        callback(event, null);
        return;
      }

      // Build AuthSession with profile data
      try {
        const profile = await fetchUserProfile(session.user.id);

        callback(event, {
          access_token: session.access_token,
          refresh_token: session.refresh_token,
          expires_at: session.expires_at ?? 0,
          user: {
            id: session.user.id,
            email: session.user.email ?? '',
            role: profile.role as UserRole,
            full_name: profile.full_name,
            org_id: profile.org_id,
            is_active: profile.is_active ?? true,
          },
        });
      } catch {
        // If profile fetch fails, still notify with null session
        callback(event, null);
      }
    },
  );

  return {
    unsubscribe: () => subscription.unsubscribe(),
  };
}

// ============================================
// User Management (Admin / NGO)
// ============================================

/**
 * Create a new driver account.
 * Called by NGO managers from the web dashboard.
 *
 * Flow:
 * 1. Validate input
 * 2. Create Supabase Auth user (email = username@watersync.local)
 * 3. Create profile record (role = 'driver')
 * 4. Create drivers record (with truck info)
 *
 * ⚠️ Note: This uses supabase.auth.signUp which creates a user and signs them in.
 *    In production, use a Supabase Edge Function with service_role key for
 *    admin-only user creation without signing in as the new user.
 */
export async function createDriverAccount(
  orgId: string,
  data: CreateDriverInput,
): Promise<AuthUser> {
  // 1. Validate input
  const validation = CreateDriverSchema.safeParse(data);
  if (!validation.success) {
    const firstError = validation.error.errors[0];
    throw new AuthError(firstError.message, 'VALIDATION_ERROR');
  }

  const { full_name, phone, username, password, truck_plate, truck_capacity } = validation.data;
  const email = generateFakeEmail(username);

  // 2. Create Supabase Auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name,
        role: 'driver' as UserRole,
        org_id: orgId,
      },
    },
  });

  if (authError) {
    throw mapAuthError(authError);
  }

  if (!authData.user) {
    throw new AuthError('فشل إنشاء الحساب', 'SIGNUP_FAILED');
  }

  const userId = authData.user.id;

  // 3. Create profile record
  const { error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      role: 'driver' as const,
      full_name,
      phone,
      org_id: orgId,
      is_active: true,
    });

  if (profileError) {
    console.error('[WaterSync] Failed to create profile:', profileError);
    throw new AuthError('فشل إنشاء الملف الشخصي', 'PROFILE_CREATE_FAILED');
  }

  // 4. Create drivers record
  const { error: driverError } = await supabase
    .from('drivers')
    .insert({
      user_id: userId,
      org_id: orgId,
      truck_plate: truck_plate ?? null,
      truck_capacity: truck_capacity ?? 15,
      is_active: true,
    });

  if (driverError) {
    console.error('[WaterSync] Failed to create driver record:', driverError);
    throw new AuthError('فشل إنشاء سجل السائق', 'DRIVER_CREATE_FAILED');
  }

  return {
    id: userId,
    email,
    role: 'driver',
    full_name,
    org_id: orgId,
    is_active: true,
  };
}

/**
 * Reset a user's password.
 * Can be called by Admin (any user) or NGO (their drivers only).
 *
 * ⚠️ Note: This requires the current user to re-authenticate or
 *    use a service_role key via Edge Function in production.
 *    For now, implemented as password update for the current user.
 */
export async function resetPassword(
  _userId: string,
  newPassword: string,
): Promise<void> {
  if (newPassword.length < 6) {
    throw new AuthError('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'VALIDATION_ERROR');
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) {
    throw mapAuthError(error);
  }
}

// ============================================
// Internal Helpers
// ============================================

/**
 * Fetch user profile from the profiles table.
 * Used internally to enrich auth sessions with role/org data.
 *
 * @throws AuthError if profile not found
 */
async function fetchUserProfile(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !data) {
    throw new AuthError(
      'لم يتم العثور على ملف المستخدم',
      'PROFILE_NOT_FOUND',
      error,
    );
  }

  return data as Profile;
}

// ============================================
// Username Utilities (re-exported for convenience)
// ============================================
export { generateFakeEmail, extractUsername };
