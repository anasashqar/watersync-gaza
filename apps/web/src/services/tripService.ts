/**
 * Trip Service — CRUD + lifecycle operations for delivery trips.
 *
 * All Supabase interactions go through this service layer.
 * Components/stores never call Supabase directly.
 * Returns DB types (snake_case) — stores handle mapping to local types.
 */

import { supabase } from '@/lib/supabase';
import type { Trip, InsertRow, UpdateRow, TripStatus } from '@watersync/shared';

// Re-export the DB type for use in stores
export type { Trip };

// ============================================
// Read Operations
// ============================================

/** Get all trips (optionally filtered by org). */
export async function getTrips(orgId?: string): Promise<Trip[]> {
  let query = supabase
    .from('trips')
    .select('*')
    .order('scheduled_date', { ascending: false });

  if (orgId) {
    query = query.eq('org_id', orgId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[WaterSync] getTrips error:', error.message);
    throw new Error(`فشل جلب الرحلات: ${error.message}`);
  }

  return (data ?? []) as Trip[];
}

/** Get a single trip by ID. */
export async function getTripById(id: string): Promise<Trip | null> {
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    console.error('[WaterSync] getTripById error:', error.message);
    throw new Error(`فشل جلب بيانات الرحلة: ${error.message}`);
  }

  return data as Trip;
}

/** Get trips for a specific date. */
export async function getTripsByDate(date: string, orgId?: string): Promise<Trip[]> {
  let query = supabase
    .from('trips')
    .select('*')
    .eq('scheduled_date', date)
    .order('created_at', { ascending: false });

  if (orgId) {
    query = query.eq('org_id', orgId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[WaterSync] getTripsByDate error:', error.message);
    throw new Error(`فشل جلب رحلات التاريخ: ${error.message}`);
  }

  return (data ?? []) as Trip[];
}

/** Get trips assigned to a specific driver. */
export async function getTripsByDriver(driverId: string): Promise<Trip[]> {
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .eq('driver_id', driverId)
    .order('scheduled_date', { ascending: false });

  if (error) {
    console.error('[WaterSync] getTripsByDriver error:', error.message);
    throw new Error(`فشل جلب رحلات السائق: ${error.message}`);
  }

  return (data ?? []) as Trip[];
}

/** Get trips filtered by status. */
export async function getTripsByStatus(status: TripStatus, orgId?: string): Promise<Trip[]> {
  let query = supabase
    .from('trips')
    .select('*')
    .eq('status', status)
    .order('scheduled_date', { ascending: false });

  if (orgId) {
    query = query.eq('org_id', orgId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[WaterSync] getTripsByStatus error:', error.message);
    throw new Error(`فشل جلب الرحلات بالحالة: ${error.message}`);
  }

  return (data ?? []) as Trip[];
}

// ============================================
// Write Operations
// ============================================

/** Create a new trip. */
export async function createTrip(input: InsertRow<'trips'>): Promise<Trip> {
  const { data, error } = await supabase
    .from('trips')
    .insert({
      org_id: input.org_id,
      driver_id: input.driver_id ?? null,
      station_id: input.station_id,
      plan_id: input.plan_id ?? null,
      scheduled_date: input.scheduled_date,
      status: input.driver_id ? 'assigned' : 'pending',
      stops: input.stops ?? [],
      route_geometry: input.route_geometry ?? null,
      total_distance: input.total_distance ?? 0,
      total_demand: input.total_demand ?? 0,
    })
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] createTrip error:', error.message);
    throw new Error(`فشل إنشاء الرحلة: ${error.message}`);
  }

  return data as Trip;
}

/** Update trip data (generic update). */
export async function updateTrip(input: UpdateRow<'trips'>): Promise<Trip> {
  const { id, ...updates } = input;

  const { data, error } = await supabase
    .from('trips')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] updateTrip error:', error.message);
    throw new Error(`فشل تحديث الرحلة: ${error.message}`);
  }

  return data as Trip;
}

// ============================================
// Lifecycle Operations
// ============================================

/** Assign a driver to a pending trip. */
export async function assignDriver(tripId: string, driverId: string): Promise<Trip> {
  const { data, error } = await supabase
    .from('trips')
    .update({
      driver_id: driverId,
      status: 'assigned',
    })
    .eq('id', tripId)
    .in('status', ['pending']) // Only assign if still pending
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] assignDriver error:', error.message);
    throw new Error(`فشل تعيين السائق للرحلة: ${error.message}`);
  }

  return data as Trip;
}

/** Start a trip (driver begins delivery). */
export async function startTrip(tripId: string): Promise<Trip> {
  const { data, error } = await supabase
    .from('trips')
    .update({
      status: 'in_progress',
      started_at: new Date().toISOString(),
    })
    .eq('id', tripId)
    .in('status', ['assigned']) // Only start if assigned
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] startTrip error:', error.message);
    throw new Error(`فشل بدء الرحلة: ${error.message}`);
  }

  return data as Trip;
}

/** Complete a trip (all stops delivered). */
export async function completeTrip(tripId: string): Promise<Trip> {
  const { data, error } = await supabase
    .from('trips')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
    })
    .eq('id', tripId)
    .in('status', ['in_progress']) // Only complete if in progress
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] completeTrip error:', error.message);
    throw new Error(`فشل إكمال الرحلة: ${error.message}`);
  }

  return data as Trip;
}

/** Cancel a trip. */
export async function cancelTrip(tripId: string): Promise<Trip> {
  const { data, error } = await supabase
    .from('trips')
    .update({
      status: 'cancelled',
    })
    .eq('id', tripId)
    .in('status', ['pending', 'assigned']) // Can't cancel in-progress or completed
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] cancelTrip error:', error.message);
    throw new Error(`فشل إلغاء الرحلة: ${error.message}`);
  }

  return data as Trip;
}
