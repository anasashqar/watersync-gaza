/**
 * Location Service — GPS Location Tracking
 *
 * Provides GPS coordinates for delivery confirmation.
 * Uses expo-location for permission handling and tracking.
 */

// import * as Location from 'expo-location';

export interface GpsCoordinates {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
}

// ============================================
// One-time Location
// ============================================

/** Get the current GPS location (one-time read). */
export async function getCurrentLocation(): Promise<GpsCoordinates> {
  // TODO: Request location permissions if not granted
  // TODO: Get current position with high accuracy
  // TODO: Return coordinates
  throw new Error('Not implemented');
}

// ============================================
// Continuous Tracking
// ============================================

/** Start watching position changes. */
export async function watchPosition(
  callback: (location: GpsCoordinates) => void,
  options?: { interval?: number }
): Promise<{ stop: () => void }> {
  // TODO: Start location updates with expo-location
  // TODO: Call callback on each position update
  // TODO: Return stop function to cease tracking
  return { stop: () => {} };
}

// ============================================
// Last Known Location
// ============================================

/** Get the last known location (fast, may be stale). */
export async function getLastKnownLocation(): Promise<GpsCoordinates | null> {
  // TODO: Get last known location from expo-location
  // TODO: Return null if no location available
  return null;
}

// ============================================
// Permissions
// ============================================

/** Check if location permissions are granted. */
export async function hasLocationPermission(): Promise<boolean> {
  // TODO: Check with expo-location
  return false;
}

/** Request location permissions. */
export async function requestLocationPermission(): Promise<boolean> {
  // TODO: Request foreground location permission
  // TODO: Return true if granted
  return false;
}
