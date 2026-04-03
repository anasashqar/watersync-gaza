/**
 * Auth Service — Mobile Driver App Authentication
 *
 * Handles driver authentication with Supabase.
 * Session persisted via AsyncStorage for offline access.
 *
 * Key differences from web auth service:
 * - Uses AsyncStorage instead of localStorage
 * - Only driver role functions (no createDriverAccount)
 * - Stores session locally for offline trip access
 * - Exposes driver-specific profile data (truck info)
 */

import { supabase } from '../lib/supabase';
import { generateFakeEmail } from '@watersync/shared';
import { LoginSchema } from '@watersync/shared';
import type {
  AuthSession,
  AuthUser,
  LoginCredentials,
  Profile,
  Driver,
} from '@watersync/shared';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================
// Storage Keys
// ============================================
const STORAGE_KEYS = {
  SESSION: 'watersync:driver:session',
  PROFILE: 'watersync:driver:profile',
  DRIVER_INFO: 'watersync:driver:info',
} as const;

// ============================================
// Error Types
// ============================================

export class MobileAuthError extends Error {
  constructor(
    message: string,
    public readonly code: string = 'AUTH_ERROR',
  ) {
    super(message);
    this.name = 'MobileAuthError';
  }
}

function mapMobileAuthError(error: { message: string; status?: number }): MobileAuthError {
  const msg = error.message.toLowerCase();

  if (msg.includes('invalid login credentials')) {
    return new MobileAuthError('اسم المستخدم أو كلمة المرور غير صحيحة', 'INVALID_CREDENTIALS');
  }
  if (msg.includes('too many requests') || error.status === 429) {
    return new MobileAuthError('محاولات كثيرة. انتظر قليلاً.', 'RATE_LIMITED');
  }
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) {
    return new MobileAuthError('لا يوجد اتصال بالإنترنت', 'NETWORK_ERROR');
  }

  return new MobileAuthError(error.message || 'حدث خطأ غير متوقع', 'UNKNOWN_ERROR');
}

// ============================================
// Driver Profile Type
// ============================================
export interface DriverProfile extends AuthUser {
  truck_plate: string | null;
  truck_capacity: number;
  driver_id: string;
}

// ============================================
// Authentication
// ============================================

/**
 * Sign in with username + password.
 *
 * After successful auth:
 * 1. Fetches the driver profile from Supabase
 * 2. Caches profile + driver info to AsyncStorage (for offline use)
 * 3. Returns the full session
 */
export async function signIn(credentials: LoginCredentials): Promise<AuthSession> {
  // 1. Validate input
  const validation = LoginSchema.safeParse(credentials);
  if (!validation.success) {
    const firstError = validation.error.errors[0];
    throw new MobileAuthError(firstError.message, 'VALIDATION_ERROR');
  }

  const { username, password } = validation.data;
  const email = generateFakeEmail(username);

  // 2. Authenticate with Supabase
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError) {
    throw mapMobileAuthError(authError);
  }

  if (!authData.session || !authData.user) {
    throw new MobileAuthError('فشل تسجيل الدخول', 'NO_SESSION');
  }

  // 3. Fetch profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authData.user.id)
    .single();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    throw new MobileAuthError('لم يتم العثور على ملف المستخدم', 'PROFILE_NOT_FOUND');
  }

  const typedProfile = profile as Profile;

  // 4. Verify the user is a driver
  if (typedProfile.role !== 'driver') {
    await supabase.auth.signOut();
    throw new MobileAuthError(
      'هذا التطبيق مخصص للسائقين فقط. استخدم لوحة التحكم على الويب.',
      'NOT_A_DRIVER',
    );
  }

  // 5. Check if account is active
  if (!typedProfile.is_active) {
    await supabase.auth.signOut();
    throw new MobileAuthError('هذا الحساب معطّل. تواصل مع المسؤول.', 'ACCOUNT_DISABLED');
  }

  // 6. Fetch driver-specific info (truck plate, capacity)
  const { data: driverInfo } = await supabase
    .from('drivers')
    .select('*')
    .eq('user_id', authData.user.id)
    .eq('is_active', true)
    .single();

  // 7. Build session
  const session: AuthSession = {
    access_token: authData.session.access_token,
    refresh_token: authData.session.refresh_token,
    expires_at: authData.session.expires_at ?? 0,
    user: {
      id: authData.user.id,
      email: authData.user.email ?? email,
      role: typedProfile.role,
      full_name: typedProfile.full_name,
      org_id: typedProfile.org_id,
      is_active: typedProfile.is_active,
    },
  };

  // 8. Cache to AsyncStorage for offline access
  await cacheSessionLocally(session, typedProfile, driverInfo as Driver | null);

  return session;
}

