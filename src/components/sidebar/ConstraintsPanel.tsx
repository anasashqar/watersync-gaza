/**
 * WaterSync — Layers & Control Panel
 */

import { useDataStore } from '@/stores/useDataStore'
import { useMapStore } from '@/stores/useMapStore'
import { ZONE_TYPES } from '@/lib/constants/colors'
import {
  Globe,
  Tag,
  Eye,
  EyeOff,
  Trash2,
} from 'lucide-react'

/** One compact row: visibility + colour + name, with an inline transparency slider when active */
function LayerRow({
  label, isActive, onToggle, color, onChangeColor, isBaseMap = false, opacity, onOpacity, weight, onWeight
}: {
  label: string, isActive: boolean, onToggle: () => void,
  color?: string, onChangeColor?: (c: string) => void, isBaseMap?: boolean,
  /** 0–1; when given, a transparency slider shows inline on the active row */
  opacity?: number, onOpacity?: (o: number) => void
  /** Line width in px; when given, a width slider shows inline on the active row */
  weight?: number, onWeight?: (w: number) => void
}) {
  const transparency = Math.round((1 - (opacity ?? 1)) * 100)
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8, minHeight: 36,
      padding: '0 12px', borderBottom: '1px solid var(--border, rgba(0,0,0,0.05))',
    }}>
      <button
        onClick={onToggle}
        aria-pressed={isActive}
        style={{
          display: 'flex', alignItems: 'center', gap: 8, flex: '0 0 auto', minWidth: 118,
          padding: '6px 0', border: 'none', background: 'none', cursor: 'pointer',
          font: 'inherit', textAlign: 'start',
        }}
      >
        <span style={{ display: 'flex', color: isActive ? 'var(--primary)' : 'var(--text-muted)' }}>
          {isActive ? <Eye size={16} strokeWidth={1.6} /> : <EyeOff size={16} strokeWidth={1.6} />}
        </span>
        {onChangeColor && color ? (
          <span style={{ position: 'relative', width: 12, height: 12, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
            <input
              type="color" value={color} onChange={(e) => onChangeColor(e.target.value)}
              aria-label={`لون ${label}`}
              style={{ opacity: 0, position: 'absolute', inset: 0, width: '100%', height: '100%', cursor: 'pointer' }}
            />
            <span style={{
              display: 'block', width: '100%', height: '100%', borderRadius: 'var(--radius-xs)',
              backgroundColor: color, border: '1px solid rgba(0,0,0,0.2)',
            }} />
          </span>
        ) : isBaseMap && <Globe size={13} color="var(--text-muted)" />}
        <span style={{
          fontSize: '0.8rem', fontWeight: isActive ? 600 : 500, whiteSpace: 'nowrap',
          color: isActive ? 'var(--text-main)' : 'var(--text-muted)',
        }}>
          {label}
        </span>
      </button>

      {isActive && onOpacity && (
        <>
          <input
            type="range" min={0} max={90} step={5}
            value={transparency}
            onChange={(e) => onOpacity(1 - Number(e.target.value) / 100)}
            aria-label={`شفافية ${label}`}
            title="الشفافية"
            style={{ flex: 1, minWidth: 0, accentColor: 'var(--primary)' }}
          />
          <span className="tabular" style={{ width: 30, fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'left' }}>
            {transparency}%
          </span>
        </>
      )}

      {isActive && onWeight && (
        <>
          <input
            type="range" min={1} max={8} step={0.5}
            value={weight}
            onChange={(e) => onWeight(Number(e.target.value))}
            aria-label={`سمك ${label}`}
            title="السمك"
            style={{ flex: 1, minWidth: 0, accentColor: 'var(--primary)' }}
          />
          <span className="tabular" style={{ width: 30, fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'left' }}>
            {weight}px
          </span>
        </>
      )}
    </div>
  )
}

/** Small caption between groups — no bar, no icon */
function SectionHeader({ title, aside }: { title: string, aside?: React.ReactNode }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '10px 12px 4px', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)',
    }}>
      {title}
      {aside}
    </div>
  )
}

const segBtn = (active: boolean): React.CSSProperties => ({
  padding: '3px 10px', border: 'none', cursor: 'pointer', font: 'inherit', fontSize: '0.72rem',
  background: active ? 'var(--primary-soft)' : 'transparent',
  color: active ? 'var(--primary)' : 'var(--text-muted)', fontWeight: active ? 700 : 500,
})

