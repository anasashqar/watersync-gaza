/**
 * Trip Service — Trip lifecycle management.
 *
 * Manages the full trip lifecycle: create → assign → start → complete.
 * Trips are generated from weekly plans or created manually.
 */

import { supabase } from '@/lib/supabase';
import type { Trip, InsertRow, UpdateRow } from '@watersync/shared';

// ============================================
// Read Operations
// ============================================

/** Get trips for the current org (or all for admin). */
export async function getTrips(): Promise<Trip[]> {
  // TODO: Implement with RLS (auto-filtered by org)
  throw new Error('Not implemented');
}

/** Get a single trip by ID. */
export async function getTripById(id: string): Promise<Trip | null> {
  // TODO: Implement
  throw new Error('Not implemented');
}

/** Get trips for a specific date. */
export async function getTripsByDate(date: string): Promise<Trip[]> {
  // TODO: Implement with scheduled_date filter
  throw new Error('Not implemented');
}

/** Get trips assigned to a specific driver. */
export async function getTripsByDriver(driverId: string): Promise<Trip[]> {
  // TODO: Implement with driver_id filter
  throw new Error('Not implemented');
}

// ============================================
// Write Operations
// ============================================

/** Create a new trip. */
export async function createTrip(data: InsertRow<Trip>): Promise<Trip> {
  // TODO: Validate with TripSchema, then insert
  throw new Error('Not implemented');
}

/** Assign a driver to a trip. */
export async function assignDriver(tripId: string, driverId: string): Promise<Trip> {
  // TODO: Update trip with driver_id, set status to 'assigned'
  throw new Error('Not implemented');
}

/** Mark a trip as started. */
export async function startTrip(tripId: string): Promise<Trip> {
  // TODO: Set status to 'in_progress', set started_at
  throw new Error('Not implemented');
}

/** Mark a trip as completed. */
export async function completeTrip(tripId: string): Promise<Trip> {
  // TODO: Set status to 'completed', set completed_at
  throw new Error('Not implemented');
}

/** Cancel a trip. */
export async function cancelTrip(tripId: string): Promise<Trip> {
  // TODO: Set status to 'cancelled'
  throw new Error('Not implemented');
}

/** Update trip data (stops, route). */
export async function updateTrip(data: UpdateRow<Trip>): Promise<Trip> {
  // TODO: Validate and update
  throw new Error('Not implemented');
}