/**
 * Sign out and clear all local session data.
 */
export async function signOut(): Promise<void> {
  // Sign out from Supabase (clears the auth token)
  try {
    await supabase.auth.signOut();
  } catch (err) {
    // Network might be down — proceed to clear local cache anyway
    console.warn('[WaterSync Mobile] Sign out network error:', err);
  }

  // Clear locally cached session data
  await clearLocalCache();
}

// ============================================
// Session Management
// ============================================

/**
 * Get stored session from AsyncStorage.
 * Used for offline access — when the driver has no internet.
 *
 * Returns null if:
 * - No session found
 * - Session has expired
 */
export async function getStoredSession(): Promise<AuthSession | null> {
  try {
    const cached = await AsyncStorage.getItem(STORAGE_KEYS.SESSION);
    if (!cached) return null;

    const session: AuthSession = JSON.parse(cached);

    // Check if token has expired
    const now = Math.floor(Date.now() / 1000);
    if (session.expires_at && session.expires_at < now) {
      console.info('[WaterSync Mobile] Cached session expired');
      // Don't clear — we might be able to refresh when online
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

/**
 * Get the cached driver profile (for offline use).
 */
export async function getStoredDriverProfile(): Promise<DriverProfile | null> {
  try {
    const [profileData, driverData] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.PROFILE),
      AsyncStorage.getItem(STORAGE_KEYS.DRIVER_INFO),
    ]);

    if (!profileData) return null;

    const profile: Profile = JSON.parse(profileData);
    const driver: Driver | null = driverData ? JSON.parse(driverData) : null;

    return {
      id: profile.id,
      email: '',
      role: profile.role,
      full_name: profile.full_name,
      org_id: profile.org_id,
      is_active: profile.is_active,
      truck_plate: driver?.truck_plate ?? null,
      truck_capacity: driver?.truck_capacity ?? 15,
      driver_id: driver?.id ?? '',
    };
  } catch {
    return null;
  }
}

/**
 * Refresh the auth token using the stored refresh token.
 * Call this when the app comes back to the foreground.
 *
 * Returns null if refresh fails (user needs to re-login).
 */
export async function refreshToken(): Promise<AuthSession | null> {
  try {
    const { data, error } = await supabase.auth.refreshSession();

    if (error || !data.session) {
      console.warn('[WaterSync Mobile] Token refresh failed:', error?.message);
      return null;
    }

    // Fetch fresh profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.session.user.id)
      .single();

    if (!profile) return null;

    const typedProfile = profile as Profile;

    const session: AuthSession = {
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at ?? 0,
      user: {
        id: data.session.user.id,
        email: data.session.user.email ?? '',
        role: typedProfile.role,
        full_name: typedProfile.full_name,
        org_id: typedProfile.org_id,
        is_active: typedProfile.is_active,
      },
    };

    // Update local cache
    await AsyncStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));

    return session;
  } catch {
    console.warn('[WaterSync Mobile] Token refresh error');
    return null;
  }
}

/**
 * Check if there is a valid session (either online or cached).
 * Best effort — returns true if any session exists.
 */
export async function hasValidSession(): Promise<boolean> {
  // Try Supabase first (online)
  const { data: { session } } = await supabase.auth.getSession();
  if (session) return true;

  // Fallback to cached
  const cached = await getStoredSession();
  return cached !== null;
}

// ============================================
// Internal Helpers
// ============================================

/**
 * Cache session data to AsyncStorage for offline access.
 */
async function cacheSessionLocally(
  session: AuthSession,
  profile: Profile,
  driverInfo: Driver | null,
): Promise<void> {
  try {
    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session)),
      AsyncStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile)),
      driverInfo
        ? AsyncStorage.setItem(STORAGE_KEYS.DRIVER_INFO, JSON.stringify(driverInfo))
        : Promise.resolve(),
    ]);
  } catch (err) {
    console.error('[WaterSync Mobile] Failed to cache session:', err);
  }
}

/**
 * Clear all locally cached auth data.
 */
async function clearLocalCache(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.SESSION,
      STORAGE_KEYS.PROFILE,
      STORAGE_KEYS.DRIVER_INFO,
    ]);
  } catch (err) {
    console.error('[WaterSync Mobile] Failed to clear local cache:', err);
  }
}
