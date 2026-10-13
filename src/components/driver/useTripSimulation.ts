/**
 * WaterSync — Driver trip simulation (preview only, never writes data)
 * يحاكي سير الشاحنة على المسار مع توقف للتوزيع عند كل محطة
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { TripStop } from '@/types'

const DRIVE_SPEED_MPS = 25 / 3.6 // urban truck speed, 25 km/h
const DWELL_SEC = 180 // collection time per stop
export const SIM_SPEEDS = [30, 60, 120, 300] as const
const TICK_MS = 100

interface Keyframe { t: number; lat: number; lng: number; idx: number }

export interface SimPlan {
  coords: [number, number][] // [lat, lng]
  keyframes: Keyframe[]
  /** Path index each stop is snapped to (trip order) */
  stopAt: number[]
  arrive: number[] // per stop, seconds
  leave: number[]
  total: number
}

export type SimStopState = 'done' | 'active' | 'pending'

function meters(a: [number, number], b: [number, number]) {
  const dy = (b[0] - a[0]) * 111320
  const dx = (b[1] - a[1]) * 111320 * Math.cos((a[0] * Math.PI) / 180)
  return Math.hypot(dx, dy)
}

/** Builds a timed plan: drive along the path, dwell at each stop (in trip order). */
export function buildSimPlan(
  path: [number, number][], // [lng, lat] as produced by the routing engine
  stops: TripStop[],
  station: { lat: number; lng: number } | null,
): SimPlan | null {
  let coords: [number, number][] = path.map(([lng, lat]) => [lat, lng])
  if (coords.length < 2) {
    // No road geometry — fall back to straight legs station → stops → station
    coords = stops.map((s) => [s.lat, s.lng])
    if (station) coords = [[station.lat, station.lng], ...coords, [station.lat, station.lng]]
  }
  if (coords.length < 2) return null

  // Snap each stop to the nearest path node, moving forward only
  const stopAt: number[] = []
  let from = 0
  for (const s of stops) {
    let best = from, bestD = Infinity
    for (let j = from; j < coords.length; j++) {
      const d = meters(coords[j], [s.lat, s.lng])
      if (d < bestD) { bestD = d; best = j }
    }
    stopAt.push(best)
    from = best
  }

  const keyframes: Keyframe[] = []
  const arrive: number[] = new Array(stops.length).fill(0)
  const leave: number[] = new Array(stops.length).fill(0)
  let t = 0
  for (let i = 0; i < coords.length; i++) {
    if (i > 0) t += meters(coords[i - 1], coords[i]) / DRIVE_SPEED_MPS
    keyframes.push({ t, lat: coords[i][0], lng: coords[i][1], idx: i })
    stopAt.forEach((at, k) => {
      if (at !== i) return
      arrive[k] = t
      t += DWELL_SEC
      leave[k] = t
      keyframes.push({ t, lat: coords[i][0], lng: coords[i][1], idx: i })
    })
  }
  return { coords, keyframes, stopAt, arrive, leave, total: t }
}

/** Interpolated truck position and the path index it has passed. */
export function positionAt(plan: SimPlan, time: number): { lat: number; lng: number; idx: number } {
  const kf = plan.keyframes
  if (time <= 0) return kf[0]
  if (time >= plan.total) return kf[kf.length - 1]
  let lo = 0, hi = kf.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (kf[mid].t <= time) lo = mid; else hi = mid
  }
  const a = kf[lo], b = kf[hi]
  const f = b.t === a.t ? 1 : (time - a.t) / (b.t - a.t)
  return { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f, idx: a.idx }
}

export function simStopState(plan: SimPlan, k: number, time: number): SimStopState {
  if (time >= plan.leave[k]) return 'done'
  if (time >= plan.arrive[k]) return 'active'
  return 'pending'
}

/** Road segment driven to reach stop k (from the previous stop or the station). */
export function legCoords(plan: SimPlan, k: number): [number, number][] {
  const from = k === 0 ? 0 : plan.stopAt[k - 1]
  return plan.coords.slice(from, plan.stopAt[k] + 1)
}

/** Playback controller for a plan. */
export function useTripSimulation(plan: SimPlan | null) {
  const [active, setActive] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [speed, setSpeed] = useState<number>(SIM_SPEEDS[1])
  const last = useRef(0)

  useEffect(() => {
    if (!active || !playing || !plan) return
    last.current = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const dt = (now - last.current) / 1000
      last.current = now
      setTime((t) => {
        const next = t + dt * speed
        if (next >= plan.total) { setPlaying(false); return plan.total }
        return next
      })
    }, TICK_MS)
    return () => clearInterval(id)
  }, [active, playing, speed, plan])

  const position = useMemo(() => (plan && active ? positionAt(plan, time) : null), [plan, active, time])

  return {
    active, playing, time, speed, position,
    start: () => { setTime(0); setActive(true); setPlaying(true) },
    stop: () => { setActive(false); setPlaying(false); setTime(0) },
    toggle: () => setPlaying((p) => {
      if (!p && plan && time >= plan.total) setTime(0)
      return !p
    }),
    seek: (t: number) => setTime(t),
    cycleSpeed: () => setSpeed((s) => SIM_SPEEDS[(SIM_SPEEDS.indexOf(s as typeof SIM_SPEEDS[number]) + 1) % SIM_SPEEDS.length]),
  }
}

/** Seconds → "34 د" or "1:05 س" */
export function fmtDuration(sec: number) {
  const m = Math.round(sec / 60)
  if (m < 60) return `${m} د`
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} س`
}

/** Seconds → clock "mm:ss" / "h:mm:ss" */
export function fmtClock(sec: number) {
  const s = Math.floor(sec)
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60
  const p = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${p(m)}:${p(ss)}` : `${p(m)}:${p(ss)}`
}
