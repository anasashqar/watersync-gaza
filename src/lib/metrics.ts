/**
 * WaterSync — Unified operational metrics
 * مصدر واحد لكل الأرقام المعروضة (لوحة التحكم، التقارير، الشريط الجانبي).
 *
 * Volume definitions (liters):
 *  - estimated: قدّرها المُبلِّغ للموقع (point.demand، "الكمية" في المحرر)
 *  - planned:   مجدولة في المسارات الحالية (trip.demand) — خطة وليست إنجازًا
 *  - delivered: مؤكدة ميدانيًا من سجلات التسليم (deliveries غير الملغاة)
 *  - remaining: estimated − delivered لكل موقع (لا تقل عن صفر)
 *
 * point.totalReceived / point.status='supplied' are written by the route
 * solver at planning time, so they are never used as "delivered" here.
 */
import type { Station, Point, Trip, DeliveryRecord, Institution } from '@/types'

// ─── Primitives ───

export const sum = <T,>(list: T[], f: (x: T) => number) => list.reduce((s, x) => s + (f(x) || 0), 0)

/** Ratio in [0, 1]; 0 when the total is empty */
export const ratio = (part: number, total: number) => (total > 0 ? Math.min(1, part / total) : 0)

export const fmtNum = (n: number) => new Intl.NumberFormat('en-US').format(Math.round(n || 0))

/** Compact volume for KPIs: liters below 1,000, cubic meters above — returns value + unit */
export function fmtVolume(liters: number): { value: string; unit: string } {
  const l = liters || 0
  if (l < 1000) return { value: fmtNum(l), unit: 'لتر' }
  const m3 = l / 1000
  return { value: m3 < 100 ? (Math.round(m3 * 10) / 10).toLocaleString('en-US') : fmtNum(m3), unit: 'م³' }
}

/** "42%" or "—" when there is nothing to measure. Wrapped in LTR isolates so it reads "42%" inside Arabic text */
export const fmtPct = (part: number, total: number) =>
  total > 0 ? `\u2066${Math.round((part / total) * 100)}%\u2069` : '—'

// ─── Field records ───

export const validDeliveries = (list: DeliveryRecord[]) => list.filter((d) => d.status !== 'cancelled')

/** Receiver-confirmed liters take precedence over the driver's estimate */
export const deliveryLiters = (d: DeliveryRecord) => d.receipt?.confirmedLiters ?? d.liters

export const deliveredLiters = (list: DeliveryRecord[]) => sum(validDeliveries(list), deliveryLiters)

/** Deliveries created on or after the start of the day `days - 1` days ago; 0 = all */
export function deliveriesSince(list: DeliveryRecord[], days: number): DeliveryRecord[] {
  if (!days) return list
  const from = new Date()
  from.setHours(0, 0, 0, 0)
  from.setDate(from.getDate() - (days - 1))
  return list.filter((d) => new Date(d.createdAt) >= from)
}

// ─── Per-site progress ───

export interface SiteProgress {
  point: Point
  estimated: number
  delivered: number
  remaining: number
  /** Field-confirmed: delivered covers the estimate */
  served: boolean
  /** Days since last field delivery (or since never → null) */
  waitingDays: number | null
}

export function siteProgress(points: Point[], deliveries: DeliveryRecord[]): SiteProgress[] {
  const byPoint = new Map<string, number>()
  const lastByPoint = new Map<string, string>()
  for (const d of validDeliveries(deliveries)) {
    byPoint.set(d.pointId, (byPoint.get(d.pointId) ?? 0) + deliveryLiters(d))
    const prev = lastByPoint.get(d.pointId)
    if (!prev || d.createdAt > prev) lastByPoint.set(d.pointId, d.createdAt)
  }
  const now = Date.now()
  return points.map((point) => {
    const estimated = point.demand || 0
    const delivered = byPoint.get(point.id) ?? 0
    const remaining = Math.max(0, estimated - delivered)
    const last = lastByPoint.get(point.id) ?? point.lastSupply ?? null
    return {
      point,
      estimated,
      delivered,
      remaining,
      served: estimated > 0 ? remaining === 0 : delivered > 0,
      waitingDays: last ? Math.floor((now - new Date(last).getTime()) / 86_400_000) : null,
    }
  })
}

/** Open sites ordered for intervention: critical first, then longest wait, then most liters */
export function interventionQueue(progress: SiteProgress[]): SiteProgress[] {
  const rank = (s: SiteProgress) => (s.point.status === 'critical' ? 0 : s.point.status === 'warning' ? 1 : 2)
  return progress
    .filter((s) => !s.served && s.remaining > 0)
    .sort((a, b) =>
      rank(a) - rank(b) ||
      (b.waitingDays ?? Infinity) - (a.waitingDays ?? Infinity) ||
      b.remaining - a.remaining)
}

// ─── Institutions (contracts are the source of truth; station links fill gaps) ───

export interface AggregatedInstitution {
  id: string
  name: string
  totalTrucks: number
  stationIds: string[]
}

