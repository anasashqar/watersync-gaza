/**
 * NGOContractManager — إدارة تعاقدات المؤسسة مع المحطات
 */
import { useState, useMemo, useEffect } from 'react'
import { useDataStore } from '@/stores/useDataStore'
import { useAuthStore } from '@/stores/useAuthStore'
import { useUIStore } from '@/stores/useUIStore'
import { TRUCK_CAPACITY } from '@/lib/constants/colors'
import { Plus, Minus, X, RefreshCw, Trash2 } from 'lucide-react'

interface Props {
  isInitialSetup?: boolean
  onClose: () => void
}

export function NGOContractManager({ isInitialSetup = false, onClose }: Props) {
  const stations = useDataStore((s) => s.stations)
  const institutions = useDataStore((s) => s.institutions)
  const addInstitution = useDataStore((s) => s.addInstitution)
  const removeInstitution = useDataStore((s) => s.removeInstitution)
  const addNotification = useUIStore((s) => s.addNotification)
  const currentNGO = useAuthStore((s) => s.getCurrentNGO())
  const institutionId = useAuthStore((s) => s.institutionId)
  const completeNGOSetup = useAuthStore((s) => s.completeNGOSetup)
  const preselectedStationId = useAuthStore((s) => s.preselectedStationId)

  const existingInstitution = institutions.find(i => i.id === institutionId)
  const existingContracts = existingInstitution?.contracts || []
  const existingStationIds = existingInstitution?.stationIds || []

  const [selectedStations, setSelectedStations] = useState<string[]>([])
  const [trucksPerStation, setTrucksPerStation] = useState<Record<string, number>>({})
  const [hasChanges, setHasChanges] = useState(false)
  const [saving, setSaving] = useState(false)
  const [pickedStationId, setPickedStationId] = useState('')

  useEffect(() => {
    let initialIds = [...existingStationIds]
    let initialTrucks: Record<string, number> = {}
    if (existingContracts.length > 0) {
      existingContracts.forEach(c => { initialTrucks[c.stationId] = c.trucks })
    }
    if (preselectedStationId && !initialIds.includes(preselectedStationId)) {
      initialIds.push(preselectedStationId)
      initialTrucks[preselectedStationId] = 1
    }
    setSelectedStations(initialIds)
    setTrucksPerStation(initialTrucks)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const availableStations = useMemo(() => {
    return stations.filter(st =>
      !existingStationIds.includes(st.id) &&
      !selectedStations.includes(st.id)
    )
  }, [stations, existingStationIds, selectedStations])

  useEffect(() => {
    const existingIds = new Set(existingStationIds)
    const selectedIds = new Set(selectedStations)
    const idsChanged = existingIds.size !== selectedIds.size || [...existingIds].some(id => !selectedIds.has(id))
    const trucksChanged = existingContracts.some(c => trucksPerStation[c.stationId] !== c.trucks)
    setHasChanges(idsChanged || trucksChanged || (isInitialSetup && selectedStations.length > 0))
  }, [selectedStations, trucksPerStation]) // eslint-disable-line react-hooks/exhaustive-deps

  const totalTrucks = selectedStations.reduce((acc, stId) => acc + (trucksPerStation[stId] || 1), 0)
  const totalCapacity = totalTrucks * TRUCK_CAPACITY

  const handleAddStation = (stId: string) => {
    setSelectedStations(prev => [...prev, stId])
    setTrucksPerStation(prev => ({ ...prev, [stId]: prev[stId] || 1 }))
    setPickedStationId('')
  }

  const handleRemoveStation = (stId: string) => {
    setSelectedStations(prev => prev.filter(id => id !== stId))
    setTrucksPerStation(prev => {
      const next = { ...prev }
      delete next[stId]
      return next
    })
  }

  const handleSave = () => {
    if (selectedStations.length === 0 || !institutionId || !currentNGO) return
    setSaving(true)
    if (existingInstitution) {
      stations.forEach(st => {
        const hasOurInst = st.institutions.find(i => i.id === institutionId)
        if (hasOurInst) removeInstitution(hasOurInst.id)
      })
    }
    setTimeout(() => {
      selectedStations.forEach(stId => {
        addInstitution({
          id: institutionId,
          name: currentNGO.nameAr,
          stationIds: [stId],
          trucks: trucksPerStation[stId] || 1,
          color: currentNGO.color,
        })
      })
      completeNGOSetup()
      addNotification(`تم حفظ التعاقدات: ${selectedStations.length} محطة، ${totalTrucks} شاحنة`, 'success')
      setSaving(false)
      if (!isInitialSetup) onClose()
    }, 400)
  }

  const canSave = selectedStations.length > 0 && (hasChanges || isInitialSetup) && !saving

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10000,
      background: 'rgba(0,0,0,0.45)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      direction: 'rtl', padding: 16,
    }}>
      <div style={{
        background: 'var(--bg-card)', borderRadius: 'var(--radius-md)',
        width: '100%', maxWidth: 480, maxHeight: '85vh',
        border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>

        {/* ── Header ── */}
        <div style={{
          padding: '14px 18px', borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
        }}>
          <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-main)' }}>
            التعاقدات
            <span style={{ fontWeight: 500, fontSize: '0.78rem', color: 'var(--text-muted)', marginRight: 8 }}>
              {currentNGO?.nameAr}
            </span>
          </div>
          <button onClick={onClose} style={iconBtnStyle}>
            <X size={16} />
          </button>
        </div>

        {/* ── Add station ── */}
        <div style={{ padding: '12px 18px', display: 'flex', gap: 8, borderBottom: '1px solid var(--border)' }}>
          <select
            value={pickedStationId}
            onChange={e => setPickedStationId(e.target.value)}
            disabled={availableStations.length === 0}
            style={{
              flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border)', background: 'var(--bg-dark)',
              color: 'var(--text-main)', fontSize: '0.82rem', fontFamily: 'inherit',
            }}
          >
            <option value="">{availableStations.length === 0 ? 'لا توجد محطات متاحة' : 'اختر محطة'}</option>
            {availableStations.map(st => (
              <option key={st.id} value={st.id}>{st.name} — {st.governorate}</option>
            ))}
          </select>
          <button
            onClick={() => pickedStationId && handleAddStation(pickedStationId)}
            disabled={!pickedStationId}
            style={{
              padding: '0 14px', borderRadius: 'var(--radius-sm)', border: 'none',
              background: 'var(--primary)', color: '#fff',
              fontSize: '0.82rem', fontWeight: 600, fontFamily: 'inherit',
              display: 'flex', alignItems: 'center', gap: 4,
              cursor: pickedStationId ? 'pointer' : 'not-allowed',
              opacity: pickedStationId ? 1 : 0.5,
            }}
          >
            <Plus size={14} /> إضافة
          </button>
        </div>

        {/* ── Contracts ── */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {selectedStations.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
              لا توجد تعاقدات
            </div>
          ) : selectedStations.map(stId => {
            const st = stations.find(s => s.id === stId)
            if (!st) return null
            const count = trucksPerStation[stId] || 1
            return (
              <div key={stId} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 18px', borderBottom: '1px solid var(--border)',
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.83rem', color: 'var(--text-main)' }}>{st.name}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 1 }}>{st.governorate}</div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button onClick={() => setTrucksPerStation(p => ({ ...p, [stId]: Math.max(1, count - 1) }))} style={counterBtnStyle}>
                    <Minus size={11} />
                  </button>
                  <span style={{ minWidth: 44, textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-main)' }}>
                    <b>{count}</b> شاحنة
                  </span>
                  <button onClick={() => setTrucksPerStation(p => ({ ...p, [stId]: count + 1 }))} style={counterBtnStyle}>
                    <Plus size={11} />
                  </button>
                </div>

                <button onClick={() => handleRemoveStation(stId)} style={{ ...iconBtnStyle, color: 'var(--danger)' }}>
                  <Trash2 size={14} />
                </button>
              </div>
            )
          })}
        </div>

        {/* ── Footer ── */}
        <div style={{
          padding: '12px 18px', borderTop: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <div style={{ flex: 1, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {totalTrucks} شاحنة · {totalCapacity.toLocaleString('en-US')} لتر/يوم
          </div>
          <button onClick={onClose} style={{
            padding: '8px 14px', borderRadius: 'var(--radius-sm)', fontSize: '0.82rem', fontWeight: 600,
            fontFamily: 'inherit', cursor: 'pointer',
            background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-main)',
          }}>
            {isInitialSetup ? 'تخطي' : 'إلغاء'}
          </button>
          <button onClick={handleSave} disabled={!canSave} style={{
            padding: '8px 20px', borderRadius: 'var(--radius-sm)', fontSize: '0.82rem', fontWeight: 700,
            fontFamily: 'inherit', border: 'none', color: '#fff',
            background: 'var(--primary)', opacity: canSave ? 1 : 0.5,
            cursor: canSave ? 'pointer' : 'not-allowed',
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            {saving && <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} />}
            {isInitialSetup ? 'اعتماد' : 'حفظ'}
          </button>
        </div>
      </div>
    </div>
  )
}

const iconBtnStyle: React.CSSProperties = {
  width: 30, height: 30, borderRadius: 'var(--radius-sm)', flexShrink: 0,
  background: 'transparent', border: 'none',
  color: 'var(--text-muted)', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}

const counterBtnStyle: React.CSSProperties = {
  width: 24, height: 24, borderRadius: 'var(--radius-sm)',
  background: 'var(--bg-card)', border: '1px solid var(--border)',
  color: 'var(--text-main)', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}
