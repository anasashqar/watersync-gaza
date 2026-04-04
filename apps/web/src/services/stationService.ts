/**
 * Station Service — CRUD operations for water filling stations.
 *
 * All Supabase interactions go through this service layer.
 * Components never call Supabase directly.
 * Based on SPEC.md Service Layer Pattern.
 */

import { supabase } from '@/lib/supabase';
import type { Station as DbStation, InsertRow, UpdateRow } from '@watersync/shared';

// Re-export the DB type with an alias for clarity
export type { DbStation };

// ============================================
// Read Operations
// ============================================

/** Get all active stations. */
export async function getStations(): Promise<DbStation[]> {
  const { data, error } = await supabase
    .from('stations')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[WaterSync] getStations error:', error.message);
    throw new Error(`فشل جلب المحطات: ${error.message}`);
  }

  return (data ?? []) as DbStation[];
}

/** Get a single station by ID. */
export async function getStationById(id: string): Promise<DbStation | null> {
  const { data, error } = await supabase
    .from('stations')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    console.error('[WaterSync] getStationById error:', error.message);
    throw new Error(`فشل جلب بيانات المحطة: ${error.message}`);
  }

  return data as DbStation;
}

/** Get stations filtered by governorate. */
export async function getStationsByGovernorate(governorate: string): Promise<DbStation[]> {
  const { data, error } = await supabase
    .from('stations')
    .select('*')
    .eq('governorate', governorate)
    .eq('is_active', true)
    .order('name');

  if (error) {
    console.error('[WaterSync] getStationsByGovernorate error:', error.message);
    throw new Error(`فشل جلب محطات المحافظة: ${error.message}`);
  }

  return (data ?? []) as DbStation[];
}

// ============================================
// Write Operations
// ============================================

/** Create a new station. */
export async function createStation(data: InsertRow<'stations'>): Promise<DbStation> {
  const { data: created, error } = await supabase
    .from('stations')
    .insert({
      name: data.name,
      lat: data.lat,
      lng: data.lng,
      governorate: data.governorate,
      neighborhood: data.neighborhood ?? null,
      daily_capacity: data.daily_capacity ?? 0,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] createStation error:', error.message);
    throw new Error(`فشل إنشاء المحطة: ${error.message}`);
  }

  return created as DbStation;
}

/** Update an existing station. */
export async function updateStation(data: UpdateRow<'stations'>): Promise<DbStation> {
  const { id, ...updates } = data;

  const { data: updated, error } = await supabase
    .from('stations')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] updateStation error:', error.message);
    throw new Error(`فشل تحديث المحطة: ${error.message}`);
  }

  return updated as DbStation;
}

/** Delete (soft-delete) a station by setting is_active = false. */
export async function deleteStation(id: string): Promise<void> {
  const { error } = await supabase
    .from('stations')
    .update({ is_active: false })
    .eq('id', id);

  if (error) {
    console.error('[WaterSync] deleteStation error:', error.message);
    throw new Error(`فشل حذف المحطة: ${error.message}`);
  }
}
