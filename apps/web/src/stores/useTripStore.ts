/**
 * useTripStore — Zustand store for trip management.
 *
 * Hybrid Approach:
 * - Consumes `tripService` which returns DB types (snake_case)
 * - Maps to local UI types (camelCase) to protect the interface
 * - Components only see LocalTrip — never raw DB rows
 */

import { create } from 'zustand';
import type { Trip, TripStatus, Json } from '@watersync/shared';
import * as tripService from '@/services/tripService';

// ============================================
// Local UI Types (camelCase)
// ============================================

export interface LocalTripStop {
  pointId: string;
  order: number;
  demand: number;
  status: 'pending' | 'delivered' | 'skipped';
}

export interface LocalTrip {
  id: string;
  orgId: string;
  driverId: string | null;
  stationId: string;
  planId: string | null;
  scheduledDate: string;
  status: TripStatus;
  stops: LocalTripStop[];
  routeGeometry: unknown | null;
  totalDistance: number;
  totalDemand: number;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

// ============================================
// Mapping Functions (DB ↔ Local)
// ============================================

/** Parse stops JSON from DB into typed array */
function parseStops(stops: Json): LocalTripStop[] {
  if (!Array.isArray(stops)) return [];
  return stops
    .filter((s): s is Record<string, Json | undefined> => s !== null && typeof s === 'object' && !Array.isArray(s))
    .map((s) => ({
      pointId: String(s.point_id ?? ''),
      order: Number(s.order ?? 0),
      demand: Number(s.demand ?? 0),
      status: (String(s.status ?? 'pending') as LocalTripStop['status']),
    }));
}

/** Convert local stops back to DB format */
function serializeStops(stops: LocalTripStop[]): Json {
  return stops.map((s) => ({
    point_id: s.pointId,
    order: s.order,
    demand: s.demand,
    status: s.status,
  })) as unknown as Json;
}

/** Map DB row (snake_case) → Local type (camelCase) */
function mapTripToLocal(db: Trip): LocalTrip {
  return {
    id: db.id,
    orgId: db.org_id,
    driverId: db.driver_id,
    stationId: db.station_id,
    planId: db.plan_id,
    scheduledDate: db.scheduled_date,
    status: (db.status as TripStatus) ?? 'pending',
    stops: parseStops(db.stops),
    routeGeometry: db.route_geometry,
    totalDistance: db.total_distance ?? 0,
    totalDemand: db.total_demand ?? 0,
    startedAt: db.started_at,
    completedAt: db.completed_at,
    createdAt: db.created_at,
    updatedAt: db.updated_at,
  };
}

// ============================================
// Input types for creating trips
// ============================================

export interface CreateTripInput {
  orgId: string;
  driverId?: string | null;
  stationId: string;
  planId?: string | null;
  scheduledDate: string;
  stops?: LocalTripStop[];
  routeGeometry?: unknown | null;
  totalDistance?: number;
  totalDemand?: number;
}

// ============================================
// Store Interface
// ============================================

interface TripStore {
  // State
  trips: LocalTrip[];
  activeTrip: LocalTrip | null;
  loading: boolean;
  error: string | null;

  // Read Actions
  fetchTrips: (orgId?: string) => Promise<void>;
  fetchTripsByDate: (date: string, orgId?: string) => Promise<void>;
  fetchTripsByDriver: (driverId: string) => Promise<void>;
  fetchTripsByStatus: (status: TripStatus, orgId?: string) => Promise<void>;
  setActiveTrip: (tripId: string | null) => void;

  // Write Actions
  createTrip: (input: CreateTripInput) => Promise<LocalTrip>;
  updateTrip: (id: string, updates: Partial<LocalTrip>) => Promise<LocalTrip>;

  // Lifecycle Actions
  assignDriverToTrip: (tripId: string, driverId: string) => Promise<LocalTrip>;
  startTrip: (tripId: string) => Promise<LocalTrip>;
  completeTrip: (tripId: string) => Promise<LocalTrip>;
  cancelTrip: (tripId: string) => Promise<LocalTrip>;

