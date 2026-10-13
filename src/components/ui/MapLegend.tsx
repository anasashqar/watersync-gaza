/**
 * WaterSync — Map base controls + legend
 * التكبير، إعادة الضبط، ومفتاح الخريطة — مجموعة واحدة بجانب أدوات التحليل
 */
import { useState } from 'react'
import { useMapStore } from '@/stores/useMapStore'
import { GAZA_BOUNDS } from '@/lib/constants/geography'
import { getStatusColor } from '@/lib/utils'
import { Plus, Minus, LocateFixed, Info, X, House, School, Hospital, Tent, Droplet, type LucideIcon } from 'lucide-react'

const STATUSES: [string, string][] = [
  ['critical', 'حرج'],
  ['warning', 'تحذير'],
  ['supplied', 'مُزوَّدة'],
]

/** Same glyphs as the MapIcons.createIcon badges, drawn in neutral grey */
const SHAPES: [string, string, LucideIcon][] = [
  ['residential', 'سكني', House],
  ['hospital', 'مستشفى', Hospital],
  ['shelter', 'إيواء', School],
  ['camp', 'مخيم', Tent],
]

function ShapeGlyph({ Icon }: { Icon: LucideIcon }) {
  return <Icon size={13} strokeWidth={2.2} color="var(--text-muted)" aria-hidden style={{ flexShrink: 0 }} />
}

export type MapMenu = 'analysis' | 'legend' | null

/** Zoom, reset and legend — rendered at the bottom of the `.map-tools` column.
 *  When `onMenu` is given the legend shares one popover slot with the analysis menu. */
export function MapBaseControls({ menu, onMenu }: { menu?: MapMenu; onMenu?: (m: MapMenu) => void } = {}) {
  const map = useMapStore((s) => s.map)
  const [ownMenu, setOwnMenu] = useState<MapMenu>(null)
  const current = onMenu ? menu ?? null : ownMenu
  const setMenu = onMenu ?? setOwnMenu
  const legendOpen = current === 'legend'
  const setLegendOpen = (open: boolean) => setMenu(open ? 'legend' : null)

  return (
    <>
      <button
        className="map-tool"
        aria-pressed={legendOpen}
        onClick={() => setLegendOpen(!legendOpen)}
        data-tip="مفتاح الخريطة"
        aria-label="مفتاح الخريطة"
      >
        <Info size={17} strokeWidth={2} />
      </button>
      <button
        className="map-tool"
        onClick={() => map?.flyTo(GAZA_BOUNDS.center as [number, number], 12, { duration: 1.2 })}
        data-tip="إعادة ضبط العرض"
        aria-label="إعادة ضبط العرض"
      >
        <LocateFixed size={17} strokeWidth={2} />
      </button>
      <div className="map-zoom">
        <button className="map-tool" onClick={() => map?.zoomIn()} data-tip="تكبير" aria-label="تكبير">
          <Plus size={17} strokeWidth={2} />
        </button>
        <button className="map-tool" onClick={() => map?.zoomOut()} data-tip="تصغير" aria-label="تصغير">
          <Minus size={17} strokeWidth={2} />
        </button>
      </div>

      {legendOpen && <MapLegend onClose={() => setLegendOpen(false)} />}
    </>
  )
}

function MapLegend({ onClose }: { onClose: () => void }) {
  return (
    <div className="map-legend map-float" role="dialog" aria-label="مفتاح الخريطة">
      <div className="map-legend-head">
        مفتاح الخريطة
        <button className="map-legend-close" onClick={onClose} aria-label="إغلاق">
          <X size={14} />
        </button>
      </div>
      <div className="map-legend-body">
        <div className="map-legend-group">حالة النقطة</div>
        <div className="map-legend-grid">
          {STATUSES.map(([key, label]) => (
            <div key={key} className="map-legend-row">
              <span className="lg-dot" style={{ background: getStatusColor(key) }} /> {label}
            </div>
          ))}
        </div>

        <div className="map-legend-group">نوع النقطة · الحجم حسب الطلب</div>
        <div className="map-legend-grid" style={{ gridTemplateColumns: 'repeat(4, auto)' }}>
          {SHAPES.map(([key, label, Icon]) => (
            <div key={key} className="map-legend-row">
              <ShapeGlyph Icon={Icon} /> {label}
            </div>
          ))}
        </div>

        <div className="map-legend-group">التشغيل</div>
        <div className="map-legend-grid">
          <div className="map-legend-row"><Droplet size={13} strokeWidth={2.2} color="var(--hub)" aria-hidden /> محطة</div>
          <div className="map-legend-row"><span className="lg-line" style={{ background: 'var(--route)' }} /> مسار</div>
          <div className="map-legend-row"><span className="lg-zone" /> خطر</div>
        </div>
      </div>
    </div>
  )
}
