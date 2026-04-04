/**
 * Reservation Service — CRUD operations for point reservations.
 *
 * Handles booking distribution points for organizations with
 * overlap protection via UNIQUE constraint on (point_id) WHERE status = 'active'.
 *
 * Returns DB types (snake_case) — stores handle mapping to local types.
 */

import { supabase } from '@/lib/supabase';
import type { Reservation, InsertRow, ReservationStatus } from '@watersync/shared';

// Re-export the DB type for use in stores
export type { Reservation };

// ============================================
// Read Operations
// ============================================

/** Get all active reservations. */
export async function getActiveReservations(orgId?: string): Promise<Reservation[]> {
  let query = supabase
    .from('reservations')
    .select('*')
    .eq('status', 'active')
    .order('reserved_at', { ascending: false });

  if (orgId) {
    query = query.eq('org_id', orgId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[WaterSync] getActiveReservations error:', error.message);
    throw new Error(`فشل جلب الحجوزات النشطة: ${error.message}`);
  }

  return (data ?? []) as Reservation[];
}

/** Get all reservations for an organization (all statuses). */
export async function getReservationsByOrg(orgId: string): Promise<Reservation[]> {
  const { data, error } = await supabase
    .from('reservations')
    .select('*')
    .eq('org_id', orgId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[WaterSync] getReservationsByOrg error:', error.message);
    throw new Error(`فشل جلب حجوزات المؤسسة: ${error.message}`);
  }

  return (data ?? []) as Reservation[];
}

/** Get reservations by status. */
export async function getReservationsByStatus(
  status: ReservationStatus,
  orgId?: string
): Promise<Reservation[]> {
  let query = supabase
    .from('reservations')
    .select('*')
    .eq('status', status)
    .order('created_at', { ascending: false });

  if (orgId) {
    query = query.eq('org_id', orgId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[WaterSync] getReservationsByStatus error:', error.message);
    throw new Error(`فشل جلب الحجوزات: ${error.message}`);
  }

  return (data ?? []) as Reservation[];
}

/** Get a single reservation by ID. */
export async function getReservationById(id: string): Promise<Reservation | null> {
  const { data, error } = await supabase
    .from('reservations')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    console.error('[WaterSync] getReservationById error:', error.message);
    throw new Error(`فشل جلب بيانات الحجز: ${error.message}`);
  }

  return data as Reservation;
}

// ============================================
// Availability Check
// ============================================

/**
 * Check if a point is available for reservation.
 * A point is available if it has no active reservation.
 */
export async function checkAvailability(pointId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('reservations')
    .select('id')
    .eq('point_id', pointId)
    .eq('status', 'active')
    .maybeSingle();

  if (error) {
    console.error('[WaterSync] checkAvailability error:', error.message);
    throw new Error(`فشل التحقق من توفر النقطة: ${error.message}`);
  }

  // Available if no active reservation found
  return data === null;
}

// ============================================
// Write Operations
// ============================================

/**
 * Reserve a distribution point for an organization.
 * Handles UNIQUE constraint violation (23505) gracefully
 * when another org has already reserved this point.
 */
export async function reservePoint(
  input: InsertRow<'reservations'>
): Promise<Reservation> {
  const { data, error } = await supabase
    .from('reservations')
    .insert({
      point_id: input.point_id,
      org_id: input.org_id,
      expires_at: input.expires_at ?? null,
      status: 'active',
    })
    .select()
    .single();

  if (error) {
    // Handle unique constraint violation (point already reserved)
    if (error.code === '23505') {
      throw new Error('هذه النقطة محجوزة بالفعل من مؤسسة أخرى');
    }
    console.error('[WaterSync] reservePoint error:', error.message);
    throw new Error(`فشل حجز النقطة: ${error.message}`);
  }

  return data as Reservation;
}

/**
 * Cancel an active reservation.
 * Only active reservations can be cancelled.
 */
export async function cancelReservation(reservationId: string): Promise<Reservation> {
  const { data, error } = await supabase
    .from('reservations')
    .update({ status: 'cancelled' })
    .eq('id', reservationId)
    .eq('status', 'active') // Only cancel if currently active
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] cancelReservation error:', error.message);
    throw new Error(`فشل إلغاء الحجز: ${error.message}`);
  }

  return data as Reservation;
}

/**
 * Complete a reservation (point has been fully supplied).
 * Only active reservations can be completed.
 */
export async function completeReservation(reservationId: string): Promise<Reservation> {
  const { data, error } = await supabase
    .from('reservations')
    .update({ status: 'completed' })
    .eq('id', reservationId)
    .eq('status', 'active') // Only complete if currently active
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] completeReservation error:', error.message);
    throw new Error(`فشل إكمال الحجز: ${error.message}`);
  }

  return data as Reservation;
}

/**
 * Expire old reservations that have passed their expiry time.
 * Called periodically or on-demand.
 */
export async function expireReservations(): Promise<number> {
  const { data, error } = await supabase
    .from('reservations')
    .update({ status: 'expired' })
    .eq('status', 'active')
    .lt('expires_at', new Date().toISOString())
    .not('expires_at', 'is', null)
    .select('id');

  if (error) {
    console.error('[WaterSync] expireReservations error:', error.message);
    throw new Error(`فشل انتهاء صلاحية الحجوزات: ${error.message}`);
  }

  return data?.length ?? 0;
}
