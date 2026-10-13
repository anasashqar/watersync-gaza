/**
 * WaterSync — Inline route simulation controls
 * شريط محاكاة مختصر داخل صف المسار: تشغيل، تقدم، زمن، سرعة، إيقاف
 */
import { Play, Pause, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSimulationStore } from '@/stores/useSimulationStore'

const SPEEDS = [5, 10, 20, 40]

/** Renders only while `tripId` is the simulated trip */
export function SimulationControls({ tripId, color }: { tripId: string; color: string }) {
  const active = useSimulationStore((s) => s.activeTripId === tripId)
  return active ? <ActiveControls color={color} /> : null
}

/** Mounted only for the simulated row, so only it subscribes to per-frame time */
function ActiveControls({ color }: { color: string }) {
  const isPlaying = useSimulationStore((s) => s.isPlaying)
  const speed = useSimulationStore((s) => s.playbackSpeed)
  const maxTime = useSimulationStore((s) => s.activeRoute.at(-1)?.timeOffset ?? 0)
  const { togglePlay, stopSimulation, setTime, setSpeed } = useSimulationStore.getState()

  // currentTime changes every frame — track it locally instead of re-rendering the whole panel
  const [time, setLocalTime] = useState(0)
  const dragging = useRef(false)
  useEffect(() => useSimulationStore.subscribe((s) => {
    if (!dragging.current) setLocalTime(s.currentTime)
  }), [])

  if (maxTime === 0) return null

  const pct = (time / maxTime) * 100
  const nextSpeed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? SPEEDS[0]

  return (
    <div className="sim-bar" onClick={(e) => e.stopPropagation()}>
      <button className="sim-btn sim-play" style={{ background: color }} onClick={() => { if (!isPlaying && time >= maxTime) setTime(0); togglePlay() }} aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}>
        {isPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
      </button>
      <input
        className="sim-range"
        type="range" min={0} max={maxTime} step="any" value={time}
        style={{ background: `linear-gradient(to left, ${color} ${pct}%, var(--border) ${pct}%)` }}
        onPointerDown={() => { dragging.current = true }}
        onPointerUp={() => { dragging.current = false }}
        onChange={(e) => { const v = Number(e.target.value); setLocalTime(v); setTime(v) }}
        aria-label="تقدم المحاكاة"
      />
      <span className="sim-time">{fmt(time)}/{fmt(maxTime)}</span>
      <button className="sim-btn sim-speed" onClick={() => setSpeed(nextSpeed)} aria-label="السرعة">{speed}x</button>
      <button className="sim-btn sim-stop" onClick={stopSimulation} aria-label="إنهاء المحاكاة">
        <X size={13} />
      </button>
    </div>
  )
}

function fmt(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
