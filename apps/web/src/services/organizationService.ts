/**
 * Organization Service — NGO management operations.
 *
 * Handles the full lifecycle: application → review → approval/rejection.
 * Based on FEATURES.md F4.3 (نظام الموافقة على المؤسسات).
 *
 * All Supabase interactions go through this service layer.
 * Components never call Supabase directly.
 */

import { supabase } from '@/lib/supabase';
import type { Organization, InsertRow } from '@watersync/shared';

// ============================================
// Read Operations
// ============================================

/** Get all organizations (admin view). */
export async function getOrganizations(): Promise<Organization[]> {
  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[WaterSync] getOrganizations error:', error.message);
    throw new Error(`فشل جلب المؤسسات: ${error.message}`);
  }

  return (data ?? []) as Organization[];
}

/** Get a single organization by ID. */
export async function getOrganizationById(id: string): Promise<Organization | null> {
  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    console.error('[WaterSync] getOrganizationById error:', error.message);
    throw new Error(`فشل جلب بيانات المؤسسة: ${error.message}`);
  }

  return data as Organization;
}

/** Get organizations by status (for admin approval queue). */
export async function getOrganizationsByStatus(status: Organization['status']): Promise<Organization[]> {
  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('status', status)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[WaterSync] getOrganizationsByStatus error:', error.message);
    throw new Error(`فشل جلب المؤسسات بالحالة: ${error.message}`);
  }

  return (data ?? []) as Organization[];
}

// ============================================
// Application & Approval Flow
// ============================================

/** Submit a new organization application. */
export async function createOrganization(data: InsertRow<'organizations'>): Promise<Organization> {
  const insertData = {
    ...data,
    status: 'pending' as const,
  };

  const { data: created, error } = await supabase
    .from('organizations')
    .insert(insertData)
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] createOrganization error:', error.message);
    throw new Error(`فشل تسجيل المؤسسة: ${error.message}`);
  }

  return created as Organization;
}

/** Approve a pending organization (admin only). */
export async function approveOrganization(orgId: string, adminId: string): Promise<Organization> {
  const { data, error } = await supabase
    .from('organizations')
    .update({
      status: 'approved' as const,
      approved_at: new Date().toISOString(),
      approved_by: adminId,
    })
    .eq('id', orgId)
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] approveOrganization error:', error.message);
    throw new Error(`فشل الموافقة على المؤسسة: ${error.message}`);
  }

  // Log to audit_log
  await supabase.from('audit_log').insert({
    user_id: adminId,
    action: 'approve_organization',
    entity: 'organizations',
    entity_id: orgId,
    details: { status: 'approved' },
  }).then(({ error: auditError }) => {
    if (auditError) console.warn('[WaterSync] Audit log failed:', auditError.message);
  });

  return data as Organization;
}

/** Reject a pending organization (admin only). */
export async function rejectOrganization(orgId: string, reason?: string): Promise<Organization> {
  const { data, error } = await supabase
    .from('organizations')
    .update({ status: 'rejected' as const })
    .eq('id', orgId)
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] rejectOrganization error:', error.message);
    throw new Error(`فشل رفض المؤسسة: ${error.message}`);
  }

  // Log to audit_log with reason
  const userId = (await supabase.auth.getUser()).data?.user?.id ?? null;
  await supabase.from('audit_log').insert({
    user_id: userId,
    action: 'reject_organization',
    entity: 'organizations',
    entity_id: orgId,
    details: { status: 'rejected', reason: reason ?? null },
  }).then(({ error: auditError }) => {
    if (auditError) console.warn('[WaterSync] Audit log failed:', auditError.message);
  });

  return data as Organization;
}

/** Suspend an active organization (admin only). */
export async function suspendOrganization(orgId: string, reason?: string): Promise<Organization> {
  const { data, error } = await supabase
    .from('organizations')
    .update({ status: 'suspended' as const })
    .eq('id', orgId)
    .select()
    .single();

  if (error) {
    console.error('[WaterSync] suspendOrganization error:', error.message);
    throw new Error(`فشل تعليق المؤسسة: ${error.message}`);
  }

  // Log to audit_log
  const userId = (await supabase.auth.getUser()).data?.user?.id ?? null;
  await supabase.from('audit_log').insert({
    user_id: userId,
    action: 'suspend_organization',
    entity: 'organizations',
    entity_id: orgId,
    details: { status: 'suspended', reason: reason ?? null },
  }).then(({ error: auditError }) => {
    if (auditError) console.warn('[WaterSync] Audit log failed:', auditError.message);
  });

  return data as Organization;
}
