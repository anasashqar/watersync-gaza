/**
 * useReservationStore — Zustand store for point reservation management.
 *
 * Hybrid Approach:
 * - Consumes `reservationService` which returns DB types (snake_case)
 * - Maps to local UI types (camelCase) to protect the interface
 * - Components only see LocalReservation — never raw DB rows
 */

import { create } from 'zustand';
import type { Reservation, ReservationStatus } from '@watersync/shared';
import * as reservationService from '@/services/reservationService';

// ============================================
// Local UI Type (camelCase)
// ============================================

export interface LocalReservation {
  id: string;
  pointId: string;
  orgId: string;
  reservedAt: string | null;
  expiresAt: string | null;
  status: ReservationStatus;
  createdAt: string | null;
}

// ============================================
// Mapping Functions (DB ↔ Local)
// ============================================

/** Map DB row (snake_case) → Local type (camelCase) */
function mapReservationToLocal(db: Reservation): LocalReservation {
  return {
    id: db.id,
    pointId: db.point_id,
    orgId: db.org_id,
    reservedAt: db.reserved_at,
    expiresAt: db.expires_at,
    status: (db.status as ReservationStatus) ?? 'active',
    createdAt: db.created_at,
  };
}

// ============================================
// Input types
// ============================================

export interface ReservePointInput {
  pointId: string;
  orgId: string;
  /** Optional expiry time (ISO string). If null, reservation never expires. */
  expiresAt?: string | null;
}

// ============================================
// Store Interface
// ============================================

interface ReservationStore {
  // State
  reservations: LocalReservation[];
  loading: boolean;
  error: string | null;

  // Read Actions
  fetchActiveReservations: (orgId?: string) => Promise<void>;
  fetchReservationsByOrg: (orgId: string) => Promise<void>;
  fetchReservationsByStatus: (status: ReservationStatus, orgId?: string) => Promise<void>;
  checkAvailability: (pointId: string) => Promise<boolean>;

  // Write Actions
  reservePoint: (input: ReservePointInput) => Promise<LocalReservation>;
  cancelReservation: (reservationId: string) => Promise<LocalReservation>;
  completeReservation: (reservationId: string) => Promise<LocalReservation>;
  expireOldReservations: () => Promise<number>;

  // Utility
  isPointReserved: (pointId: string) => boolean;
  getReservationForPoint: (pointId: string) => LocalReservation | undefined;
  clearError: () => void;
}

// ============================================
// Store Implementation
// ============================================

export const useReservationStore = create<ReservationStore>((set, get) => ({
  // Initial state
  reservations: [],
  loading: false,
  error: null,

  // ── Read Actions ──

  fetchActiveReservations: async (orgId?: string) => {
    set({ loading: true, error: null });
    try {
      const dbReservations = await reservationService.getActiveReservations(orgId);
      set({
        reservations: dbReservations.map(mapReservationToLocal),
        loading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'خطأ غير متوقع';
      set({ error: message, loading: false });
    }
  },

  fetchReservationsByOrg: async (orgId: string) => {
    set({ loading: true, error: null });
    try {
      const dbReservations = await reservationService.getReservationsByOrg(orgId);
      set({
        reservations: dbReservations.map(mapReservationToLocal),
        loading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'خطأ غير متوقع';
      set({ error: message, loading: false });
    }
  },

  fetchReservationsByStatus: async (status: ReservationStatus, orgId?: string) => {
    set({ loading: true, error: null });
    try {
      const dbReservations = await reservationService.getReservationsByStatus(status, orgId);
      set({
        reservations: dbReservations.map(mapReservationToLocal),
        loading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'خطأ غير متوقع';
      set({ error: message, loading: false });
    }
  },

  checkAvailability: async (pointId: string) => {
    try {
      return await reservationService.checkAvailability(pointId);
    } catch (err) {
      console.error('[WaterSync] checkAvailability store error:', err);
      return false; // Assume unavailable on error
    }
  },

  // ── Write Actions ──

  reservePoint: async (input: ReservePointInput) => {
    set({ loading: true, error: null });
    try {
      const dbReservation = await reservationService.reservePoint({
        point_id: input.pointId,
        org_id: input.orgId,
        expires_at: input.expiresAt ?? null,
      });
      const local = mapReservationToLocal(dbReservation);

      set((state) => ({
        reservations: [local, ...state.reservations],
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل حجز النقطة';
      set({ error: message, loading: false });
      throw err;
    }
  },

  cancelReservation: async (reservationId: string) => {
    set({ loading: true, error: null });
    try {
      const dbReservation = await reservationService.cancelReservation(reservationId);
      const local = mapReservationToLocal(dbReservation);

      set((state) => ({
        reservations: state.reservations.map((r) =>
          r.id === local.id ? local : r
        ),
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل إلغاء الحجز';
      set({ error: message, loading: false });
      throw err;
    }
  },

  completeReservation: async (reservationId: string) => {
    set({ loading: true, error: null });
    try {
      const dbReservation = await reservationService.completeReservation(reservationId);
      const local = mapReservationToLocal(dbReservation);

      set((state) => ({
        reservations: state.reservations.map((r) =>
          r.id === local.id ? local : r
        ),
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل إكمال الحجز';
      set({ error: message, loading: false });
      throw err;
    }
  },

  expireOldReservations: async () => {
    try {
      const count = await reservationService.expireReservations();

      if (count > 0) {
        // Refresh active reservations to reflect changes
        const dbReservations = await reservationService.getActiveReservations();
        set({
          reservations: dbReservations.map(mapReservationToLocal),
        });
      }

      return count;
    } catch (err) {
      console.error('[WaterSync] expireOldReservations error:', err);
      return 0;
    }
  },

  // ── Utility ──

  /** Check locally if a point has an active reservation (from current state). */
  isPointReserved: (pointId: string) => {
    return get().reservations.some(
      (r) => r.pointId === pointId && r.status === 'active'
    );
  },

  /** Get the active reservation for a specific point (from current state). */
  getReservationForPoint: (pointId: string) => {
    return get().reservations.find(
      (r) => r.pointId === pointId && r.status === 'active'
    );
  },

  clearError: () => set({ error: null }),
}));
