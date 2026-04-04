/**
 * useDriverStore — Zustand store for driver management.
 *
 * Hybrid Approach:
 * - Consumes `driverService` which returns DB types (snake_case)
 * - Maps to local UI types (camelCase) to protect the interface
 * - Components only see LocalDriver — never raw DB rows
 */

import { create } from 'zustand';
import type { Driver } from '@watersync/shared';
import * as driverService from '@/services/driverService';

// ============================================
// Local UI Type (camelCase)
// ============================================

export interface LocalDriver {
  id: string;
  userId: string;
  orgId: string;
  truckPlate: string | null;
  truckCapacity: number;
  isActive: boolean;
  createdAt: string | null;
}

// ============================================
// Mapping Functions (DB ↔ Local)
// ============================================

/** Map DB row (snake_case) → Local type (camelCase) */
function mapDriverToLocal(db: Driver): LocalDriver {
  return {
    id: db.id,
    userId: db.user_id,
    orgId: db.org_id,
    truckPlate: db.truck_plate,
    truckCapacity: db.truck_capacity ?? 15,
    isActive: db.is_active ?? true,
    createdAt: db.created_at,
  };
}

/** Map Local type (camelCase) → DB insert row (snake_case) */
function mapLocalToInsert(local: Omit<LocalDriver, 'id' | 'createdAt'>) {
  return {
    user_id: local.userId,
    org_id: local.orgId,
    truck_plate: local.truckPlate,
    truck_capacity: local.truckCapacity,
    is_active: local.isActive,
  };
}

/** Map Local type (camelCase) → DB update row (snake_case) */
function mapLocalToUpdate(local: Partial<LocalDriver> & { id: string }) {
  const update: Record<string, unknown> = { id: local.id };
  if (local.truckPlate !== undefined) update.truck_plate = local.truckPlate;
  if (local.truckCapacity !== undefined) update.truck_capacity = local.truckCapacity;
  if (local.isActive !== undefined) update.is_active = local.isActive;
  if (local.orgId !== undefined) update.org_id = local.orgId;
  return update;
}

// ============================================
// Store Interface
// ============================================

interface DriverStore {
  // State
  drivers: LocalDriver[];
  loading: boolean;
  error: string | null;

  // Actions
  fetchDrivers: (orgId?: string) => Promise<void>;
  addDriver: (input: Omit<LocalDriver, 'id' | 'createdAt'>) => Promise<LocalDriver>;
  updateDriver: (input: Partial<LocalDriver> & { id: string }) => Promise<LocalDriver>;
  removeDriver: (id: string) => Promise<void>;
  getDriverByUserId: (userId: string) => Promise<LocalDriver | null>;
  clearError: () => void;
}

// ============================================
// Store Implementation
// ============================================

export const useDriverStore = create<DriverStore>((set, get) => ({
  // Initial state
  drivers: [],
  loading: false,
  error: null,

  // Fetch all drivers (or by org)
  fetchDrivers: async (orgId?: string) => {
    set({ loading: true, error: null });
    try {
      const dbDrivers = orgId
        ? await driverService.getDriversByOrg(orgId)
        : await driverService.getDrivers();

      set({
        drivers: dbDrivers.map(mapDriverToLocal),
        loading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'خطأ غير متوقع';
      set({ error: message, loading: false });
    }
  },

  // Add a new driver
  addDriver: async (input) => {
    set({ loading: true, error: null });
    try {
      const dbDriver = await driverService.createDriver(mapLocalToInsert(input));
      const local = mapDriverToLocal(dbDriver);

      set((state) => ({
        drivers: [local, ...state.drivers],
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل إضافة السائق';
      set({ error: message, loading: false });
      throw err;
    }
  },

  // Update an existing driver
  updateDriver: async (input) => {
    set({ loading: true, error: null });
    try {
      const dbDriver = await driverService.updateDriver(
        mapLocalToUpdate(input) as Parameters<typeof driverService.updateDriver>[0]
      );
      const local = mapDriverToLocal(dbDriver);

      set((state) => ({
        drivers: state.drivers.map((d) => (d.id === local.id ? local : d)),
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل تحديث السائق';
      set({ error: message, loading: false });
      throw err;
    }
  },

  // Soft-delete a driver
  removeDriver: async (id) => {
    set({ loading: true, error: null });
    try {
      await driverService.deleteDriver(id);

      set((state) => ({
        drivers: state.drivers.filter((d) => d.id !== id),
        loading: false,
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل حذف السائق';
      set({ error: message, loading: false });
      throw err;
    }
  },

  // Get driver by user profile ID
  getDriverByUserId: async (userId) => {
    try {
      const dbDriver = await driverService.getDriverByUserId(userId);
      if (!dbDriver) return null;
      return mapDriverToLocal(dbDriver);
    } catch (err) {
      console.error('[WaterSync] getDriverByUserId store error:', err);
      return null;
    }
  },

  // Clear error state
  clearError: () => set({ error: null }),
}));
