/**
 * Driver Service — CRUD operations for truck drivers.
 *
 * All Supabase interactions go through this service layer.
 * Components/stores never call Supabase directly.
 * Returns DB types (snake_case) — stores handle mapping to local types.
 */

import { supabase } from '@/lib/supabase';
import type { Driver, InsertRow, UpdateRow } from '@watersync/shared';

// Re-export the DB type for use in stores
export type { Driver };

// ============================================
// Read Operations
// ============================================

/** Get all active drivers. */
export async function getDrivers(): Promise<Driver[]> {
  const { data, error } = await supabase
    .from('drivers')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[WaterSync] getDrivers error:', error.message);
    throw new Error(`فشل جلب السائقين: ${error.message}`);
  }

  return (data ?? []) as Driver[];
}

/** Get drivers for a specific organization. */
export async function getDriversByOrg(orgId: string): Promise<Driver[]> {
  const { data, error } = await supabase
    .from('drivers')
    .select('*')
    .eq('org_id', orgId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[WaterSync] getDriversByOrg error:', error.message);
    throw new Error(`فشل جلب سائقي المؤسسة: ${error.message}`);
  }

  return (data ?? []) as Driver[];
}

/** Get a single driver by ID. */
export async function getDriverById(id: string): Promise<Driver | null> {
  const { data, error } = await supabase
    .from('drivers')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    console.error('[WaterSync] getDriverById error:', error.message);
    throw new Error(`فشل جلب بيانات السائق: ${error.message}`);
  }

  return data as Driver;
}

/** Get driver record by user profile ID. */
export async function getDriverByUserId(userId: string): Promise<Driver | null> {
  const { data, error } = await supabase
    .from('drivers')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    console.error('[WaterSync] getDriverByUserId error:', error.message);
    throw new Error(`فشل جلب بيانات سائق المستخدم: ${error.message}`);
  }

  return data as Driver;
}

// ============================================
// Write Operations
// ============================================

/** Create a new driver. */
export async function createDriver(input: InsertRow<'drivers'>): Promise<Driver> {
  const { data, error } = await supabase
    .from('drivers')
    .insert({
      user_id: input.user_id,
      org_id: input.org_id,
      truck_plate: input.truck_plate ?? null,
      truck_capacity: input.truck_capacity ?? 15,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] createDriver error:', error.message);
    throw new Error(`فشل إنشاء السائق: ${error.message}`);
  }

  return data as Driver;
}

/** Update an existing driver. */
export async function updateDriver(input: UpdateRow<'drivers'>): Promise<Driver> {
  const { id, ...updates } = input;

  const { data, error } = await supabase
    .from('drivers')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] updateDriver error:', error.message);
    throw new Error(`فشل تحديث بيانات السائق: ${error.message}`);
  }

  return data as Driver;
}

/** Soft-delete a driver (set is_active = false). */
export async function deleteDriver(id: string): Promise<void> {
  const { error } = await supabase
    .from('drivers')
    .update({ is_active: false })
    .eq('id', id);

  if (error) {
    console.error('[WaterSync] deleteDriver error:', error.message);
    throw new Error(`فشل حذف السائق: ${error.message}`);
  }
}
