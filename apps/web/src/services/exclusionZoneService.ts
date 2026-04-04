/**
 * Exclusion Zone Service — CRUD operations for danger/exclusion zones.
 *
 * All Supabase interactions go through this service layer.
 * Components never call Supabase directly.
 */

import { supabase } from '@/lib/supabase';
import type { ExclusionZone as DbExclusionZone, InsertRow } from '@watersync/shared';

export type { DbExclusionZone };

// ============================================
// Read Operations
// ============================================

/** Get all active exclusion zones. */
export async function getExclusionZones(): Promise<DbExclusionZone[]> {
  const { data, error } = await supabase
    .from('exclusion_zones')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[WaterSync] getExclusionZones error:', error.message);
    throw new Error(`فشل جلب مناطق الاستبعاد: ${error.message}`);
  }

  return (data ?? []) as DbExclusionZone[];
}

// ============================================
// Write Operations
// ============================================

/** Create a new exclusion zone. */
export async function createExclusionZone(
  data: InsertRow<'exclusion_zones'>
): Promise<DbExclusionZone> {
  const { data: created, error } = await supabase
    .from('exclusion_zones')
    .insert({
      name: data.name,
      zone_type: data.zone_type,
      shape: data.shape,
      center_lat: data.center_lat ?? null,
      center_lng: data.center_lng ?? null,
      radius: data.radius ?? null,
      bounds: data.bounds ?? null,
      path: data.path ?? null,
      is_active: true,
      created_by: data.created_by ?? null,
    })
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] createExclusionZone error:', error.message);
    throw new Error(`فشل إنشاء منطقة الاستبعاد: ${error.message}`);
  }

  return created as DbExclusionZone;
}

/** Soft-delete an exclusion zone. */
export async function deleteExclusionZone(id: string): Promise<void> {
  const { error } = await supabase
    .from('exclusion_zones')
    .update({ is_active: false })
    .eq('id', id);

  if (error) {
    console.error('[WaterSync] deleteExclusionZone error:', error.message);
    throw new Error(`فشل حذف منطقة الاستبعاد: ${error.message}`);
  }
}

/** Bulk soft-delete all active exclusion zones. */
export async function deleteAllExclusionZones(): Promise<void> {
  const { error } = await supabase
    .from('exclusion_zones')
    .update({ is_active: false })
    .eq('is_active', true);

  if (error) {
    console.error('[WaterSync] deleteAllExclusionZones error:', error.message);
    throw new Error(`فشل حذف جميع مناطق الاستبعاد: ${error.message}`);
  }
}
