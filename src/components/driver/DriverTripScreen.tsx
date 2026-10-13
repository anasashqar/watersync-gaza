/**
 * WaterSync — Driver Trip Screen (mobile-first)
 * شاشة عمل السائق: خريطة المسار + المحطة التالية + تنفيذ التوزيع + محاكاة الرحلة
 * Stop ids are point ids, so each stop is bound to its live point status.
 * Navigation stays in-app: selecting a stop highlights the road leg leading to it.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Polyline, CircleMarker, Marker, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useMapStore } from '@/stores/useMapStore'
import { GAZA_BOUNDS } from '@/lib/constants/geography'
import type { GPSPosition } from '@/lib/native'
import type { Point, TripStop } from '@/types'
import {
  ArrowRight, RefreshCw, Route, Check, Maximize2, Crosshair, Play, Pause, X, PlayCircle,
} from 'lucide-react'
import {
  buildSimPlan, simStopState, legCoords, useTripSimulation, fmtDuration, fmtClock, type SimPlan,
} from './useTripSimulation'
import * as S from './driverStyles'

export interface DriverTripView {
  id: string
  name: string
  color: string
  /** Road geometry as [lng, lat] (routing engine order) */
  path: [number, number][]
  stops: TripStop[]
  demand: number
  distance: number
  truckNumber?: number
  station: { id: string; name: string; lat: number; lng: number } | null
}

type StopState = 'done' | 'active' | 'pending'
interface StopRowData { stop: TripStop; point: Point | undefined; index: number; state: StopState }

const LEG_COLOR = '#2563eb'

function liveState(point: Point | undefined): StopState {
  const s = point?.reservationStatus
  if (s === 'delivered' || s === 'verified') return 'done'
  if (s === 'in_transit') return 'active'
  return 'pending'
}

/* ═══════ Map icons ═══════ */
function stopIcon(n: number, color: string, state: StopState, emphasized: boolean) {
  const bg = state === 'done' ? '#94a3b8' : state === 'active' ? '#16a34a' : color
  const size = emphasized ? 28 : 22
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;border-radius:4px;background:${bg};color:#fff;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font:700 11px sans-serif;box-shadow:0 1px 3px rgba(0,0,0,.4)">${state === 'done' ? '&#10003;' : n}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

const stationIcon = L.divIcon({
  className: '',
  html: '<div style="width:20px;height:20px;border-radius:2px;background:#0f172a;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4)"></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

const truckIcon = L.divIcon({
  className: '',
  html: '<div style="width:32px;height:32px;border-radius:4px;background:#2563eb;border:2px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.4)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg></div>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
})

/* ═══════ Map viewport control ═══════ */
function Viewport({ fit, fitKey, follow }: { fit: [number, number][]; fitKey: string; follow: [number, number] | null }) {
  const map = useMap()
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      map.invalidateSize()
      if (fit.length > 0) map.fitBounds(L.latLngBounds(fit), { padding: [32, 32], maxZoom: 16 })
    })
    return () => cancelAnimationFrame(id)
  }, [map, fitKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (follow) map.panTo(follow, { animate: false })
  }, [map, follow])
  return null
}

