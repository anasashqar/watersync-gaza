/**
 * Station Service — CRUD operations for water filling stations.
 *
 * All Supabase interactions go through this service layer.
 * Components never call Supabase directly.
 * Based on SPEC.md Service Layer Pattern.
 */

import { supabase } from '@/lib/supabase';
import type { Station, InsertRow, UpdateRow } from '@watersync/shared';

// ============================================
// Read Operations
// ============================================

/** Get all active stations. */
export async function getStations(): Promise<Station[]> {
  // TODO: Implement via supabase.from('stations').select()
  throw new Error('Not implemented');
}

/** Get a single station by ID. */
export async function getStationById(id: string): Promise<Station | null> {
  // TODO: Implement via supabase.from('stations').select().eq('id', id).single()
  throw new Error('Not implemented');
}

/** Get stations filtered by governorate. */
export async function getStationsByGovernorate(governorate: string): Promise<Station[]> {
  // TODO: Implement with governorate filter
  throw new Error('Not implemented');
}

// ============================================
// Write Operations
// ============================================

/** Create a new station. */
export async function createStation(data: InsertRow<Station>): Promise<Station> {
  // TODO: Validate with StationSchema, then insert
  throw new Error('Not implemented');
}

/** Update an existing station. */
export async function updateStation(data: UpdateRow<Station>): Promise<Station> {
  // TODO: Validate partial data, then update
  throw new Error('Not implemented');
}

/** Delete (soft-delete) a station by setting is_active = false. */
export async function deleteStation(id: string): Promise<void> {
  // TODO: Implement soft delete
  throw new Error('Not implemented');
}
