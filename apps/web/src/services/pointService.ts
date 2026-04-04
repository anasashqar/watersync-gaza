/**
 * Point Service — CRUD operations for distribution points.
 *
 * All Supabase interactions go through this service layer.
 * Components never call Supabase directly.
 */

import { supabase } from '@/lib/supabase';
import type { Point as DbPoint, InsertRow, UpdateRow } from '@watersync/shared';

// Re-export the DB type with an alias for clarity
export type { DbPoint };

// ============================================
// Read Operations
// ============================================

/** Get all active distribution points. */
export async function getPoints(): Promise<DbPoint[]> {
  const { data, error } = await supabase
    .from('points')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[WaterSync] getPoints error:', error.message);
    throw new Error(`فشل جلب نقاط التوزيع: ${error.message}`);
  }

  return (data ?? []) as DbPoint[];
}

/** Get a single point by ID. */
export async function getPointById(id: string): Promise<DbPoint | null> {
  const { data, error } = await supabase
    .from('points')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    console.error('[WaterSync] getPointById error:', error.message);
    throw new Error(`فشل جلب بيانات النقطة: ${error.message}`);
  }

  return data as DbPoint;
}

/** Get points filtered by status (supplied/warning/critical). */
export async function getPointsByStatus(status: DbPoint['status']): Promise<DbPoint[]> {
  const { data, error } = await supabase
    .from('points')
    .select('*')
    .eq('status', status)
    .eq('is_active', true)
    .order('name');

  if (error) {
    console.error('[WaterSync] getPointsByStatus error:', error.message);
    throw new Error(`فشل جلب النقاط بالحالة: ${error.message}`);
  }

  return (data ?? []) as DbPoint[];
}

/** Get points filtered by governorate. */
export async function getPointsByGovernorate(governorate: string): Promise<DbPoint[]> {
  const { data, error } = await supabase
    .from('points')
    .select('*')
    .eq('governorate', governorate)
    .eq('is_active', true)
    .order('name');

  if (error) {
    console.error('[WaterSync] getPointsByGovernorate error:', error.message);
    throw new Error(`فشل جلب نقاط المحافظة: ${error.message}`);
  }

  return (data ?? []) as DbPoint[];
}

// ============================================
// Write Operations
// ============================================

/** Create a new distribution point. */
export async function createPoint(data: InsertRow<'points'>): Promise<DbPoint> {
  const { data: created, error } = await supabase
    .from('points')
    .insert({
      name: data.name,
      type: data.type,
      lat: data.lat,
      lng: data.lng,
      governorate: data.governorate,
      neighborhood: data.neighborhood ?? null,
      population: data.population ?? 0,
      beneficiary_count: data.beneficiary_count ?? 0,
      demand: data.demand ?? 0,
      capacity: data.capacity ?? 0,
      status: data.status ?? 'critical',
      last_supply: data.last_supply ?? null,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] createPoint error:', error.message);
    throw new Error(`فشل إنشاء نقطة التوزيع: ${error.message}`);
  }

  return created as DbPoint;
}

/** Update an existing point. */
export async function updatePoint(data: UpdateRow<'points'>): Promise<DbPoint> {
  const { id, ...updates } = data;

  const { data: updated, error } = await supabase
    .from('points')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] updatePoint error:', error.message);
    throw new Error(`فشل تحديث نقطة التوزيع: ${error.message}`);
  }

  return updated as DbPoint;
}

/** Update the beneficiary count for a point. */
export async function updateBeneficiaryCount(pointId: string, count: number): Promise<void> {
  const { error } = await supabase
    .from('points')
    .update({ beneficiary_count: count })
    .eq('id', pointId);

  if (error) {
    console.error('[WaterSync] updateBeneficiaryCount error:', error.message);
    throw new Error(`فشل تحديث عدد المستفيدين: ${error.message}`);
  }
}

/** Delete (soft-delete) a point. */
export async function deletePoint(id: string): Promise<void> {
  const { error } = await supabase
    .from('points')
    .update({ is_active: false })
    .eq('id', id);

  if (error) {
    console.error('[WaterSync] deletePoint error:', error.message);
    throw new Error(`فشل حذف نقطة التوزيع: ${error.message}`);
  }
}