export function aggregateInstitutions(stations: Station[], registered: Institution[]): AggregatedInstitution[] {
  const map = new Map<string, AggregatedInstitution>()
  for (const inst of registered) {
    const contracts = inst.contracts ?? inst.stationIds.map((stationId) => ({ stationId, trucks: inst.trucks }))
    map.set(inst.id, {
      id: inst.id,
      name: inst.name,
      totalTrucks: sum(contracts, (c) => c.trucks),
      stationIds: contracts.map((c) => c.stationId),
    })
  }
  for (const st of stations) {
    for (const inst of st.institutions) {
      const existing = map.get(inst.id)
      if (existing) {
        if (!existing.stationIds.includes(st.id)) {
          existing.stationIds.push(st.id)
          existing.totalTrucks += inst.trucks
        }
      } else {
        map.set(inst.id, { id: inst.id, name: inst.name, totalTrucks: inst.trucks, stationIds: [st.id] })
      }
    }
  }
  return Array.from(map.values())
}

/** Sites an institution is responsible for: reserved by it, or unreserved at its contracted stations */
export const institutionSites = (list: SiteProgress[], inst: AggregatedInstitution): SiteProgress[] =>
  list.filter(({ point: p }) =>
    p.reservedBy === inst.id || (!p.reservedBy && inst.stationIds.includes(p.stationId ?? '')))

// ─── Stations ───

export interface StationLoad {
  station: Station
  /** Liters scheduled into this station by the current routes */
  planned: number
  /** Field-confirmed liters received today */
  receivedToday: number
  /** receivedToday / dailyCapacity in [0, 1] */
  load: number
}

export function stationLoads(stations: Station[], deliveries: DeliveryRecord[]): StationLoad[] {
  const today = validDeliveries(deliveriesSince(deliveries, 1))
  return stations.map((station) => {
    const receivedToday = sum(today.filter((d) => d.stationId === station.id), deliveryLiters)
    return {
      station,
      planned: station.usedCapacity || 0,
      receivedToday,
      load: ratio(receivedToday, station.dailyCapacity),
    }
  })
}

// ─── Governorates ───

export interface GovernorateRow {
  governorate: string
  sites: number
  critical: number
  estimated: number
  delivered: number
  remaining: number
}

export function byGovernorate(progress: SiteProgress[]): GovernorateRow[] {
  const m = new Map<string, GovernorateRow>()
  for (const s of progress) {
    const g = s.point.governorate || '—'
    const row = m.get(g) ?? { governorate: g, sites: 0, critical: 0, estimated: 0, delivered: 0, remaining: 0 }
    row.sites++
    if (!s.served && s.point.status === 'critical') row.critical++
    row.estimated += s.estimated
    row.delivered += s.delivered
    row.remaining += s.remaining
    m.set(g, row)
  }
  return [...m.values()].sort((a, b) => b.remaining - a.remaining)
}

// ─── Overview ───

export interface OpsMetrics {
  sites: { total: number; critical: number; warning: number; served: number; unassigned: number }
  liters: { estimated: number; planned: number; delivered: number; remaining: number; progress: number }
  capacity: { daily: number; receivedToday: number }
  fleet: { trucks: number; institutions: number }
  routes: { count: number; distanceKm: number }
  records: { count: number; pendingSync: number }
}

export interface MetricsInput {
  stations: Station[]
  points: Point[]
  trips: Trip[]
  deliveries: DeliveryRecord[]
  institutions: Institution[]
}

export function computeMetrics({ stations, points, trips, deliveries, institutions }: MetricsInput): OpsMetrics {
  const progress = siteProgress(points, deliveries)
  const open = progress.filter((s) => !s.served)
  const estimated = sum(progress, (s) => s.estimated)
  const delivered = sum(progress, (s) => s.delivered)
  const insts = aggregateInstitutions(stations, institutions)
  const valid = validDeliveries(deliveries)

  return {
    sites: {
      total: points.length,
      critical: open.filter((s) => s.point.status === 'critical').length,
      warning: open.filter((s) => s.point.status === 'warning').length,
      served: progress.length - open.length,
      unassigned: open.filter((s) => !s.point.reservedBy).length,
    },
    liters: {
      estimated,
      planned: sum(trips, (t) => t.demand),
      delivered,
      remaining: sum(progress, (s) => s.remaining),
      progress: ratio(delivered, estimated),
    },
    capacity: {
      daily: sum(stations, (s) => s.dailyCapacity),
      receivedToday: sum(stationLoads(stations, deliveries), (l) => l.receivedToday),
    },
    fleet: {
      trucks: sum(insts, (i) => i.totalTrucks),
      institutions: insts.length,
    },
    routes: {
      count: trips.length,
      distanceKm: sum(trips, (t) => t.distance) / 1000,
    },
    records: {
      count: valid.length,
      pendingSync: deliveries.filter((d) => d.pendingSync).length,
    },
  }
}