/* ═══════ Trip map (shared by work & simulation modes) ═══════ */
function TripMap({ trip, plan, rows, nextIdx, leg, simPos, follow, gps, onSelectStop }: {
  trip: DriverTripView
  plan: SimPlan | null
  rows: StopRowData[]
  nextIdx: number
  leg: number | null
  simPos: { lat: number; lng: number; idx: number } | null
  follow: boolean
  gps: GPSPosition | null
  onSelectStop: (k: number) => void
}) {
  const baseMapSource = useMapStore((s) => s.baseMapSource)
  const road = plan?.coords ?? []
  const legLine = plan && leg !== null ? legCoords(plan, leg) : []

  const here: [number, number] | null = simPos ? [simPos.lat, simPos.lng] : null
  const travelled = here && simPos ? [...road.slice(0, simPos.idx + 1), here] : []
  const remaining = here && simPos ? [here, ...road.slice(simPos.idx + 1)] : road

  const fit: [number, number][] = legLine.length > 1
    ? legLine
    : [...road, ...trip.stops.map((s) => [s.lat, s.lng] as [number, number])]
  const fitKey = `${trip.id}|${leg ?? 'all'}|${simPos ? 'sim' : 'work'}`

  return (
    <MapContainer
      center={GAZA_BOUNDS.center as [number, number]}
      zoom={12} minZoom={10} maxZoom={17}
      zoomControl={false} attributionControl={false}
      style={{ width: '100%', height: '100%' }}
    >
      <TileLayer
        url={baseMapSource === 'offline'
          ? '/tiles/osm/{z}/{x}/{y}.webp'
          : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'}
        errorTileUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={17}
      />
      <Viewport fit={fit} fitKey={fitKey} follow={follow && here ? here : null} />

      {travelled.length > 1 && <Polyline positions={travelled} pathOptions={{ color: '#94a3b8', weight: 5, opacity: 0.9 }} />}
      {remaining.length > 1 && (
        <Polyline positions={remaining} pathOptions={{ color: trip.color, weight: 5, opacity: leg !== null ? 0.35 : 0.85 }} />
      )}
      {legLine.length > 1 && (
        <>
          <Polyline positions={legLine} pathOptions={{ color: '#fff', weight: 10, opacity: 0.9 }} />
          <Polyline positions={legLine} pathOptions={{ color: LEG_COLOR, weight: 6, opacity: 1 }} />
        </>
      )}

      {trip.station && <Marker position={[trip.station.lat, trip.station.lng]} icon={stationIcon} />}
      {rows.map((r, i) => (
        <Marker
          key={r.stop.id || r.index}
          position={[r.stop.lat, r.stop.lng]}
          icon={stopIcon(r.index, trip.color, r.state, i === (leg ?? nextIdx))}
          eventHandlers={{ click: () => onSelectStop(i) }}
        />
      ))}
      {here && <Marker position={here} icon={truckIcon} zIndexOffset={1000} />}
      {!here && gps && (
        <CircleMarker center={[gps.lat, gps.lng]} radius={7}
          pathOptions={{ color: '#fff', weight: 3, fillColor: LEG_COLOR, fillOpacity: 1 }} />
      )}
    </MapContainer>
  )
}

/* ═══════ Screen ═══════ */
export function DriverTripScreen({ trips, points, gps, loading, onRefresh, onClose, onStart, onArrived }: {
  trips: DriverTripView[]
  points: Point[]
  gps: GPSPosition | null
  loading: boolean
  onRefresh: () => void
  onClose: () => void
  onStart: (pointId: string) => void
  onArrived: (point: Point) => void
}) {
  const [selectedId, setSelectedId] = useState<string | null>(trips[0]?.id ?? null)
  const [leg, setLeg] = useState<number | null>(null)
  const [follow, setFollow] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const trip = useMemo(() => trips.find((t) => t.id === selectedId) ?? trips[0] ?? null, [trips, selectedId])

  const pointById = useMemo(() => new Map(points.map((p) => [p.id, p])), [points])
  const liveDone = (t: DriverTripView) => t.stops.filter((s) => liveState(pointById.get(s.id)) === 'done').length

  const plan = useMemo(() => trip ? buildSimPlan(trip.path, trip.stops, trip.station) : null, [trip])
  const sim = useTripSimulation(plan)
  const simOn = sim.active && !!plan

  const rows: StopRowData[] = useMemo(() => (trip?.stops ?? []).map((stop, i) => {
    const point = pointById.get(stop.id)
    const state: StopState = simOn ? simStopState(plan!, i, sim.time) : liveState(point)
    return { stop, point, index: i + 1, state }
  }), [trip, pointById, simOn, plan, sim.time])
  const nextIdx = rows.findIndex((r) => r.state !== 'done')
  const doneCount = rows.filter((r) => r.state === 'done').length

  // Reset when switching trucks
  useEffect(() => { setLeg(null); sim.stop() }, [trip?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const showLeg = (k: number) => {
    setLeg(k)
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const startSim = () => { setLeg(null); setFollow(false); sim.start() }

  return (
    <div style={{ ...S.screen, zIndex: 3000 }}>
      {/* ── Header ── */}
      <div style={S.header}>
        <button onClick={simOn ? sim.stop : onClose} aria-label="رجوع" style={S.iconBtn}><ArrowRight size={20} /></button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={S.title}>{simOn ? 'محاكاة' : 'رحلتي'}</div>
          {trip?.station && <div style={{ ...S.caption, ...S.ellipsis }}>{trip.station.name}</div>}
        </div>
        {!simOn && plan && (
          <button onClick={startSim} style={{ ...S.outlineBtn, height: 40, fontSize: '0.8rem', padding: '0 10px' }}>
            <PlayCircle size={16} /> محاكاة
          </button>
        )}
        {!simOn && (
          <button onClick={onRefresh} aria-label="تحديث" style={S.iconBtn} disabled={loading}>
            <RefreshCw size={18} style={loading ? { animation: 'spin 1s linear infinite' } : undefined} />
          </button>
        )}
      </div>

      {!trip ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 6 }}>
          <Route size={36} color="var(--text-muted)" style={{ opacity: 0.5 }} />
          <div style={S.title}>لا توجد رحلة</div>
        </div>
      ) : (
        <>
          {/* ── Truck tabs ── */}
          {trips.length > 1 && (
            <div style={{
              display: 'flex', overflowX: 'auto', flexShrink: 0, scrollbarWidth: 'none',
              background: 'var(--bg-card)', borderBottom: '1px solid var(--glass-border)',
            }}>
              {trips.map((t, i) => {
                const active = t.id === trip.id
                return (
                  <button key={t.id} onClick={() => setSelectedId(t.id)} style={{
                    flexShrink: 0, height: 44, padding: '0 14px',
                    background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                    borderBottom: `2px solid ${active ? 'var(--primary)' : 'transparent'}`,
                    color: active ? 'var(--text)' : 'var(--text-muted)',
                    fontSize: '0.82rem', fontWeight: active ? 800 : 600,
                    display: 'flex', alignItems: 'center', gap: 6,
                  }}>
                    شاحنة {t.truckNumber ?? i + 1}
                    <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)' }}>{liveDone(t)}/{t.stops.length}</span>
                  </button>
                )
              })}
            </div>
          )}

          {simOn && plan ? (
            /* ══════ Simulation mode: full-size map ══════ */
            <>
              <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
                <TripMap
                  trip={trip} plan={plan} rows={rows} nextIdx={nextIdx} leg={null}
                  simPos={sim.position} follow={follow} gps={null} onSelectStop={() => {}}
                />
                <SimStatus trip={trip} plan={plan} rows={rows} time={sim.time} doneCount={doneCount} />
                <button
                  onClick={() => setFollow((f) => !f)}
                  aria-label={follow ? 'عرض المسار كاملاً' : 'تتبع الشاحنة'}
                  style={{ ...S.iconBtn, position: 'absolute', bottom: 12, left: 12, zIndex: 500, background: 'var(--bg-card)' }}
                >
                  {follow ? <Maximize2 size={18} /> : <Crosshair size={18} />}
                </button>
              </div>
              <SimControls
                time={sim.time} total={plan.total} playing={sim.playing} speed={sim.speed}
                onSeek={sim.seek} onToggle={sim.toggle} onSpeed={sim.cycleSpeed} onExit={sim.stop}
              />
            </>
          ) : (
            /* ══════ Work mode ══════ */
            <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '12px 12px calc(20px + env(safe-area-inset-bottom))' }}>
              <div style={{ ...S.content, display: 'flex', flexDirection: 'column', gap: 12 }}>

                {/* Map + figures */}
                <div style={{ ...S.panel, overflow: 'hidden' }}>
                  <div style={{ height: 'clamp(200px, 34dvh, 300px)', position: 'relative' }}>
                    <TripMap
                      trip={trip} plan={plan} rows={rows} nextIdx={nextIdx} leg={leg}
                      simPos={null} follow={false} gps={gps} onSelectStop={showLeg}
                    />
                    {leg !== null && (
                      <button
                        onClick={() => setLeg(null)}
                        style={{ ...S.outlineBtn, position: 'absolute', top: 8, left: 8, zIndex: 500, height: 34, fontSize: '0.75rem', padding: '0 10px', background: 'var(--bg-card)' }}
                      >
                        <Maximize2 size={14} /> الكل
                      </button>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderTop: '1px solid var(--glass-border)' }}>
                    <Figure value={`${doneCount}/${rows.length}`} label="محطات" first />
                    <Figure value={S.fmt(trip.distance)} label="كم" />
                    <Figure value={S.fmt(trip.demand)} label="لتر" />
                    <Figure value={plan ? fmtDuration(plan.total) : '—'} label="المدة" />
                  </div>
                </div>

                {/* Stops */}
                <div style={{ ...S.panel, overflow: 'hidden' }}>
                  {trip.station && <EndpointRow caption="الانطلاق" title={trip.station.name} />}
                  {rows.map((r, i) => (
                    <StopRow
                      key={r.stop.id || r.index}
                      row={r}
                      isNext={i === nextIdx}
                      isShown={i === leg}
                      onShowLeg={() => showLeg(i)}
                      onStart={onStart}
                      onArrived={onArrived}
                    />
                  ))}
                  {trip.station && <EndpointRow caption="العودة" title={trip.station.name} />}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/* ═══════ Stop row (next stop expands with actions) ═══════ */
function StopRow({ row, isNext, isShown, onShowLeg, onStart, onArrived }: {
  row: StopRowData; isNext: boolean; isShown: boolean
  onShowLeg: () => void; onStart: (id: string) => void; onArrived: (p: Point) => void
}) {
  const { stop, point, index, state } = row
  const done = state === 'done'
  const active = state === 'active'
  const accent = active ? 'var(--success)' : isNext ? 'var(--primary)' : 'transparent'

  return (
    <div style={{
      borderTop: '1px solid var(--glass-border)',
      borderInlineStart: `3px solid ${accent}`,
      background: isShown ? 'var(--primary-soft)' : undefined,
      padding: '10px 12px', opacity: done ? 0.55 : 1,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{
          width: 24, height: 24, borderRadius: S.R, flexShrink: 0,
          border: `1px solid ${done ? 'var(--success)' : 'var(--glass-border)'}`,
          color: done ? 'var(--success)' : 'var(--text)',
          fontSize: '0.75rem', fontWeight: 800,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {done ? <Check size={14} /> : index}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          {(isNext || active) && (
            <div style={{ fontSize: '0.68rem', fontWeight: 800, color: active ? 'var(--success)' : 'var(--primary)' }}>
              {active ? 'قيد التوزيع' : 'التالية'}
            </div>
          )}
          <div style={{ fontSize: '0.88rem', fontWeight: 700, ...(isNext ? {} : S.ellipsis) }}>{stop.name}</div>
          <div style={{ ...S.caption, marginTop: 1 }}>{done ? 'تم التوزيع' : `${S.fmt(stop.demand || 0)} لتر`}</div>
        </div>
        {!isNext && !done && (
          <button onClick={onShowLeg} aria-label="المسار" style={{ ...S.iconBtn, width: 36, height: 36 }}>
            <Route size={16} />
          </button>
        )}
      </div>

      {isNext && (
        <div style={{ display: 'grid', gridTemplateColumns: point ? '1fr 1.5fr' : '1fr', gap: 8, marginTop: 10 }}>
          <button onClick={onShowLeg} style={S.outlineBtn}><Route size={16} /> المسار</button>
          {point && !active && <button onClick={() => onStart(point.id)} style={S.primaryBtn}>بدء</button>}
          {point && active && <button onClick={() => onArrived(point)} style={S.successBtn}><Check size={16} /> تأكيد التسليم</button>}
        </div>
      )}
    </div>
  )
}

function EndpointRow({ caption, title }: { caption: string; title: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: 'var(--bg-elevated)', borderTop: '1px solid var(--glass-border)' }}>
      <span style={{ width: 24, height: 24, borderRadius: 'var(--radius-xs)', background: '#0f172a', flexShrink: 0 }} />
      <div style={{ minWidth: 0 }}>
        <div style={S.caption}>{caption}</div>
        <div style={{ fontSize: '0.82rem', fontWeight: 700, ...S.ellipsis }}>{title}</div>
      </div>
    </div>
  )
}

function Figure({ value, label, first }: { value: string; label: string; first?: boolean }) {
  return (
    <div style={{ textAlign: 'center', padding: '8px 2px', borderInlineStart: first ? undefined : '1px solid var(--glass-border)' }}>
      <div style={{ fontSize: '0.95rem', fontWeight: 800, whiteSpace: 'nowrap' }}>{value}</div>
      <div style={S.caption}>{label}</div>
    </div>
  )
}

/* ═══════ Simulation: status strip over the map ═══════ */
function SimStatus({ trip, plan, rows, time, doneCount }: {
  trip: DriverTripView; plan: SimPlan; rows: StopRowData[]; time: number; doneCount: number
}) {
  const activeIdx = rows.findIndex((r) => r.state === 'active')
  const nextIdx = rows.findIndex((r) => r.state === 'pending')
  let head: string, body: string
  if (time >= plan.total) {
    head = 'اكتملت الرحلة'; body = trip.station?.name ?? ''
  } else if (activeIdx >= 0) {
    head = `توزيع — المحطة ${activeIdx + 1}`; body = rows[activeIdx].stop.name
  } else if (nextIdx >= 0) {
    head = `إلى المحطة ${nextIdx + 1} · ${fmtDuration(Math.max(0, plan.arrive[nextIdx] - time))}`; body = rows[nextIdx].stop.name
  } else {
    head = 'العودة للمحطة'; body = trip.station?.name ?? ''
  }
  return (
    <div style={{
      ...S.panel, position: 'absolute', top: 8, insetInline: 8, zIndex: 500,
      padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 12,
      boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '0.7rem', fontWeight: 800, color: activeIdx >= 0 ? 'var(--success)' : 'var(--primary)' }}>{head}</div>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, ...S.ellipsis }}>{body}</div>
      </div>
      <div style={{ textAlign: 'center', flexShrink: 0 }}>
        <div style={{ fontSize: '0.95rem', fontWeight: 800 }}>{doneCount}/{rows.length}</div>
        <div style={S.caption}>محطات</div>
      </div>
    </div>
  )
}

/* ═══════ Simulation: playback controls ═══════ */
function SimControls({ time, total, playing, speed, onSeek, onToggle, onSpeed, onExit }: {
  time: number; total: number; playing: boolean; speed: number
  onSeek: (t: number) => void; onToggle: () => void; onSpeed: () => void; onExit: () => void
}) {
  return (
    <div style={{
      flexShrink: 0, background: 'var(--bg-card)', borderTop: '1px solid var(--glass-border)',
      padding: '8px 12px calc(10px + env(safe-area-inset-bottom))',
    }}>
      <div style={S.content}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, direction: 'ltr' }}>
          <span style={{ ...S.caption, minWidth: 40 }}>{fmtClock(time)}</span>
          <input
            type="range" min={0} max={total} step={1} value={time}
            onChange={(e) => onSeek(+e.target.value)}
            aria-label="زمن المحاكاة"
            style={{ flex: 1, accentColor: 'var(--primary)', margin: 0 }}
          />
          <span style={{ ...S.caption, minWidth: 40, textAlign: 'end' }}>{fmtClock(total)}</span>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <button onClick={onExit} aria-label="إنهاء المحاكاة" style={S.iconBtn}><X size={18} /></button>
          <button onClick={onToggle} style={{ ...S.primaryBtn, flex: 1 }}>
            {playing ? <><Pause size={16} /> إيقاف</> : <><Play size={16} /> تشغيل</>}
          </button>
          <button onClick={onSpeed} aria-label="السرعة" style={{ ...S.iconBtn, width: 56, fontFamily: 'inherit', fontWeight: 800, fontSize: '0.8rem' }}>
            <bdi>{speed}x</bdi>
          </button>
        </div>
      </div>
    </div>
  )
}
