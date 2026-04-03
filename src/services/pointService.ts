/**
 * Point Service — CRUD operations for distribution points.
 *
 * All Supabase interactions go through this service layer.
 */

import { supabase } from '@/lib/supabase';
import type { Point, InsertRow, UpdateRow } from '@watersync/shared';

// ============================================
// Read Operations
// ============================================

/** Get all active distribution points. */
export async function getPoints(): Promise<Point[]> {
  // TODO: Implement via supabase.from('points').select()
  throw new Error('Not implemented');
}

/** Get a single point by ID. */
export async function getPointById(id: string): Promise<Point | null> {
  // TODO: Implement
  throw new Error('Not implemented');
}

/** Get points filtered by status (supplied/warning/critical). */
export async function getPointsByStatus(status: Point['status']): Promise<Point[]> {
  // TODO: Implement with status filter
  throw new Error('Not implemented');
}

/** Get points filtered by governorate. */
export async function getPointsByGovernorate(governorate: string): Promise<Point[]> {
  // TODO: Implement with governorate filter
  throw new Error('Not implemented');
}

// ============================================
// Write Operations
// ============================================

/** Create a new distribution point. */
export async function createPoint(data: InsertRow<Point>): Promise<Point> {
  // TODO: Validate with PointSchema, then insert
  throw new Error('Not implemented');
}

/** Update an existing point. */
export async function updatePoint(data: UpdateRow<Point>): Promise<Point> {
  // TODO: Validate partial data, then update
  throw new Error('Not implemented');
}

/** Update the beneficiary count for a point. */
export async function updateBeneficiaryCount(pointId: string, count: number): Promise<void> {
  // TODO: Update beneficiary_count field
  throw new Error('Not implemented');
}

/** Delete (soft-delete) a point. */
export async function deletePoint(id: string): Promise<void> {
  // TODO: Implement soft delete
  throw new Error('Not implemented');
}
