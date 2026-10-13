/**
 * WaterSync — MDCVRP Algorithm (Multi-Depot Capacitated Vehicle Routing)
 * خوارزمية توزيع المياه متعددة المحطات — رحلات متعددة التوقفات
 *
 * This module contains the core VRP solver logic, fully decoupled from DOM/Leaflet.
 * It takes data as input and returns calculated trip assignments.
 *
 * Distribution Constraints:
 *  1. Spatial association: point must be nearest to this station (spatial analysis)
 *  2. Coverage radius: distance ≤ 3km from station
 *  3. Buffer zone: point must NOT be inside the yellow line
 *  4. Exclusion zones: route must avoid closed streets entirely
 *
 * Multi-Stop Logic (v2 — Greedy Nearest-Neighbor CVRP):
 *  - Each truck departs from its station with full capacity (TRUCK_CAPACITY = 15,000 L).
 *  - It greedily picks the nearest unserved eligible point from its CURRENT position.
 *  - Hospitals get a 2× proximity priority bonus (hospitals served first).
 *  - The truck delivers water until capacity < MIN_PICKUP_AMOUNT, then returns.
 *  - One MDCVRPTrip is created per truck per tour (may span many stops).
 *  - A point larger than one truck is served over several tours.
 */
import type { Station, Point, TripStop, ExclusionZone, RoutingGraph, Institution, GeoJSONFeature } from '@/types'
import { COLORS, TRUCK_CAPACITY, MIN_PICKUP_AMOUNT } from '@/lib/constants/colors'
import { haversine, findPath } from './routing'
import { pointInGeoJSONGeometry } from '@/lib/spatial'

// ============================================
// Constants
// ============================================

/** Maximum coverage radius per station in km */
const MAX_COVERAGE_RADIUS_KM = 3.0

/** Maximum stops per truck tour — safety cap to prevent browser hangs */
const MAX_STOPS_PER_TOUR = 500

// ============================================
// Types
// ============================================

export interface MDCVRPInput {
  stations: Station[]
  points: Point[]
  exclusionZones: ExclusionZone[]
  graph: RoutingGraph | null
  findGovernorate: (lat: number, lng: number) => string | null
  /** Yellow line buffer zone feature — points inside are excluded from distribution */
  bufferZoneFeature?: GeoJSONFeature | null
}

export interface DeliveryDetail {
  point: Point
  amount: number
  isFull: boolean
}

export interface MDCVRPTrip {
  id: string
  name: string
  station: Pick<Station, 'id' | 'name' | 'lat' | 'lng'>
  institution: Institution
  truckNumber: number
  tripNumber: number
  stops: TripStop[]
  deliveryDetails: DeliveryDetail[]
  path: [number, number][]
  distance: number
  demand: number
  truckCapacity: number
  color: string
  date: string
  isHospitalTrip: boolean
  neighborhood?: string
}

export interface MDCVRPResult {
  trips: MDCVRPTrip[]
  unservedPoints: Point[]
  deficitReport: {
    unservedPoints: Point[]
    totalUnservedDemand: number
    totalUnservedPopulation: number
  }
  fullyServed: number
  partiallyServed: number
}

// ============================================
// Core VRP Solver — Multi-Stop Greedy CVRP
// ============================================

/**
 * Calculate the MDCVRP solution using multi-stop truck tours.
 *
 * Each truck departs from its station and greedily visits the nearest unserved
 * eligible point from its current position, delivering until empty, then
 * returns to the station. One MDCVRPTrip is generated per truck per tour.
 *
 * Hospitals receive a 2× proximity boost so hospitals are always prioritised
 * regardless of relative distance to other distribution bins.
 *
 * This function mutates `stations` and `points` in-place (updating capacities,
 * statuses, visitedByTrucks) and returns the trips and deficit report.
 */
