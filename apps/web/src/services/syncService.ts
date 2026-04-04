/**
 * Sync Service — Offline Queue + Server Wins
 *
 * Manages bidirectional sync between IndexedDB (local cache)
 * and Supabase PostgreSQL (central source of truth).
 * Strategy: Offline Queue + Server Wins conflict resolution.
 * Based on SPEC.md Sync Engine Design.
 */

// import { supabase } from '@/lib/supabase'; // TODO: uncomment when implementing
import type { SyncRecord, SyncState, SyncEvent } from '@watersync/shared';

// ============================================
// Sync Engine Class
// ============================================

export class SyncEngine {
  private state: SyncState = {
    status: 'idle',
    lastSyncAt: null,
    pendingCount: 0,
    isOnline: navigator.onLine,
    error: null,
  };

  private listeners: ((event: SyncEvent) => void)[] = [];

  constructor() {
    // TODO: Initialize online/offline listeners
    // TODO: Set up periodic sync interval
  }

  // ============================================
  // Core Sync Operations
  // ============================================

  /** Push local changes to Supabase. */
  async pushLocalChanges(): Promise<number> {
    // TODO: Read offline queue from IndexedDB
    // TODO: Send each record to Supabase in order
    // TODO: Remove synced items from queue
    // TODO: Handle failures with retry
    return 0;
  }

  /** Pull remote changes from Supabase. */
  async pullRemoteChanges(): Promise<number> {
    // TODO: Query Supabase for records updated since lastSyncAt
    // TODO: Upsert into local IndexedDB
    // TODO: Update lastSyncAt
    return 0;
  }

  /** Full bidirectional sync (push then pull). */
  async sync(): Promise<void> {
    // TODO: Implement full sync cycle
    // 1. Set status to 'syncing'
    // 2. Push local changes
    // 3. Pull remote changes
    // 4. Resolve conflicts (Server Wins)
    // 5. Update state
    throw new Error('Not implemented');
  }

  /** Force immediate sync (manual trigger). */
  async forceSync(): Promise<void> {
    // TODO: Same as sync() but bypass the interval check
    throw new Error('Not implemented');
  }

  // ============================================
  // Offline Queue Management
  // ============================================

  /** Add a record to the offline sync queue. */
  async enqueue(_record: Omit<SyncRecord, 'id' | 'synced' | 'retries' | 'last_error'>): Promise<void> {
    // TODO: Save to IndexedDB sync_queue store
    throw new Error('Not implemented');
  }

  /** Get the number of pending (unsynced) records. */
  async getQueueSize(): Promise<number> {
    // TODO: Count unsynced records in IndexedDB
    return 0;
  }

  /** Clear all synced items from the queue. */
  async clearSyncedItems(): Promise<void> {
    // TODO: Remove records where synced = true
    throw new Error('Not implemented');
  }

  // ============================================
  // Conflict Resolution
  // ============================================

  /** Resolve conflicts using Server Wins strategy. */
  // @ts-expect-error — will be called when sync is implemented
  private async resolveConflicts(): Promise<void> {
    // TODO: Compare local vs remote timestamps
    // TODO: Server data wins, log conflict to audit_log
    throw new Error('Not implemented');
  }

  // ============================================
  // State & Events
  // ============================================

  /** Get current sync state. */
  getState(): SyncState {
    return { ...this.state };
  }

  /** Subscribe to sync events. */
  subscribe(listener: (event: SyncEvent) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /** Emit a sync event to all listeners. */
  // @ts-expect-error — will be called when sync is implemented
  private emit(event: SyncEvent): void {
    this.listeners.forEach(l => l(event));
  }

  /** Destroy the sync engine and clean up. */
  destroy(): void {
    // TODO: Remove online/offline listeners
    // TODO: Clear sync interval
    this.listeners = [];
  }
}

// ============================================
// Singleton instance
// ============================================
export const syncEngine = new SyncEngine();
