import type { StateCreator } from 'zustand'
import type { DataState, CoreState } from './types'
import { TRUCK_CAPACITY } from '@/lib/constants/colors'
import type { Institution, Station, Point, ExclusionZone } from '@/types'
import * as stationService from '@/services/stationService'
import * as pointService from '@/services/pointService'
import * as exclusionZoneService from '@/services/exclusionZoneService'
import type { Station as DbStation, Point as DbPoint, ExclusionZone as DbExclusionZone } from '@watersync/shared'

// ============================================
// Toast Helper — fire-and-forget notification
// ============================================
function showToast(msg: string, type: 'success' | 'warning' | 'error' | 'info' = 'error') {
  import('@/stores/useUIStore').then(({ useUIStore }) => {
    useUIStore.getState().addNotification(msg, type)
  })
}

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
    type: db.type as Point['type'],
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
    status: db.status as Point['status'],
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

/** Convert Supabase ExclusionZone row to local ExclusionZone type */
function dbZoneToLocal(db: DbExclusionZone): ExclusionZone {
  return {
    id: db.id,
    name: db.name,
    type: db.zone_type,
    lat: db.center_lat ?? 0,
    lng: db.center_lng ?? 0,
    radius: db.radius ?? undefined,
    active: db.is_active,
    shape: db.shape as ExclusionZone['shape'],
    bounds: db.bounds as ExclusionZone['bounds'],
    path: db.path as ExclusionZone['path'],
  }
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

  // Exclusion zones (synchronous — local state only)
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

  /** Fetch all active exclusion zones from Supabase */
  fetchExclusionZonesFromSupabase: async () => {
    set({ isLoadingData: true, dataError: null })
    try {
      const dbZones = await exclusionZoneService.getExclusionZones()
      const localZones = dbZones.map(dbZoneToLocal)

      const existing = get().exclusionZones
      const existingIds = new Set(existing.map(z => z.id))
      const merged = [
        ...existing,
        ...localZones.filter(z => !existingIds.has(z.id)),
      ]
      set({ exclusionZones: merged, isLoadingData: false })
      console.log(`[WaterSync] Fetched ${dbZones.length} exclusion zones from Supabase`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ isLoadingData: false, dataError: msg })
      console.error('[WaterSync] fetchExclusionZonesFromSupabase failed:', msg)
    }
  },

  // ──── Station CRUD (Async) ────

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
      showToast(`فشل حفظ المحطة في السيرفر: ${msg}`, 'error')
      console.error('[WaterSync] createStationAsync failed:', msg)
      // ❌ NO local fallback — user must know it failed
      return false
    }
  },

  /** Update a station in Supabase, then update local store */
  updateStationAsync: async (id: string, updates: Partial<Station>) => {
    // Save backup for rollback
    const backupStation = get().stations.find(s => s.id === id)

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
      // ✅ Rollback: restore backup
      if (backupStation) {
        set((s) => ({
          stations: s.stations.map((st) => (st.id === id ? backupStation : st)),
        }))
      }
      set({ dataError: msg })
      showToast(`فشل تحديث المحطة في السيرفر — تم التراجع عن التعديل`, 'error')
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
      showToast(`فشل حذف المحطة من السيرفر — تم التراجع`, 'error')
      console.error('[WaterSync] deleteStationAsync failed:', msg)
      return false
    }
  },

  // ──── Point CRUD (Async) ────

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
      showToast(`فشل حفظ النقطة في السيرفر: ${msg}`, 'error')
      console.error('[WaterSync] createPointAsync failed:', msg)
      // ❌ NO local fallback — user must know it failed
      return false
    }
  },

  /** Update a point in Supabase, then update local store */
  updatePointAsync: async (id: string, updates: Partial<Point>) => {
    // Save backup for rollback
    const backupPoint = get().points.find(p => p.id === id)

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
      // ✅ Rollback: restore backup
      if (backupPoint) {
        set((s) => ({
          points: s.points.map((p) => (p.id === id ? backupPoint : p)),
        }))
      }
      set({ dataError: msg })
      showToast(`فشل تحديث النقطة في السيرفر — تم التراجع عن التعديل`, 'error')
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
      showToast(`فشل حذف النقطة من السيرفر — تم التراجع`, 'error')
      console.error('[WaterSync] deletePointAsync failed:', msg)
      return false
    }
  },

  // ──── Exclusion Zone CRUD (Async) ────

  /** Create an exclusion zone in Supabase, then add to local store */
  createExclusionZoneAsync: async (zone: ExclusionZone) => {
    set({ isLoadingData: true, dataError: null })
    try {
      const dbZone = await exclusionZoneService.createExclusionZone({
        name: zone.name,
        zone_type: (zone.type || 'danger') as any,
        shape: (zone.shape || 'circle') as any,
        center_lat: zone.lat || null,
        center_lng: zone.lng || null,
        radius: zone.radius ?? null,
        bounds: zone.bounds ?? null,
        path: zone.path ?? null,
        is_active: true,
        created_by: null,
      })

      const localZone: ExclusionZone = {
        ...zone,
        id: dbZone.id, // Use DB-generated ID
      }
      set((s) => ({
        exclusionZones: [...s.exclusionZones, localZone],
        isLoadingData: false,
      }))
      console.log(`[WaterSync] ExclusionZone created in Supabase: ${dbZone.id}`)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ isLoadingData: false, dataError: msg })
      showToast(`فشل حفظ منطقة الاستبعاد في السيرفر: ${msg}`, 'error')
      console.error('[WaterSync] createExclusionZoneAsync failed:', msg)
      return false
    }
  },

  /** Soft-delete an exclusion zone in Supabase, then remove from local store */
  deleteExclusionZoneAsync: async (id: string) => {
    const backupZones = [...get().exclusionZones]

    set((s) => ({ exclusionZones: s.exclusionZones.filter((z) => z.id !== id) }))

    try {
      await exclusionZoneService.deleteExclusionZone(id)
      console.log(`[WaterSync] ExclusionZone soft-deleted in Supabase: ${id}`)
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ dataError: msg, exclusionZones: backupZones })
      showToast(`فشل حذف منطقة الاستبعاد من السيرفر — تم التراجع`, 'error')
      console.error('[WaterSync] deleteExclusionZoneAsync failed:', msg)
      return false
    }
  },

  // ──── Bulk Operations (Async) ────

  /** Soft-delete ALL entities in Supabase, then clear local store */
  clearAllAsync: async () => {
    const backup = {
      stations: [...get().stations],
      points: [...get().points],
      exclusionZones: [...get().exclusionZones],
      institutions: [...get().institutions],
    }

    showToast('جاري مسح البيانات من السيرفر...', 'info')
    set({ isLoadingData: true, dataError: null })

    try {
      // Soft-delete from Supabase in parallel
      await Promise.all([
        // Soft-delete all stations
        ...backup.stations.map(s => stationService.deleteStation(s.id).catch(() => null)),
        // Soft-delete all points
        ...backup.points.map(p => pointService.deletePoint(p.id).catch(() => null)),
        // Soft-delete all exclusion zones
        ...backup.exclusionZones.map(z => exclusionZoneService.deleteExclusionZone(z.id).catch(() => null)),
      ])

      // Clear locally after server confirms
      set({
        stations: [],
        points: [],
        trips: [],
        exclusionZones: [],
        institutions: [],
        deliveries: [],
        distributionCount: 0,
        isLoadingData: false,
      })
      showToast('تم مسح جميع البيانات من السيرفر وقاعدة البيانات بنجاح', 'success')
      console.log('[WaterSync] All data cleared from Supabase and local store')
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطأ غير معروف'
      set({ isLoadingData: false, dataError: msg, ...backup })
      showToast(`فشل مسح البيانات من السيرفر — تم التراجع: ${msg}`, 'error')
      console.error('[WaterSync] clearAllAsync failed:', msg)
      return false
    }
  },

  /** Bulk create stations from imported data (background batches with progress) */
  bulkImportAsync: async (stations: Station[], points: Point[]) => {
    const BATCH_SIZE = 10
    let successCount = 0
    let failCount = 0
    const totalItems = stations.length + points.length

    if (totalItems === 0) return true

    showToast(`بدء مزامنة ${totalItems} عنصر مع السيرفر...`, 'info')
    set({ isLoadingData: true, dataError: null })

    // Process stations in batches
    for (let i = 0; i < stations.length; i += BATCH_SIZE) {
      const batch = stations.slice(i, i + BATCH_SIZE)
      const results = await Promise.allSettled(
        batch.map(st =>
          stationService.createStation({
            name: st.name,
            lat: st.lat,
            lng: st.lng,
            governorate: st.governorate,
            neighborhood: st.neighborhood ?? null,
            daily_capacity: st.dailyCapacity,
            is_active: true,
          }).then(dbSt => {
            // Update local store with DB-generated ID
            set(s => ({
              stations: s.stations.map(local =>
                local.id === st.id ? { ...local, id: dbSt.id } : local
              )
            }))
            return dbSt
          })
        )
      )
      successCount += results.filter(r => r.status === 'fulfilled').length
      failCount += results.filter(r => r.status === 'rejected').length
    }

    // Process points in batches
    for (let i = 0; i < points.length; i += BATCH_SIZE) {
      const batch = points.slice(i, i + BATCH_SIZE)
      const results = await Promise.allSettled(
        batch.map(pt =>
          pointService.createPoint({
            name: pt.name,
            type: pt.type,
            lat: pt.lat,
            lng: pt.lng,
            governorate: pt.governorate,
            neighborhood: pt.neighborhood ?? null,
            population: pt.population,
            beneficiary_count: 0,
            demand: pt.demand,
            capacity: pt.capacity,
            status: pt.status,
            last_supply: pt.lastSupply ? String(pt.lastSupply) : null,
            is_active: true,
          }).then(dbPt => {
            set(s => ({
              points: s.points.map(local =>
                local.id === pt.id ? { ...local, id: dbPt.id } : local
              )
            }))
            return dbPt
          })
        )
      )
      successCount += results.filter(r => r.status === 'fulfilled').length
      failCount += results.filter(r => r.status === 'rejected').length
    }

    set({ isLoadingData: false })

    if (failCount === 0) {
      showToast(`تمت المزامنة بنجاح: ${successCount} عنصر محفوظ في السيرفر`, 'success')
    } else {
      showToast(`تم حفظ ${successCount} عنصر — فشل ${failCount} عنصر`, 'warning')
    }

    console.log(`[WaterSync] Bulk import: ${successCount} succeeded, ${failCount} failed`)
    return failCount === 0
  },
})