  // Utility
  clearError: () => void;
}

// ============================================
// Store Implementation
// ============================================

export const useTripStore = create<TripStore>((set, get) => ({
  // Initial state
  trips: [],
  activeTrip: null,
  loading: false,
  error: null,

  // ── Read Actions ──

  fetchTrips: async (orgId?: string) => {
    set({ loading: true, error: null });
    try {
      const dbTrips = await tripService.getTrips(orgId);
      set({
        trips: dbTrips.map(mapTripToLocal),
        loading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'خطأ غير متوقع';
      set({ error: message, loading: false });
    }
  },

  fetchTripsByDate: async (date: string, orgId?: string) => {
    set({ loading: true, error: null });
    try {
      const dbTrips = await tripService.getTripsByDate(date, orgId);
      set({
        trips: dbTrips.map(mapTripToLocal),
        loading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'خطأ غير متوقع';
      set({ error: message, loading: false });
    }
  },

  fetchTripsByDriver: async (driverId: string) => {
    set({ loading: true, error: null });
    try {
      const dbTrips = await tripService.getTripsByDriver(driverId);
      set({
        trips: dbTrips.map(mapTripToLocal),
        loading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'خطأ غير متوقع';
      set({ error: message, loading: false });
    }
  },

  fetchTripsByStatus: async (status: TripStatus, orgId?: string) => {
    set({ loading: true, error: null });
    try {
      const dbTrips = await tripService.getTripsByStatus(status, orgId);
      set({
        trips: dbTrips.map(mapTripToLocal),
        loading: false,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'خطأ غير متوقع';
      set({ error: message, loading: false });
    }
  },

  setActiveTrip: (tripId: string | null) => {
    if (!tripId) {
      set({ activeTrip: null });
      return;
    }
    const trip = get().trips.find((t) => t.id === tripId) ?? null;
    set({ activeTrip: trip });
  },

  // ── Write Actions ──

  createTrip: async (input: CreateTripInput) => {
    set({ loading: true, error: null });
    try {
      const dbTrip = await tripService.createTrip({
        org_id: input.orgId,
        driver_id: input.driverId ?? null,
        station_id: input.stationId,
        plan_id: input.planId ?? null,
        scheduled_date: input.scheduledDate,
        stops: input.stops ? serializeStops(input.stops) : ([] as unknown as Json),
        route_geometry: (input.routeGeometry ?? null) as Json,
        total_distance: input.totalDistance ?? 0,
        total_demand: input.totalDemand ?? 0,
      });
      const local = mapTripToLocal(dbTrip);

      set((state) => ({
        trips: [local, ...state.trips],
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل إنشاء الرحلة';
      set({ error: message, loading: false });
      throw err;
    }
  },

  updateTrip: async (id: string, updates: Partial<LocalTrip>) => {
    set({ loading: true, error: null });
    try {
      const dbUpdates: Record<string, unknown> = { id };
      if (updates.stationId !== undefined) dbUpdates.station_id = updates.stationId;
      if (updates.scheduledDate !== undefined) dbUpdates.scheduled_date = updates.scheduledDate;
      if (updates.stops !== undefined) dbUpdates.stops = serializeStops(updates.stops);
      if (updates.routeGeometry !== undefined) dbUpdates.route_geometry = updates.routeGeometry;
      if (updates.totalDistance !== undefined) dbUpdates.total_distance = updates.totalDistance;
      if (updates.totalDemand !== undefined) dbUpdates.total_demand = updates.totalDemand;

      const dbTrip = await tripService.updateTrip(
        dbUpdates as Parameters<typeof tripService.updateTrip>[0]
      );
      const local = mapTripToLocal(dbTrip);

      set((state) => ({
        trips: state.trips.map((t) => (t.id === local.id ? local : t)),
        activeTrip: state.activeTrip?.id === local.id ? local : state.activeTrip,
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل تحديث الرحلة';
      set({ error: message, loading: false });
      throw err;
    }
  },

  // ── Lifecycle Actions ──

  assignDriverToTrip: async (tripId: string, driverId: string) => {
    set({ loading: true, error: null });
    try {
      const dbTrip = await tripService.assignDriver(tripId, driverId);
      const local = mapTripToLocal(dbTrip);

      set((state) => ({
        trips: state.trips.map((t) => (t.id === local.id ? local : t)),
        activeTrip: state.activeTrip?.id === local.id ? local : state.activeTrip,
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل تعيين السائق';
      set({ error: message, loading: false });
      throw err;
    }
  },

  startTrip: async (tripId: string) => {
    set({ loading: true, error: null });
    try {
      const dbTrip = await tripService.startTrip(tripId);
      const local = mapTripToLocal(dbTrip);

      set((state) => ({
        trips: state.trips.map((t) => (t.id === local.id ? local : t)),
        activeTrip: state.activeTrip?.id === local.id ? local : state.activeTrip,
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل بدء الرحلة';
      set({ error: message, loading: false });
      throw err;
    }
  },

  completeTrip: async (tripId: string) => {
    set({ loading: true, error: null });
    try {
      const dbTrip = await tripService.completeTrip(tripId);
      const local = mapTripToLocal(dbTrip);

      set((state) => ({
        trips: state.trips.map((t) => (t.id === local.id ? local : t)),
        activeTrip: state.activeTrip?.id === local.id ? local : state.activeTrip,
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل إكمال الرحلة';
      set({ error: message, loading: false });
      throw err;
    }
  },

  cancelTrip: async (tripId: string) => {
    set({ loading: true, error: null });
    try {
      const dbTrip = await tripService.cancelTrip(tripId);
      const local = mapTripToLocal(dbTrip);

      set((state) => ({
        trips: state.trips.map((t) => (t.id === local.id ? local : t)),
        activeTrip: state.activeTrip?.id === local.id ? local : state.activeTrip,
        loading: false,
      }));

      return local;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل إلغاء الرحلة';
      set({ error: message, loading: false });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
}));
