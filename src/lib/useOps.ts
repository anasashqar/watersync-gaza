/**
 * WaterSync — Live operational state for the app shell
 * يجمع المقاييس الموحدة مع نطاق المستخدم (المؤسسة ترى مواقعها فقط).
 */
import { useMemo } from 'react'
import { useDataStore } from '@/stores/useDataStore'
import { useAuthStore } from '@/stores/useAuthStore'
import {
  aggregateInstitutions, deliveredLiters, deliveriesSince, institutionSites, interventionQueue,
  siteProgress, sum, type AggregatedInstitution, type SiteProgress,
} from '@/lib/metrics'

export interface OpsState {
  /** Sites in the user's scope */
  sites: SiteProgress[]
  /** Open sites ordered for intervention */
  queue: SiteProgress[]
  institutions: AggregatedInstitution[]
  estimated: number
  delivered: number
  remaining: number
  deliveredToday: number
  critical: number
  unassigned: number
  trucks: number
}

export function useOps(): OpsState {
  const stations = useDataStore((s) => s.stations)
  const points = useDataStore((s) => s.points)
  const deliveries = useDataStore((s) => s.deliveries)
  const registered = useDataStore((s) => s.institutions)
  const role = useAuthStore((s) => s.role)
  const institutionId = useAuthStore((s) => s.institutionId)

  return useMemo(() => {
    const institutions = aggregateInstitutions(stations, registered)
    const scopeInst = role === 'admin' ? null : institutions.find((i) => i.id === institutionId) ?? null
    const all = siteProgress(points, deliveries)
    const sites = scopeInst ? institutionSites(all, scopeInst) : all
    const scopedDeliveries = scopeInst ? deliveries.filter((d) => d.institutionId === scopeInst.id) : deliveries
    const queue = interventionQueue(sites)

    return {
      sites,
      queue,
      institutions,
      estimated: sum(sites, (s) => s.estimated),
      delivered: sum(sites, (s) => s.delivered),
      remaining: sum(sites, (s) => s.remaining),
      deliveredToday: deliveredLiters(deliveriesSince(scopedDeliveries, 1)),
      critical: queue.filter((s) => s.point.status === 'critical').length,
      unassigned: queue.filter((s) => !s.point.reservedBy).length,
      trucks: scopeInst ? scopeInst.totalTrucks : sum(institutions, (i) => i.totalTrucks),
    }
  }, [stations, points, deliveries, registered, role, institutionId])
}
