/**
 * Contract Service — CRUD operations for institution ↔ station contracts.
 *
 * All Supabase interactions go through this service layer.
 * Components never call Supabase directly.
 */

import { supabase } from '@/lib/supabase';

// ── DB row type (matches institution_contracts table) ──
export interface DbContract {
  id: string;
  org_id: string;
  station_id: string;
  truck_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ============================================
// Read Operations
// ============================================

/** Get all active contracts. */
export async function getContracts(): Promise<DbContract[]> {
  const { data, error } = await supabase
    .from('institution_contracts')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[WaterSync] getContracts error:', error.message);
    throw new Error(`فشل جلب التعاقدات: ${error.message}`);
  }

  return (data ?? []) as DbContract[];
}

/** Get contracts for a specific organization. */
export async function getContractsByOrg(orgId: string): Promise<DbContract[]> {
  const { data, error } = await supabase
    .from('institution_contracts')
    .select('*')
    .eq('org_id', orgId)
    .eq('is_active', true);

  if (error) {
    console.error('[WaterSync] getContractsByOrg error:', error.message);
    throw new Error(`فشل جلب تعاقدات المؤسسة: ${error.message}`);
  }

  return (data ?? []) as DbContract[];
}

// ============================================
// Write Operations
// ============================================

/** Create or upsert a contract. */
export async function createContract(data: {
  org_id: string;
  station_id: string;
  truck_count: number;
}): Promise<DbContract> {
  const { data: created, error } = await supabase
    .from('institution_contracts')
    .upsert(
      {
        org_id: data.org_id,
        station_id: data.station_id,
        truck_count: data.truck_count,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'org_id,station_id' }
    )
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] createContract error:', error.message);
    throw new Error(`فشل إنشاء التعاقد: ${error.message}`);
  }

  return created as DbContract;
}

/** Update truck count for a contract. */
export async function updateContract(
  id: string,
  updates: { truck_count?: number; is_active?: boolean }
): Promise<DbContract> {
  const { data: updated, error } = await supabase
    .from('institution_contracts')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] updateContract error:', error.message);
    throw new Error(`فشل تحديث التعاقد: ${error.message}`);
  }

  return updated as DbContract;
}

/** Soft-delete a contract. */
export async function deleteContract(id: string): Promise<void> {
  const { error } = await supabase
    .from('institution_contracts')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    console.error('[WaterSync] deleteContract error:', error.message);
    throw new Error(`فشل حذف التعاقد: ${error.message}`);
  }
}

/** Soft-delete all contracts for an organization. */
export async function deleteContractsByOrg(orgId: string): Promise<void> {
  const { error } = await supabase
    .from('institution_contracts')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('org_id', orgId)
    .eq('is_active', true);

  if (error) {
    console.error('[WaterSync] deleteContractsByOrg error:', error.message);
    throw new Error(`فشل حذف تعاقدات المؤسسة: ${error.message}`);
  }
}

/** Bulk soft-delete all active contracts. */
export async function deleteAllContracts(): Promise<void> {
  const { error } = await supabase
    .from('institution_contracts')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('is_active', true);

  if (error) {
    console.error('[WaterSync] deleteAllContracts error:', error.message);
    throw new Error(`فشل حذف جميع التعاقدات: ${error.message}`);
  }
}