/** Layers & map display, or the danger-zone registry */
export function ConstraintsPanel({ section }: { section: 'layers' | 'zones' }) {
  const exclusionZones = useDataStore((s) => s.exclusionZones)
  const deleteExclusionZoneAsync = useDataStore((s) => s.deleteExclusionZoneAsync)
  
  const layerVisibility = useMapStore((s) => s.layerVisibility)
  const toggleLayerVisibility = useMapStore((s) => s.toggleLayerVisibility)
  const layerColors = useMapStore((s) => s.layerColors) || {} 
  const setLayerColor = useMapStore((s) => s.setLayerColor)
  const layerOpacity = useMapStore((s) => s.layerOpacity)
  const setLayerOpacity = useMapStore((s) => s.setLayerOpacity)
  const routeWeight = useMapStore((s) => s.routeWeight)
  const setRouteWeight = useMapStore((s) => s.setRouteWeight)

  const baseMapSource = useMapStore((s) => s.baseMapSource)
  const setBaseMapSource = useMapStore((s) => s.setBaseMapSource)

  const showLabels = useMapStore((s) => s.showLabels)
  const setShowLabels = useMapStore((s) => s.setShowLabels)

  const GIS_LAYERS = [
    { key: 'gov', label: 'المحافظات' },
    { key: 'neigh', label: 'الأحياء' },
    { key: 'streets', label: 'الشوارع' },
    { key: 'bufferZone', label: 'المنطقة العازلة' },
  ]

  const WORK_LAYERS = [
    { key: 'stations', label: 'المحطات' },
    { key: 'points', label: 'نقاط التوزيع' },
    { key: 'routes', label: 'المسارات' },
  ]

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      minHeight: '100%',
      background: 'var(--bg-elevated, #ffffff)',
      border: '1px solid var(--border, #e2e8f0)',
      borderRadius: 'var(--radius-sm)',
      overflow: 'clip',
    }}>
      {section === 'layers' && <>
      <SectionHeader
        title="الخريطة الأساسية"
        aside={
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span role="group" aria-label="مصدر الخريطة" style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
              <button style={segBtn(baseMapSource === 'offline')} aria-pressed={baseMapSource === 'offline'} onClick={() => setBaseMapSource('offline')}>محلية</button>
              <button style={segBtn(baseMapSource === 'online')} aria-pressed={baseMapSource === 'online'} onClick={() => setBaseMapSource('online')}>متصلة</button>
            </span>
            <button
              onClick={() => setShowLabels(!showLabels)}
              aria-pressed={showLabels}
              title="إظهار المسميات"
              style={{ ...segBtn(showLabels), display: 'flex', alignItems: 'center', gap: 4, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)' }}
            >
              <Tag size={11} /> المسميات
            </button>
          </span>
        }
      />
      <LayerRow
        label="الخريطة"
        isActive={layerVisibility['baseMap'] ?? true}
        onToggle={() => toggleLayerVisibility('baseMap')}
        isBaseMap
        opacity={layerOpacity.baseMap}
        onOpacity={(o) => setLayerOpacity('baseMap', o)}
      />

      <SectionHeader title="الطبقات الأساسية" />
      {GIS_LAYERS.map((layer) => (
        <LayerRow
          key={layer.key}
          label={layer.label}
          isActive={layerVisibility[layer.key] ?? false}
          onToggle={() => toggleLayerVisibility(layer.key)}
          color={layerColors[layer.key] || '#cccccc'}
          onChangeColor={(c) => setLayerColor?.(layer.key, c)}
          opacity={layerOpacity[layer.key]}
          onOpacity={(o) => setLayerOpacity(layer.key, o)}
        />
      ))}

      <SectionHeader title="بيانات التشغيل" />
      {WORK_LAYERS.map((layer) => (
        <LayerRow
          key={layer.key}
          label={layer.label}
          isActive={layerVisibility[layer.key] ?? false}
          onToggle={() => toggleLayerVisibility(layer.key)}
          color={layerColors[layer.key] || '#cccccc'}
          onChangeColor={(c) => setLayerColor?.(layer.key, c)}
          {...(layer.key === 'routes' && { weight: routeWeight, onWeight: setRouteWeight })}
        />
      ))}
      </>}

      {/* ── Exclusion Zones List with Delete ── */}
      {section === 'zones' && <>
      <SectionHeader title="العرض على الخريطة" />
      <LayerRow
        label="إظهار مناطق الخطر"
        isActive={layerVisibility['exclusionZones']}
        onToggle={() => toggleLayerVisibility('exclusionZones')}
        color={layerColors['exclusionZones'] || '#ef4444'}
        onChangeColor={(c) => setLayerColor?.('exclusionZones', c)}
      />

      {/* Zone list */}
      <div style={{ overflowY: 'auto', flex: 1 }}>
        {exclusionZones.length === 0 ? (
          <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted, #94a3b8)', fontSize: '0.8rem' }}>
            لا توجد مناطق خطر
          </div>
        ) : (
          exclusionZones.map((zone) => {
            const zoneInfo = ZONE_TYPES[zone.type as keyof typeof ZONE_TYPES] || ZONE_TYPES.danger
            return (
              <div
                key={zone.id}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 14px',
                  borderBottom: '1px solid var(--border, rgba(0,0,0,0.05))',
                  transition: 'background-color 0.15s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.04)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                {/* Zone dot + name */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: zoneInfo.color, flexShrink: 0 }} />
                  <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <span style={{
                      fontSize: '0.8rem', fontWeight: 600,
                      color: 'var(--text-main, #1e293b)',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
                    }}>
                      {zone.name}
                    </span>
                    <span style={{
                      fontSize: '0.7rem',
                      color: zoneInfo.color,
                      fontWeight: 500,
                    }}>
                      {zoneInfo.label} · {zone.shape === 'rectangle' ? 'مساحة' : zone.shape === 'polygon' ? 'مضلع' : zone.shape === 'street' ? 'شارع' : 'دائرة'}
                    </span>
                  </div>
                </div>

                {/* Delete button */}
                <button
                  onClick={() => {
                    if (window.confirm(`هل تريد حذف منطقة "${zone.name}"؟`)) {
                      deleteExclusionZoneAsync(zone.id)
                    }
                  }}
                  title="حذف المنطقة"
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(239,68,68,0.3)',
                    borderRadius: 'var(--radius-sm)',
                    color: '#ef4444',
                    cursor: 'pointer',
                    padding: '4px 6px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.15s',
                    flexShrink: 0,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#ef4444'
                    e.currentTarget.style.color = '#fff'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.color = '#ef4444'
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )
          })
        )}
      </div>
      </>}
    </div>
  )
}
