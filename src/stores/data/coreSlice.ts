import type { StateCreator } from 'zustand'
import type { DataState, CoreState } from './types'
import { TRUCK_CAPACITY } from '@/lib/constants/colors'
import type { Institution, Station, Point } from '@/types'
import * as stationService from '@/services/stationService'
import * as pointService from '@/services/pointService'
import type { Station as DbStation, Point as DbPoint } from '@watersync/shared'

// ============================================
// Type Mapping: DB → Local
// ============================================

/** Convert Supabase Station row to local Station type */
function dbStationToLocal(db: DbStation): Station {
  return {
    id: db.id,
    name: db.name,
    lat: db.lat,
    lng: db.lng,
    governorate: db.governorate,
    neighborhood: db.neighborhood ?? undefined,
    dailyCapacity: db.daily_capacity,
    usedCapacity: 0,
    remainingCapacity: db.daily_capacity,
    institutions: [],
    trucks: 0,
  }
}

/** Convert local Station to Supabase insert/update fields */
function localStationToDb(local: Partial<Station>): Record<string, unknown> {
  const db: Record<string, unknown> = {}
  if (local.name !== undefined) db.name = local.name
  if (local.lat !== undefined) db.lat = local.lat
  if (local.lng !== undefined) db.lng = local.lng
  if (local.governorate !== undefined) db.governorate = local.governorate
  if (local.neighborhood !== undefined) db.neighborhood = local.neighborhood
  if (local.dailyCapacity !== undefined) db.daily_capacity = local.dailyCapacity
  return db
}

/** Convert Supabase Point row to local Point type */
function dbPointToLocal(db: DbPoint): Point {
  return {
    id: db.id,
    name: db.name,
    type: db.type,
    lat: db.lat,
    lng: db.lng,
    governorate: db.governorate,
    neighborhood: db.neighborhood ?? undefined,
    population: db.population,
    demand: db.demand,
    capacity: db.capacity,
    currentFill: 0,
    remainingCapacity: db.capacity,
    totalReceived: 0,
    status: db.status,
    lastSupply: db.last_supply,
    stationId: null,
    visitedByTrucks: [],
    missedCount: 0,
    reservedBy: null,
    reservedAt: null,
    reservedUntil: null,
    reservationStatus: 'available',
  }
}

/** Convert local Point to Supabase insert/update fields */
function localPointToDb(local: Partial<Point>): Record<string, unknown> {
  const db: Record<string, unknown> = {}
  if (local.name !== undefined) db.name = local.name
  if (local.type !== undefined) db.type = local.type
  if (local.lat !== undefined) db.lat = local.lat
  if (local.lng !== undefined) db.lng = local.lng
  if (local.governorate !== undefined) db.governorate = local.governorate
  if (local.neighborhood !== undefined) db.neighborhood = local.neighborhood
  if (local.population !== undefined) db.population = local.population
  if (local.demand !== undefined) db.demand = local.demand
  if (local.capacity !== undefined) db.capacity = local.capacity
  if (local.status !== undefined) db.status = local.status
  return db
}

// ============================================
// Core Slice
// ============================================

