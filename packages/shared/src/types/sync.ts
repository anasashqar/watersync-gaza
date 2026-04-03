/**
 * @watersync/shared — Sync Engine Types
 *
 * Types for the offline-first sync engine.
 * Strategy: Offline Queue + Server Wins (SPEC.md).
 */

// ============================================
// Sync Record — queued operation
// ============================================
export interface SyncRecord {
  id: string;
  table: string;
  operation: SyncOperation;
  data: Record<string, unknown>;
  created_at: string;
  synced: boolean;
  retries: number;
  last_error: string | null;
}

export type SyncOperation = 'INSERT' | 'UPDATE' | 'DELETE';

// ============================================
// Sync Status
// ============================================
export type SyncStatus = 'idle' | 'syncing' | 'error' | 'offline';

export interface SyncState {
  status: SyncStatus;
  lastSyncAt: string | null;
  pendingCount: number;
  isOnline: boolean;
  error: string | null;
}

// ============================================
// Conflict Resolution
// ============================================
export interface SyncConflict {
  id: string;
  table: string;
  record_id: string;
  local_data: Record<string, unknown>;
  server_data: Record<string, unknown>;
  resolved_at: string;
  resolution: 'server_wins' | 'local_wins' | 'manual';
}

// ============================================
// Sync Events
// ============================================
export type SyncEvent =
  | { type: 'SYNC_STARTED' }
  | { type: 'SYNC_COMPLETED'; syncedCount: number }
  | { type: 'SYNC_FAILED'; error: string }
  | { type: 'CONFLICT_DETECTED'; conflict: SyncConflict }
  | { type: 'CONNECTION_CHANGED'; isOnline: boolean };
