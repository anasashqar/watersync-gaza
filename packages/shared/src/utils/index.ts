/**
 * @watersync/shared — Shared Utility Functions
 *
 * Helper functions used across Web and Mobile apps.
 */

import type { UserRole } from '../types/database';
import { FAKE_EMAIL_DOMAIN } from '../constants';

// ============================================
// Role Helpers
// ============================================

/** Check if user role is admin */
export function isAdmin(role: UserRole): boolean {
  return role === 'admin';
}

/** Check if user role is NGO */
export function isNgo(role: UserRole): boolean {
  return role === 'ngo';
}

/** Check if user role is driver */
export function isDriver(role: UserRole): boolean {
  return role === 'driver';
}

// ============================================
// Auth Helpers
// ============================================

/**
 * Convert a username to a fake email for Supabase Auth.
 * Supabase requires email format, so we use: username@watersync.local
 */
export function generateFakeEmail(username: string): string {
  return `${username.toLowerCase().trim()}@${FAKE_EMAIL_DOMAIN}`;
}

/**
 * Extract username from the fake email format.
 */
export function extractUsername(email: string): string {
  return email.split('@')[0];
}

// ============================================
// Date Helpers
// ============================================

/**
 * Format a date string to Arabic locale display.
 * Uses date-fns or Intl.DateTimeFormat.
 */
export function formatArabicDate(dateString: string): string {
  // TODO: Implement with date-fns Arabic locale
  return new Date(dateString).toLocaleDateString('ar-EG');
}

/**
 * Format a date string to a relative time (e.g., "منذ 5 دقائق").
 */
export function formatRelativeTime(dateString: string): string {
  // TODO: Implement with date-fns formatDistanceToNow
  return dateString;
}

// ============================================
// General Helpers
// ============================================

/**
 * Generate a simple unique ID (for local/offline use).
 * For database records, use UUID from Supabase.
 */
export function generateLocalId(): string {
  return crypto.randomUUID();
}

/**
 * Safely parse JSON with a fallback value.
 */
export function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}
