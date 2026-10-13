/**
 * WaterSync — Distribution Points Panel (Demand Tab) — عرض فقط
 * عرض ومراقبة نقاط التوزيع + البحث والفلترة
 * أزرار التحرير والحذف تُحال للمحرر (LayerEditorPanel)
 */
import { useState, useMemo } from 'react'
import { useDataStore } from '@/stores/useDataStore'
import { useMapStore } from '@/stores/useMapStore'
import { useAuthStore } from '@/stores/useAuthStore'
import { getStatusColor } from '@/lib/utils'
import { TYPE_LABELS } from '@/lib/constants/colors'
import { ChevronDown, ChevronRight, MapPin, Navigation, Search, AlertTriangle, Pencil } from 'lucide-react'
import { useUIStore } from '@/stores/useUIStore'

export function PointsPanel() {
  const allPoints = useDataStore((s) => s.points)
  const map = useMapStore((s) => s.map)
  const role = useAuthStore((s) => s.role)
  const institutionId = useAuthStore((s) => s.institutionId)
  const openEditor = useUIStore((s) => s.openEditor)
  const isNGO = role === 'ngo'

  // NGO view: only show points reserved by or visited by this institution
  const points = useMemo(() => {
    if (!isNGO || !institutionId) return allPoints
    return allPoints.filter(p =>
      p.reservedBy === institutionId ||
      (p.visitedByTrucks && p.visitedByTrucks.some(t => t.startsWith(institutionId)))
    )
  }, [allPoints, isNGO, institutionId])

  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const flyTo = (lat: number, lng: number) => map?.flyTo([lat, lng], 16, { duration: 0.8 })


  const filteredPoints = points.filter((p) => {
    if (searchQuery && !p.name.includes(searchQuery)) return false
    return true
  })

  const getStatusArabic = (status: string) => {
    if (status === 'supplied') return 'تم التوزيع'
    if (status === 'warning') return 'تحذير'
    return 'حرج'
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      minHeight: '100%',
      background: 'var(--bg-elevated, #ffffff)',
      border: '1px solid var(--border, #e2e8f0)',
      borderRadius: 'var(--radius-sm)',
      overflow: 'clip',
    }}>
      
      {/* Search and Filters Strip */}
      <div style={{ 
        display: 'flex', alignItems: 'center', gap: 8, 
        padding: '8px 12px', background: 'var(--bg-elevated, #fff)',
        borderBottom: '1px solid var(--border, #e2e8f0)'
      }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={14} style={{ position: 'absolute', right: 8, top: 6, color: 'var(--text-muted, #94a3b8)' }} />
          <input
            type="text"
            placeholder="بحث..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{
              width: '100%', padding: '4px 28px 4px 8px',
              border: '1px solid var(--border, #cbd5e1)', borderRadius: 'var(--radius-sm)',
              fontSize: '0.75rem', outline: 'none', background: 'var(--bg-dark, #f8fafc)',
              color: 'var(--text-main, #1e293b)'
            }}
          />
        </div>
      </div>

      {/* List Container */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {points.length === 0 ? (
           <div style={{ 
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: '48px 16px', color: 'var(--text-muted, #94a3b8)' 
          }}>
            <MapPin size={36} strokeWidth={1} style={{ marginBottom: 12, opacity: 0.5 }} />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main, #475569)' }}>لا توجد نقاط توزيع</span>
            <span style={{ fontSize: '0.75rem', marginTop: 4, textAlign: 'center' }}>أضف نقاط عبر المحرر</span>
          </div>
        ) : filteredPoints.length === 0 ? (
           <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted, #94a3b8)', fontSize: '0.8rem' }}>
             لا توجد نتائج مطابقة للبحث
           </div>
        ) : (
          filteredPoints.map((point) => {
            const sc = getStatusColor(point.status)
            const isExpanded = expandedId === point.id

            return (
              <div key={point.id} style={{
                borderBottom: '1px solid var(--border, rgba(0,0,0,0.05))',
              }}>
                {/* Row Header */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : point.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 12px', cursor: 'pointer',
                    backgroundColor: isExpanded ? 'var(--bg-dark, #f1f5f9)' : 'transparent',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseEnter={(e) => { 
                    if(!isExpanded) e.currentTarget.style.backgroundColor = 'var(--bg-dark, rgba(0,0,0,0.02))' 
                  }}
                  onMouseLeave={(e) => { 
                    if(!isExpanded) e.currentTarget.style.backgroundColor = 'transparent' 
                  }}
                >
                  <div style={{ color: 'var(--text-muted, #64748b)', width: 14 }}>
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </div>
                  
                  {/* Status Indicator */}
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: sc, flexShrink: 0 }} title={getStatusArabic(point.status)} />
                  
                  {/* Info Column */}
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ 
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', 
                        fontWeight: 600, fontSize: '0.8rem', color: 'var(--text-main, #1e293b)' 
                      }}>
                        {point.name}
                      </span>
                      <span style={{ 
                         fontSize: '0.65rem', color: 'var(--text-muted, #64748b)', background: 'var(--bg-dark, #e2e8f0)', 
                         padding: '1px 4px', borderRadius: 'var(--radius-xs)', flexShrink: 0 
                      }}>
                        {TYPE_LABELS[point.type] || point.type}
                      </span>
                    </div>
                    {/* Compact Subtitle */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.7rem', color: 'var(--text-muted, #64748b)', marginTop: 2 }}>
                       <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                         <AlertTriangle size={10} color="var(--warning)"/> {point.demand.toLocaleString('en-US')} لتر
                       </span>
                       <span>•</span>
                       <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{point.neighborhood?.replace('_', ' ') || 'غير محدد'}</span>
                    </div>
                  </div>

                  {/* Quick Actions (Always visible) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button onClick={(e) => { e.stopPropagation(); flyTo(point.lat, point.lng); }} 
                      style={{
                        background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px',
                        color: 'var(--text-muted, #94a3b8)'
                      }} title="عرض">
                        <Navigation size={14} />
                    </button>
                    {role === 'admin' && (
                      <button onClick={(e) => { e.stopPropagation(); openEditor({ kind: 'point', id: point.id }) }}
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px', color: 'var(--text-muted, #94a3b8)' }}
                        title="تعديل" aria-label={`تعديل ${point.name}`}>
                        <Pencil size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded Details Body */}
                {isExpanded && (
                  <div style={{
                    padding: '8px 12px 12px 32px', 
                    background: 'var(--bg-dark, #f8fafc)',
                    borderTop: '1px solid var(--border, rgba(0,0,0,0.03))'
                  }}>
                    {/* Properties Grid */}
                    <div style={{
                      display: 'grid', gridTemplateColumns: '80px 1fr', gap: '4px 8px',
                      fontSize: '0.75rem', marginBottom: 12, color: 'var(--text-main, #334155)'
                    }}>
                      <div style={{ color: 'var(--text-muted, #64748b)' }}>الكمية</div>
                      <div style={{ fontWeight: 600 }}>{point.demand.toLocaleString('en-US')} لتر</div>
                      
                      <div style={{ color: 'var(--text-muted, #64748b)' }}>السكان</div>
                      <div style={{ fontWeight: 500 }}>{point.population?.toLocaleString('en-US') || '-'} نسمة</div>
                      
                      <div style={{ color: 'var(--text-muted, #64748b)' }}>الحي</div>
                      <div style={{ fontWeight: 500 }}>{point.neighborhood?.replace('_', ' ') || '-'}</div>

                      <div style={{ color: 'var(--text-muted, #64748b)' }}>المحافظة</div>
                      <div style={{ fontWeight: 500 }}>{point.governorate?.replace('_', ' ') || '-'}</div>
                      
                      <div style={{ color: 'var(--text-muted, #64748b)' }}>الحالة</div>
                      <div style={{ fontWeight: 600, color: sc }}>{getStatusArabic(point.status)}</div>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

    </div>
  )
}