export function calculateMDCVRP(input: MDCVRPInput): MDCVRPResult {
  const { stations, points, exclusionZones, graph, findGovernorate, bufferZoneFeature } = input

  // ── Reset stations ──
  stations.forEach((s) => {
    s.usedCapacity = 0
    s.remainingCapacity = s.dailyCapacity
  })

  // ── Reset points (skip recently supplied ones) ──
  points.forEach((p) => {
    if (p.status === 'supplied') {
      p.remainingCapacity = 0
      return
    }
    // Use the point's own capacity, or fall back to TRUCK_CAPACITY for unlabelled points
    p.remainingCapacity = (p.capacity || TRUCK_CAPACITY) - (p.currentFill || 0)
    p.totalReceived = p.currentFill || 0
  })

  const trips: MDCVRPTrip[] = []
  const unservedPoints: Point[] = []
  let colorIndex = 0

  // ── Recalculate governorates for accuracy ──
  stations.forEach((s) => {
    const recalc = findGovernorate(s.lat, s.lng)
    if (recalc) s.governorate = recalc
  })
  points.forEach((p) => {
    if (p.status === 'supplied') return
    const recalc = findGovernorate(p.lat, p.lng)
    if (recalc) p.governorate = recalc
  })

  // ── Helper: Buffer zone check ──
  function isInBufferZone(lat: number, lng: number): boolean {
    if (!bufferZoneFeature?.geometry) return false
    return pointInGeoJSONGeometry(lat, lng, bufferZoneFeature.geometry)
  }

  // ── Helper: Find the spatially nearest station for a given point ──
  function findNearestStation(point: Point): Station | null {
    if (stations.length === 0) return null
    let minDist = Infinity
    let nearest: Station | null = null
    for (const st of stations) {
      if (st.institutions.length === 0) continue
      const d = haversine(point.lat, point.lng, st.lat, st.lng)
      if (d < minDist) { minDist = d; nearest = st }
    }
    return nearest
  }

  // Classify points once at the start
  const hospitalPoints = points.filter((p) => p.type === 'hospital')
  const nonHospitalPoints = points.filter((p) => p.type !== 'hospital')
  const servedPointIds = new Set<string>()

  // ============================================
  // ---- Process each station ----
  // ============================================
  stations.forEach((station) => {
    if (station.institutions.length === 0) return

    /**
     * Scope check for a point relative to this station:
     * 1. Not inside the yellow-line buffer zone (danger area)
     * 2. Within MAX_COVERAGE_RADIUS_KM of the station
     * 3. This station is the spatially nearest station to the point
     */
    function isInStationScope(point: Point): boolean {
      if (isInBufferZone(point.lat, point.lng)) return false
      const dist = haversine(station.lat, station.lng, point.lat, point.lng)
      if (dist > MAX_COVERAGE_RADIUS_KM) return false
      const nearest = findNearestStation(point)
      if (!nearest || nearest.id !== station.id) return false
      return true
    }

    /**
     * Quick eligibility check for a point:
     * - Not already fully served
     * - Has enough demand remaining
     * - Either manually assigned to this station, or spatially in its scope
     */
    function isEligible(p: Point): boolean {
      if (servedPointIds.has(p.id)) return false
      if (p.remainingCapacity <= MIN_PICKUP_AMOUNT) return false
      if (p.status === 'supplied') return false
      if (p.stationId && p.stationId !== station.id) return false
      if (!p.stationId && !isInStationScope(p)) return false
      return true
    }

    let truckGlobalOffset = 0

    // ---- Process each institution's trucks ----
    station.institutions.forEach((inst, instIdx) => {
      for (let t = 0; t < inst.trucks; t++) {
        const truckNum = truckGlobalOffset + t + 1

        // ── Per-truck tour state ──
        let remainingCap = TRUCK_CAPACITY
        let curLat = station.lat
        let curLng = station.lng
        const tourStops: TripStop[] = []
        const tourDeliveries: DeliveryDetail[] = []
        const tourPath: [number, number][] = [[station.lng, station.lat]]
        let tourDist = 0
        let stopCount = 0

        // ── Greedy Nearest-Neighbor Distribution Loop ──
        while (remainingCap > MIN_PICKUP_AMOUNT && stopCount < MAX_STOPS_PER_TOUR) {
          let bestPoint: Point | null = null
          let bestEffDist = Infinity

          // ── Priority 1: Hospitals (first institution trucks only, 2× proximity boost) ──
          if (instIdx === 0) {
            for (const p of hospitalPoints) {
              if (!isEligible(p)) continue
              if (p.reservedBy && p.reservedBy !== inst.id) continue
              // Multiply by 0.5 → hospitals appear "twice as close" for selection
              const effDist = haversine(curLat, curLng, p.lat, p.lng) * 0.5
              if (effDist < bestEffDist) {
                bestEffDist = effDist
                bestPoint = p
              }
            }
          }

          // ── Priority 2: Non-hospital bins (all institution trucks) ──
          for (const p of nonHospitalPoints) {
            if (!isEligible(p)) continue
            if (p.reservedBy && p.reservedBy !== inst.id) continue
            const effDist = haversine(curLat, curLng, p.lat, p.lng)
            if (effDist < bestEffDist) {
              bestEffDist = effDist
              bestPoint = p
            }
          }

          if (!bestPoint) break // No more eligible points reachable

          const pickup = Math.min(remainingCap, bestPoint.remainingCapacity)
          if (pickup <= 0) break

          // ── Build path segment: current position → this stop ──
          const seg = findPath(graph, exclusionZones, curLat, curLng, bestPoint.lat, bestPoint.lng)
          if (seg.path.length > 1) tourPath.push(...seg.path.slice(1) as [number, number][])
          tourDist += seg.dist

          // ── Update point state ──
          bestPoint.totalReceived += pickup
          bestPoint.remainingCapacity -= pickup
          remainingCap -= pickup
          bestPoint.visitedByTrucks.push(`truck_${truckNum}`)

          if (!bestPoint.stationId) bestPoint.stationId = station.id
          if (!bestPoint.reservedBy) {
            bestPoint.reservedBy = inst.id
            bestPoint.reservedAt = new Date().toISOString()
            bestPoint.reservationStatus = 'reserved'
          }

          // Planned, not collected: status stays as reported until field confirmation
          if (bestPoint.remainingCapacity <= MIN_PICKUP_AMOUNT) {
            servedPointIds.add(bestPoint.id)
          }

          station.usedCapacity += pickup
          station.remainingCapacity -= pickup

          tourStops.push({
            id: bestPoint.id,
            name: bestPoint.name,
            type: bestPoint.type,
            demand: pickup,
            status: bestPoint.status,
            lat: bestPoint.lat,
            lng: bestPoint.lng,
          })
          tourDeliveries.push({
            point: bestPoint,
            amount: pickup,
            isFull: bestPoint.remainingCapacity <= MIN_PICKUP_AMOUNT,
          })

          // ── Advance truck to this stop's coordinates ──
          curLat = bestPoint.lat
          curLng = bestPoint.lng
          stopCount++
        }

        // ── No work done for this truck — skip trip creation ──
        if (tourStops.length === 0) continue

        // ── Return path: last stop → station ──
        const returnSeg = findPath(graph, exclusionZones, curLat, curLng, station.lat, station.lng)
        if (returnSeg.path.length > 1) tourPath.push(...returnSeg.path.slice(1) as [number, number][])
        tourDist += returnSeg.dist

        const deliveredAmount = TRUCK_CAPACITY - remainingCap
        const hasHospitalStop = tourDeliveries.some((d) => d.point.type === 'hospital')

        const trip: MDCVRPTrip = {
          id: `trip_${Date.now()}_${colorIndex}`,
          name: `${station.name} — ${inst.name} — شاحنة ${truckNum} (${tourStops.length} نقطة)`,
          station: { id: station.id, name: station.name, lat: station.lat, lng: station.lng },
          institution: inst,
          truckNumber: truckNum,
          tripNumber: 1,
          stops: tourStops,
          deliveryDetails: tourDeliveries,
          path: tourPath,
          distance: tourDist,
          demand: deliveredAmount,
          truckCapacity: TRUCK_CAPACITY,
          // One palette color per route so neighbouring routes stay distinguishable
          color: COLORS.route[colorIndex % COLORS.route.length],
          date: new Date().toLocaleDateString('ar'),
          isHospitalTrip: hasHospitalStop,
          neighborhood: tourStops[0]?.name,
        }

        trips.push(trip)
        colorIndex++
      }

      truckGlobalOffset += inst.trucks
    })
  })

  // ── Identify unserved points & distribute NGO suggestions ──
  const activeNgoIds = Array.from(new Set(stations.flatMap((s) => s.institutions.map((i) => i.id))))
  let suggestionIndex = 0

  points.forEach((p) => {
    p.suggestedNgoId = null
    if (!servedPointIds.has(p.id) && p.remainingCapacity > MIN_PICKUP_AMOUNT && p.status !== 'supplied') {
      p.missedCount++
      if (activeNgoIds.length > 0) {
        p.suggestedNgoId = activeNgoIds[suggestionIndex % activeNgoIds.length]
        suggestionIndex++
      }
      unservedPoints.push(p)
    }
  })

  const fullyServed = points.filter((p) => p.remainingCapacity <= MIN_PICKUP_AMOUNT).length
  const partiallyServed = points.filter(
    (p) => p.totalReceived > 0 && p.remainingCapacity > MIN_PICKUP_AMOUNT
  ).length

  return {
    trips,
    unservedPoints,
    deficitReport: {
      unservedPoints,
      totalUnservedDemand: unservedPoints.reduce((sum, p) => sum + p.remainingCapacity, 0),
      totalUnservedPopulation: unservedPoints.reduce((sum, p) => sum + p.population, 0),
    },
    fullyServed,
    partiallyServed,
  }
}