export const createCoreSlice: StateCreator<DataState, [], [], CoreState> = (set, get) => ({
  // Initial state
  stations: [],
  points: [],
  trips: [],
  exclusionZones: [],
  institutions: [],
  distributionCount: 0,
  activeNGOFilter: null,
  isLoadingData: false,
  dataError: null,

  // Station CRUD (synchronous — local state only)
  addStation: (station) => set((s) => ({ stations: [...s.stations, station] })),
  updateStation: (id, updates) =>
    set((s) => ({
      stations: s.stations.map((st) => (st.id === id ? { ...st, ...updates } : st)),
    })),
  removeStation: (id) =>
    set((s) => ({
      stations: s.stations.filter((st) => st.id !== id),
      institutions: s.institutions.map((inst) => ({
        ...inst,
        stationIds: inst.stationIds.filter((sid) => sid !== id)
      })).filter((inst) => inst.stationIds.length > 0),
    })),
  setStations: (stations) => set({ stations }),

  // Point CRUD (synchronous — local state only)
  addPoint: (point) => set((s) => ({ points: [...s.points, point] })),
  updatePoint: (id, updates) =>
    set((s) => ({
      points: s.points.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    })),
  removePoint: (id) => set((s) => ({ points: s.points.filter((p) => p.id !== id) })),
  setPoints: (points) => set({ points }),

  // Trips
  setTrips: (trips) => set({ trips }),
  clearTrips: () => set({ trips: [] }),

  // Exclusion zones
  addExclusionZone: (zone) => set((s) => ({ exclusionZones: [...s.exclusionZones, zone] })),
  updateExclusionZone: (id, updates) =>
    set((s) => ({
      exclusionZones: s.exclusionZones.map((z) => (z.id === id ? { ...z, ...updates } : z)),
    })),
  removeExclusionZone: (id) =>
    set((s) => ({ exclusionZones: s.exclusionZones.filter((z) => z.id !== id) })),
  toggleExclusionZone: (id) =>
    set((s) => ({
      exclusionZones: s.exclusionZones.map((z) =>
        z.id === id ? { ...z, active: !z.active } : z
      ),
    })),
  setExclusionZones: (zones) => set({ exclusionZones: zones }),

  // Institutions
  addInstitution: (institution) =>
    set((s) => {
      const existingGlobal = s.institutions.find(i => i.name === institution.name)
      let newInstitutions = [...s.institutions]
      const toAdd = institution.stationIds[0]

      if (existingGlobal) {
        newInstitutions = newInstitutions.map(i => {
           if (i.name === institution.name) {
              const stationIds = i.stationIds.includes(toAdd) ? i.stationIds : [...i.stationIds, toAdd]
              const prevContracts = i.contracts || []
              const contracts = [...prevContracts.filter(c => c.stationId !== toAdd), { stationId: toAdd, trucks: institution.trucks }]
              return { ...i, stationIds, contracts, trucks: i.trucks + institution.trucks }
           }
           return i
        })
      } else {
        newInstitutions.push({ ...institution, contracts: [{ stationId: toAdd, trucks: institution.trucks }] })
      }

      const stations = s.stations.map((st) => {
        if (st.id === toAdd) {
          const newInsts = [...st.institutions, institution]
          const totalTrucks = newInsts.reduce((sum, i) => sum + i.trucks, 0)
          return {
            ...st,
            institutions: newInsts,
            trucks: totalTrucks,
            dailyCapacity: totalTrucks * TRUCK_CAPACITY,
            remainingCapacity: totalTrucks * TRUCK_CAPACITY,
          }
        }
        return st
      })
      return { institutions: newInstitutions, stations }
    }),
  removeInstitution: (id) =>
    set((s) => {
      let removedStationId: string | undefined;
      let removedInstName: string | undefined;
      let removedTrucks = 0;

      const newStations = s.stations.map((st) => {
        const hasInst = st.institutions.find(i => i.id === id);
        if (hasInst) {
          removedStationId = st.id;
          removedInstName = hasInst.name;
          removedTrucks = hasInst.trucks;
          const remaining = st.institutions.filter((i) => i.id !== id)
          const totalTrucks = remaining.reduce((sum, i) => sum + i.trucks, 0)
          return {
            ...st,
            institutions: remaining,
            trucks: totalTrucks,
            dailyCapacity: totalTrucks * TRUCK_CAPACITY,
            remainingCapacity: totalTrucks * TRUCK_CAPACITY,
          }
        }
        return st
      })

      let newInstitutions = s.institutions;
      if (removedInstName && removedStationId) {
         newInstitutions = newInstitutions.map(i => {
           if (i.name === removedInstName) {
             const newStationIds = i.stationIds.filter(sid => sid !== removedStationId);
             if (newStationIds.length === 0) return null as any;
             return { ...i, stationIds: newStationIds, trucks: Math.max(0, i.trucks - removedTrucks) }
           }
           return i;
         }).filter(Boolean) as Institution[];
      }
      return { institutions: newInstitutions, stations: newStations }
    }),
  setInstitutions: (institutions) => set({ institutions }),

  // Bulk
  clearAll: () =>
    set({
      stations: [],
      points: [],
      trips: [],
      exclusionZones: [],
      institutions: [],
      deliveries: [],
      distributionCount: 0,
    }),
  incrementDistribution: () => set((s) => ({ distributionCount: s.distributionCount + 1 })),
  _setActiveNGOFilter: (ngoId) => set({ activeNGOFilter: ngoId }),

  // Computed
  getStationById: (id) => get().stations.find((s) => s.id === id),
  getPointById: (id) => get().points.find((p) => p.id === id),

  // ============================================
  // Async CRUD — Supabase-backed
  // ============================================

  /** Fetch all active stations from Supabase and merge into local store */
  fetchStationsFromSupabase: async () => {
    set({ isLoadingData: true, dataError: null })
    try {
      const dbStations = await stationService.getStations()
      const localStations = dbStations.map(dbStationToLocal)

      // Merge: keep existing local-only stations (e.g. from map editor), add DB stations
      const existing = get().stations
      const existingIds = new Set(existing.map(s => s.id))
      const merged = [
        ...existing,
        ...localStations.filter(s => !existingIds.has(s.id)),
      ]
      set({ stations: merged, isLoadingData: false })
      console.log(`[WaterSync] Fetched ${dbStations.length} stations from Supabase`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ isLoadingData: false, dataError: msg })
      console.error('[WaterSync] fetchStationsFromSupabase failed:', msg)
    }
  },

  /** Fetch all active points from Supabase and merge into local store */
  fetchPointsFromSupabase: async () => {
    set({ isLoadingData: true, dataError: null })
    try {
      const dbPoints = await pointService.getPoints()
      const localPoints = dbPoints.map(dbPointToLocal)

      // Merge: keep existing local-only points, add DB points
      const existing = get().points
      const existingIds = new Set(existing.map(p => p.id))
      const merged = [
        ...existing,
        ...localPoints.filter(p => !existingIds.has(p.id)),
      ]
      set({ points: merged, isLoadingData: false })
      console.log(`[WaterSync] Fetched ${dbPoints.length} points from Supabase`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ isLoadingData: false, dataError: msg })
      console.error('[WaterSync] fetchPointsFromSupabase failed:', msg)
    }
  },

  /** Create a station in Supabase, then add to local store */
  createStationAsync: async (station: Station) => {
    set({ isLoadingData: true, dataError: null })
    try {
      const dbStation = await stationService.createStation({
        name: station.name,
        lat: station.lat,
        lng: station.lng,
        governorate: station.governorate,
        neighborhood: station.neighborhood ?? null,
        daily_capacity: station.dailyCapacity,
        is_active: true,
      })

      // Convert DB result back to local type and add to store
      const localStation: Station = {
        ...station,
        id: dbStation.id, // Use DB-generated ID
      }
      set((s) => ({
        stations: [...s.stations, localStation],
        isLoadingData: false,
      }))
      console.log(`[WaterSync] Station created in Supabase: ${dbStation.id}`)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ isLoadingData: false, dataError: msg })
      console.error('[WaterSync] createStationAsync failed:', msg)
      // Fallback: still add locally so the UI stays responsive
      set((s) => ({ stations: [...s.stations, station] }))
      return false
    }
  },

  /** Update a station in Supabase, then update local store */
  updateStationAsync: async (id: string, updates: Partial<Station>) => {
    // Optimistic update: apply locally first
    set((s) => ({
      stations: s.stations.map((st) => (st.id === id ? { ...st, ...updates } : st)),
    }))

    try {
      const dbUpdates = localStationToDb(updates)
      if (Object.keys(dbUpdates).length > 0) {
        await stationService.updateStation({ id, ...dbUpdates } as any)
        console.log(`[WaterSync] Station updated in Supabase: ${id}`)
      }
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ dataError: msg })
      console.error('[WaterSync] updateStationAsync failed:', msg)
      return false
    }
  },

  /** Soft-delete a station in Supabase, then remove from local store */
  deleteStationAsync: async (id: string) => {
    // Optimistic: remove locally immediately
    const { stations, institutions } = get()
    const backup = { stations: [...stations], institutions: [...institutions] }

    set((s) => ({
      stations: s.stations.filter((st) => st.id !== id),
      institutions: s.institutions.map((inst) => ({
        ...inst,
        stationIds: inst.stationIds.filter((sid) => sid !== id)
      })).filter((inst) => inst.stationIds.length > 0),
    }))

    try {
      await stationService.deleteStation(id)
      console.log(`[WaterSync] Station soft-deleted in Supabase: ${id}`)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ dataError: msg, ...backup }) // Rollback on failure
      console.error('[WaterSync] deleteStationAsync failed:', msg)
      return false
    }
  },

  /** Create a point in Supabase, then add to local store */
  createPointAsync: async (point: Point) => {
    set({ isLoadingData: true, dataError: null })
    try {
      const dbPoint = await pointService.createPoint({
        name: point.name,
        type: point.type,
        lat: point.lat,
        lng: point.lng,
        governorate: point.governorate,
        neighborhood: point.neighborhood ?? null,
        population: point.population,
        beneficiary_count: 0,
        demand: point.demand,
        capacity: point.capacity,
        status: point.status,
        last_supply: point.lastSupply ? String(point.lastSupply) : null,
        is_active: true,
      })

      // Convert DB result back to local type
      const localPoint: Point = {
        ...point,
        id: dbPoint.id, // Use DB-generated ID
      }
      set((s) => ({
        points: [...s.points, localPoint],
        isLoadingData: false,
      }))
      console.log(`[WaterSync] Point created in Supabase: ${dbPoint.id}`)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ isLoadingData: false, dataError: msg })
      console.error('[WaterSync] createPointAsync failed:', msg)
      // Fallback: still add locally
      set((s) => ({ points: [...s.points, point] }))
      return false
    }
  },

  /** Update a point in Supabase, then update local store */
  updatePointAsync: async (id: string, updates: Partial<Point>) => {
    // Optimistic update
    set((s) => ({
      points: s.points.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    }))

    try {
      const dbUpdates = localPointToDb(updates)
      if (Object.keys(dbUpdates).length > 0) {
        await pointService.updatePoint({ id, ...dbUpdates } as any)
        console.log(`[WaterSync] Point updated in Supabase: ${id}`)
      }
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ dataError: msg })
      console.error('[WaterSync] updatePointAsync failed:', msg)
      return false
    }
  },

  /** Soft-delete a point in Supabase, then remove from local store */
  deletePointAsync: async (id: string) => {
    // Optimistic: remove locally immediately
    const backupPoints = [...get().points]

    set((s) => ({ points: s.points.filter((p) => p.id !== id) }))

    try {
      await pointService.deletePoint(id)
      console.log(`[WaterSync] Point soft-deleted in Supabase: ${id}`)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ dataError: msg, points: backupPoints }) // Rollback on failure
      console.error('[WaterSync] deletePointAsync failed:', msg)
      return false
    }
  },
})
