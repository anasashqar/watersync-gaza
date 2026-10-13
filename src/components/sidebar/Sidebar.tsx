/**
 * WaterSync — Workspace sidebar
 * لوحة المحتوى (على الحافة) + شريط الأقسام بينها وبين الخريطة
 * المؤشرات أعلى اللوحة مرة واحدة؛ كل قسم له مدخل واحد في الشريط
 */
import { useState } from 'react'
import { useUIStore } from '@/stores/useUIStore'
import { useAuthStore } from '@/stores/useAuthStore'
import { useDataStore } from '@/stores/useDataStore'
import { useOps } from '@/lib/useOps'
import { OpsSummary, InterventionQueue, QUEUE_TITLES, type QueueFilter } from '@/components/ui/OpsStrip'
import { StationsPanel } from './StationsPanel'
import { PointsPanel } from './PointsPanel'
import { TripsPanel } from './TripsPanel'
import { ConstraintsPanel } from './ConstraintsPanel'
import { LayerEditorPanel } from '@/components/editor'
import type { SidebarPanel } from '@/types'

import { Factory, MapPin, Route, TriangleAlert, Layers, PencilRuler, PanelRightClose, PanelRightOpen, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface Section {
  key: SidebarPanel
  icon: LucideIcon
  label: string
  title: string
  roles?: string[]
}

const SECTIONS: Section[] = [
  { key: 'supply', icon: Factory, label: 'المحطات', title: 'المحطات', roles: ['admin', 'ngo'] },
  { key: 'demand', icon: MapPin, label: 'النقاط', title: 'نقاط التوزيع', roles: ['admin', 'ngo'] },
  { key: 'trips', icon: Route, label: 'المسارات', title: 'مسارات التوزيع' },
  { key: 'constraints', icon: TriangleAlert, label: 'مناطق الخطر', title: 'مناطق الخطر', roles: ['admin', 'ngo'] },
  { key: 'layers', icon: Layers, label: 'الطبقات', title: 'طبقات الخريطة', roles: ['admin', 'ngo'] },
  { key: 'editor', icon: PencilRuler, label: 'المحرر', title: 'المحرر', roles: ['admin'] },
]

const OPS_SECTIONS: SidebarPanel[] = ['supply', 'demand', 'trips']

export function Sidebar() {
  const activePanel = useUIStore((s) => s.activePanel)
  const setActivePanel = useUIStore((s) => s.setActivePanel)
  const sidebarOpen = useUIStore((s) => s.sidebarOpen)
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const role = useAuthStore((s) => s.role)
  const institutionId = useAuthStore((s) => s.institutionId)

  const stations = useDataStore((s) => s.stations)
  const trips = useDataStore((s) => s.trips)
  const zones = useDataStore((s) => s.exclusionZones)
  const ops = useOps()
  const [queue, setQueue] = useState<QueueFilter | null>(null)

  const canSeeOps = role === 'admin' || role === 'ngo'
  const visible = SECTIONS.filter((s) => !s.roles || s.roles.includes(role))
  const active = visible.find((s) => s.key === activePanel) ?? visible[0]

  const counts: Partial<Record<SidebarPanel, number>> = {
    supply: role === 'ngo' ? stations.filter((st) => st.institutions.some((i) => i.id === institutionId)).length : stations.length,
    demand: ops.sites.length,
    trips: trips.length,
    constraints: zones.length,
  }

  const setEditTarget = useUIStore((s) => s.setEditTarget)
  const onSelect = (key: SidebarPanel) => {
    setQueue(null)
    if (key === 'editor') setEditTarget(null)
    setActivePanel(key)
  }

  return (
    <aside className="shell-side">
      {sidebarOpen && (
        <section className="shell-panel" aria-label={queue ? QUEUE_TITLES[queue] : active.title}>
          <header className="shell-panel-head">
            {queue ? (
              <>
                <h2 className="shell-panel-title">{QUEUE_TITLES[queue]}</h2>
                <span className="shell-panel-hint">الأولوية للأطول انتظارًا</span>
                <button className="shell-panel-close" onClick={() => setQueue(null)} aria-label={`العودة إلى ${active.title}`}>
                  <X size={15} />
                </button>
              </>
            ) : (
              <>
                <h2 className="shell-panel-title">{active.title}</h2>
                {counts[active.key] !== undefined && <span className="shell-panel-count">{counts[active.key]}</span>}
              </>
            )}
          </header>

          <div className="shell-panel-body">
            {/* Indicators scroll with the content, only where operations are managed */}
            {canSeeOps && (queue || OPS_SECTIONS.includes(active.key)) && (
              <OpsSummary ops={ops} showUnassigned={role === 'admin'} queue={queue} onQueue={setQueue} />
            )}
            {queue ? <InterventionQueue ops={ops} filter={queue} /> : (
              <>
                {active.key === 'supply' && <StationsPanel />}
                {active.key === 'demand' && <PointsPanel />}
                {active.key === 'trips' && <TripsPanel />}
                {active.key === 'constraints' && <ConstraintsPanel section="zones" />}
                {active.key === 'layers' && <ConstraintsPanel section="layers" />}
                {active.key === 'editor' && <LayerEditorPanel />}
              </>
            )}
          </div>
        </section>
      )}

      <nav className="shell-rail" aria-label="الأقسام">
        <div className="shell-rail-top">
          <button
            className="shell-rail-btn"
            onClick={toggleSidebar}
            aria-label={sidebarOpen ? 'طي اللوحة' : 'فتح اللوحة'}
            title={sidebarOpen ? 'طي اللوحة' : 'فتح اللوحة'}
          >
            {sidebarOpen ? <PanelRightClose size={17} strokeWidth={1.8} /> : <PanelRightOpen size={17} strokeWidth={1.8} />}
          </button>
        </div>
        {visible.map(({ key, icon: Icon, label }) => (
          <button
            key={key}
            className="shell-rail-btn"
            aria-current={sidebarOpen && !queue && key === active.key ? 'true' : undefined}
            onClick={() => onSelect(key)}
          >
            <Icon size={20} strokeWidth={1.8} />
            <span style={{ textAlign: 'center' }}>{label}</span>
          </button>
        ))}

      </nav>
    </aside>
  )
}
