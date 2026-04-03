/**
 * Sync Service — Mobile Offline Sync
 *
 * Manages WatermelonDB ↔ Supabase synchronization.
 * Push local changes → Pull remote changes.
 * Strategy: Server Wins.
 */

import type { SyncState, SyncEvent } from '@watersync/shared';
// import { synchronize } from '@nozbe/watermelondb/sync';
// import { supabase } from '../lib/supabase';

// ============================================
// Sync Operations
// ============================================

/** Push offline delivery records to Supabase. */
export async function pushOfflineQueue(): Promise<number> {
  // TODO: Read pending records from WatermelonDB
  // TODO: Batch upsert to Supabase
  // TODO: Mark records as synced locally
  // TODO: Return count of synced records
  return 0;
}

/** Pull the driver's assigned trip from Supabase. */
export async function pullAssignedTrip(): Promise<void> {
  // TODO: Query trips where driver_id matches current user
  // TODO: Upsert trip + stops into local WatermelonDB
  throw new Error('Not implemented');
}

/** Sync all delivery records. */
export async function syncDeliveries(): Promise<number> {
  // TODO: Push local → Pull remote
  // TODO: Resolve conflicts (Server Wins)
  // TODO: Return total synced count
  return 0;
}

// ============================================
// Full Sync (WatermelonDB Native)
// ============================================

/** Perform full WatermelonDB sync cycle. */
export async function performFullSync(): Promise<void> {
  // TODO: Use WatermelonDB's built-in synchronize()
  // TODO: Implement pullChanges and pushChanges callbacks
  // TODO: Connect to Supabase as the remote backend
  throw new Error('Not implemented');
}

// ============================================
// Sync State Management
// ============================================

/** Get the current sync state. */
export function getSyncState(): SyncState {
  // TODO: Return current state from local tracking
  return {
    status: 'idle',
    lastSyncAt: null,
    pendingCount: 0,
    isOnline: true,
    error: null,
  };
}

/** Subscribe to sync events. */
export function onSyncEvent(callback: (event: SyncEvent) => void): () => void {
  // TODO: Add event listener
  // TODO: Return unsubscribe function
  return () => {};
}
