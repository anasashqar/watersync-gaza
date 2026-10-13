/**
 * WaterSync — Routes Layer
 * طبقة مسارات الرحلات
 */
import React from 'react'
import { Polyline, Tooltip } from 'react-leaflet'
import { useDataStore } from '@/stores/useDataStore'
import { useMapStore } from '@/stores/useMapStore'
import { useSimulationStore } from '@/stores/useSimulationStore'
import { COLORS } from '@/lib/constants/colors'

export function RoutesLayer() {
  const allTrips = useDataStore((s) => s.trips)
  const visible = useMapStore((s) => s.layerVisibility.routes)
  const simTripId = useSimulationStore((s) => s.activeTripId)
  const weight = useMapStore((s) => s.routeWeight)
  const activeNGOFilter = useDataStore((s) => s.activeNGOFilter)

  if (!visible || allTrips.length === 0) return null

  // In NGO view: only show this institution's routes, hide others
  const trips = activeNGOFilter
    ? allTrips.filter((t: any) => t.institution?.id === activeNGOFilter)
    : allTrips

  if (trips.length === 0) return null

  return (
    <>
      {trips.map((tripData) => {
        const trip = tripData as any; // Cast to access MDCVRPTrip fields
        if (!trip.path || trip.path.length === 0) return null

        // Path is stored as [lng, lat] pairs — convert to [lat, lng] for Leaflet
        const positions = trip.path.map((coord: any) => [coord[1], coord[0]] as [number, number])
        
        const routeColor = trip.color || COLORS.route[0]
        // While a route is being simulated, the others step back
        const dimmed = simTripId !== null && simTripId !== trip.id

        return (
          <React.Fragment key={trip.id}>
            <Polyline
              positions={positions}
              pathOptions={{
                color: routeColor,
                weight,
                opacity: dimmed ? 0.2 : 1,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            >
              <Tooltip sticky direction="top" className="route-tooltip-custom">
                <div style={{ direction: 'rtl', textAlign: 'right', fontFamily: 'var(--font-sans)' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.85rem', color: routeColor, marginBottom: 4 }}>
                    {trip.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-main)' }}>
                    <b>المؤسسة:</b> {trip.institution?.name || 'غير محدد'}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <b>الرحلة:</b> #{trip.tripNumber} · <b>الشاحنة:</b> #{trip.truckNumber}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <b>الحمولة:</b> {(trip.demand || 0).toLocaleString()} لتر
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <b>المسافة:</b> {(trip.distance || 0).toFixed(1)} كم
                  </div>
                </div>
              </Tooltip>
            </Polyline>
          </React.Fragment>
        )
      })}
    </>
  )
}
