/**
 * WaterSync — Editor (side panel section, admin)
 * أدوات الإضافة والرسم، الاستيراد والتصدير، البحث، المؤسسات، وتعديل العنصر المختار.
 * القوائم تبقى في أقسام المحطات والنقاط فقط؛ زر "تعديل" هناك يفتح العنصر هنا.
 */
import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useDataStore } from '@/stores/useDataStore'
import { useMapStore } from '@/stores/useMapStore'
import { useUIStore } from '@/stores/useUIStore'
import { TYPE_LABELS, TRUCK_CAPACITY } from '@/lib/constants/colors'
import type { Station, Point, MapMode, ExclusionZone, Institution, DeliveryRecord } from '@/types'
import {
  Trash2, MapPin, X, Factory, Upload, Download, Globe, Plus, Crosshair,
  Truck, Check, AlertTriangle, Ban, ArrowRight, Building2, Wrench,
} from 'lucide-react'

/* ═══════ Types ═══════ */
type EditorTab = 'tools' | 'contracts'

interface OsmResult {
  place_id: number; display_name: string; lat: string; lon: string; type: string
}

/* ═══════ Styles ═══════ */
const inputSt: React.CSSProperties = {
  padding: '7px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)',
  border: '1px solid var(--border)', color: 'var(--text)',
  fontSize: '0.78rem', fontFamily: 'inherit', outline: 'none', width: '100%',
}
const lblSt: React.CSSProperties = { fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 3 }

const tabSt = (active: boolean): React.CSSProperties => ({
  flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
  padding: '7px 8px', border: 'none', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
  fontFamily: 'inherit', fontSize: '0.76rem', fontWeight: active ? 700 : 500,
  background: active ? 'var(--bg-card)' : 'transparent',
  color: active ? 'var(--text)' : 'var(--text-muted)',
  boxShadow: active ? 'var(--shadow-sm)' : 'none',
})

/* ═══════ Main ═══════ */
export function LayerEditorPanel() {
  const institutions = useDataStore(s => s.institutions)
  const addInstitution = useDataStore(s => s.addInstitution)
  const removeInstitution = useDataStore(s => s.removeInstitution)
  const stations = useDataStore(s => s.stations)
  const points = useDataStore(s => s.points)
  const exclusionZones = useDataStore(s => s.exclusionZones)
  const createStationAsync = useDataStore(s => s.createStationAsync)
  const createPointAsync = useDataStore(s => s.createPointAsync)
  const setStations = useDataStore(s => s.setStations)
  const setInstitutions = useDataStore(s => s.setInstitutions)
  const setPoints = useDataStore(s => s.setPoints)
  const setExclusionZones = useDataStore(s => s.setExclusionZones)
  const clearAllAsync = useDataStore(s => s.clearAllAsync)
  const bulkImportAsync = useDataStore(s => s.bulkImportAsync)
  const addDelivery = useDataStore(s => s.addDelivery)
  const deleteStationAsync = useDataStore(s => s.deleteStationAsync)
  const deletePointAsync = useDataStore(s => s.deletePointAsync)
  const updateStationAsync = useDataStore(s => s.updateStationAsync)
  const updatePointAsync = useDataStore(s => s.updatePointAsync)
  const addNotification = useUIStore(s => s.addNotification)
  const editTarget = useUIStore(s => s.editTarget)
  const setEditTarget = useUIStore(s => s.setEditTarget)
  const flyTo = useMapStore(s => s.flyTo)
  const mode = useMapStore(s => s.mode)
  const setMode = useMapStore(s => s.setMode)
  const setEditorMode = useMapStore(s => s.setEditorMode)

  const [tab, setTab] = useState<EditorTab>('tools')
  const [osmQuery, setOsmQuery] = useState('')
  const [osmResults, setOsmResults] = useState<OsmResult[]>([])
  const [osmLoading, setOsmLoading] = useState(false)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [clearConfirmText, setClearConfirmText] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  // Leaving the editor section ends any placement mode
  useEffect(() => () => { setEditorMode(false); setMode(null) }, [setEditorMode, setMode])

  // Activate a placement mode — clicking the active tool again turns it off
  const activateMode = (m: MapMode) => {
    if (mode === m) {
      setMode(null)
      setEditorMode(false)
    } else {
      setEditorMode(true)
      setMode(m)
    }
  }

  const saved = (ok: boolean) => addNotification(ok ? 'تم الحفظ' : 'حُفظ محلياً', ok ? 'success' : 'warning')

  const handleDelete = async (id: string, type: 'station' | 'point') => {
    const label = type === 'station' ? 'المحطة' : 'النقطة'
    if (!window.confirm(`حذف ${label} نهائيًا؟`)) return
    const ok = type === 'station' ? await deleteStationAsync(id) : await deletePointAsync(id)
    addNotification(ok ? `تم حذف ${label}` : 'حُفظ التغيير محلياً', ok ? 'success' : 'warning')
    setEditTarget(null)
  }

  // ═══ Demo files: shift dates so the newest field record lands on "now" ═══
  const rebaseDemoDates = (data: any) => {
    if (!data?.demo?.rebaseDates || !Array.isArray(data.deliveries) || data.deliveries.length === 0) return
    const newest = Math.max(...data.deliveries.map((d: any) => Date.parse(d.createdAt)).filter(Number.isFinite))
    if (!Number.isFinite(newest)) return
    const shift = Date.now() - 20 * 60_000 - newest
    const move = (t: string | null | undefined) => (t ? new Date(Date.parse(t) + shift).toISOString() : t ?? null)
    for (const d of data.deliveries) {
      d.createdAt = move(d.createdAt); d.loadedAt = move(d.loadedAt); d.unloadedAt = move(d.unloadedAt)
      if (d.receipt) d.receipt.confirmedAt = move(d.receipt.confirmedAt)
    }
    for (const p of data.points ?? []) {
      p.lastCollection = move(p.lastCollection); p.lastSupply = move(p.lastSupply)
    }
  }

  // ═══ Field records (deliveries) — skip ids already present ═══
  const importDeliveries = (list: unknown): number => {
    if (!Array.isArray(list)) return 0
    const known = new Set(useDataStore.getState().deliveries.map(d => d.id))
    let added = 0
    for (const d of list as DeliveryRecord[]) {
      if (!d?.id || known.has(d.id)) continue
      addDelivery({ ...d, pendingSync: false })
      added++
    }
    return added
  }

  // ═══ Institutions are derived from station contracts, so NGO accounts see them ═══
  const institutionsFromStations = (list: Station[]): Institution[] => {
    const map = new Map<string, Institution>()
    for (const st of list) for (const inst of st.institutions ?? []) {
      const prev = map.get(inst.id)
      const contract = { stationId: st.id, trucks: inst.trucks }
      if (prev) {
        prev.stationIds.push(st.id); prev.trucks += inst.trucks; prev.contracts = [...(prev.contracts ?? []), contract]
      } else map.set(inst.id, { ...inst, stationIds: [st.id], contracts: [contract] })
    }
    return [...map.values()]
  }

  // ═══ Import ═══
  const handleImport = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string)
        rebaseDemoDates(data)
        const findNeigh = useMapStore.getState().findNeighborhood
        let n = 0
        let skipped = 0

        const filterItems = (list: any[]) => {
          if (!findNeigh) return list
          return list.filter(item => {
            if (findNeigh(item.lat || 0, item.lng || 0)) return true
            skipped++
            return false
          })
        }

        let importedStations: any[] = []
        let importedPoints: any[] = []

        if (data.stations?.length) { 
          const valid = filterItems(data.stations)
          setStations(valid); importedStations = valid; n += valid.length 
          setInstitutions(institutionsFromStations(valid))
        }
        if (data.points?.length) { 
          const valid = filterItems(data.points)
          setPoints(valid); importedPoints = valid; n += valid.length 
        }
        if (data.exclusionZones?.length) { 
          const valid = filterItems(data.exclusionZones as ExclusionZone[])
          setExclusionZones(valid); n += valid.length 
        }
        n += importDeliveries(data.deliveries)
        if (Array.isArray(data) && data[0]?.lat) {
          const valid = filterItems(data)
          if (data[0].dailyCapacity !== undefined) { setStations(valid); importedStations = valid; n += valid.length }
          else { setPoints(valid); importedPoints = valid; n += valid.length }
        }

        if (skipped > 0) {
          addNotification(`تم استيراد ${n} عنصر، وتجاهل ${skipped} خارج النطاق`, 'info')
        } else {
          addNotification(`تم استيراد ${n} عنصر`, 'info')
        }

        // Background sync with Supabase in batches
        if (importedStations.length > 0 || importedPoints.length > 0) {
          bulkImportAsync(importedStations, importedPoints)
        }
      } catch { addNotification('خطأ في قراءة ملف JSON', 'error') }
    }
    reader.readAsText(file); e.target.value = ''
  }, [setStations, setPoints, setExclusionZones, addNotification])

  // ═══ Clean exclusion zones for export (remove Leaflet objects) ═══
  const cleanZones = () => exclusionZones.map(({ circle, ...rest }) => rest)

  // ═══ Export All Data (stations + points + exclusion zones) ═══
  const doExportAll = () => {
    const data = {
      exportDate: new Date().toISOString(),
      stations: stations.map(({ marker, latlng, ...r }) => r),
      points: points.map(({ marker, latlng, ...r }) => r),
      exclusionZones: cleanZones(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    dl(blob, `naqaasync_all_${Date.now()}.json`)
    addNotification(`تم تصدير البيانات (${stations.length} محطة، ${points.length} نقطة، ${exclusionZones.length} منطقة خطر)`, 'success')
  }
  const dl = (blob: Blob, name: string) => { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u) }

  // ═══ OSM Search ═══
  const searchOSM = async () => {
    if (!osmQuery.trim()) return; setOsmLoading(true)
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(osmQuery + ' Gaza')}&format=json&limit=8&accept-language=ar`)
      const data: OsmResult[] = await res.json(); setOsmResults(data)
      if (!data.length) addNotification('لا توجد نتائج', 'warning')
    } catch { addNotification('خطأ في الاتصال', 'error') }
    setOsmLoading(false)
  }

  const addOsmAs = (r: OsmResult, as: 'station' | 'point') => {
    const lat = +r.lat
    const lng = +r.lon
    const findNeigh = useMapStore.getState().findNeighborhood
    const findGov = useMapStore.getState().findGovernorate
    
    const neigh = findNeigh ? findNeigh(lat, lng) : null
    if (!neigh) {
      addNotification('النقطة المختار في OSM يقع خارج حدود العمل (الأحياء المعتمدة)', 'warning')
      return
    }

    const gov = findGov ? (findGov(lat, lng) || 'غير محدد') : 'غير محدد'
    const name = r.display_name.split(',')[0]

    if (as === 'station') {
      createStationAsync({
        id: `stn_osm_${Date.now()}`, name, lat, lng,
        governorate: gov, neighborhood: neigh, dailyCapacity: 0, usedCapacity: 0, remainingCapacity: 0,
        institutions: [], trucks: 0,
      }).then(ok => addNotification(ok ? `تمت إضافة "${name}"` : `حُفظت "${name}" محلياً`, ok ? 'success' : 'warning'))
    } else {
      createPointAsync({
        id: `pt_osm_${Date.now()}`, name, type: 'residential' as const, lat, lng,
        governorate: gov, neighborhood: neigh, population: 0, demand: TRUCK_CAPACITY,
        capacity: TRUCK_CAPACITY, currentFill: 0, remainingCapacity: TRUCK_CAPACITY,
        totalReceived: 0, status: 'critical', lastSupply: null, stationId: null,
        visitedByTrucks: [], missedCount: 0,
        reservedBy: null, reservedAt: null, reservedUntil: null, reservationStatus: 'available',
      }).then(ok => addNotification(ok ? `تمت إضافة "${name}"` : `حُفظت "${name}" محلياً`, ok ? 'success' : 'warning'))
    }
    flyTo?.(lat, lng)
  }

  // ═══ File Drop ═══
  const onFileDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (!file?.name.endsWith('.json')) { addNotification('يرجى إسقاط ملف JSON', 'warning'); return }
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const d = JSON.parse(ev.target?.result as string)
        rebaseDemoDates(d)
        const findNeigh = useMapStore.getState().findNeighborhood
        let c = 0
        let skipped = 0

        const filterItems = (list: any[]) => {
          if (!findNeigh) return list
          return list.filter(item => {
            if (findNeigh(item.lat || 1, item.lng || 1)) return true // Fallback for zones that might have lat/lng but 0
            skipped++
            return false
          })
        }

        let importedStations: any[] = []
        let importedPoints: any[] = []
        if (d.stations) { const v = filterItems(d.stations); setStations(v); importedStations = v; c += v.length }
        if (d.points) { const v = filterItems(d.points); setPoints(v); importedPoints = v; c += v.length }
        if (d.exclusionZones) { const v = filterItems(d.exclusionZones as ExclusionZone[]); setExclusionZones(v); c += v.length }
        c += importDeliveries(d.deliveries)
        
        if (skipped > 0) {
          addNotification(`تم استيراد ${c} عنصر، وتجاهل ${skipped} خارج النطاق`, 'info')
        } else {
          addNotification(`تم استيراد ${c} عنصر`, 'info')
        }

        // Background sync with Supabase
        if (importedStations.length > 0 || importedPoints.length > 0) {
          bulkImportAsync(importedStations, importedPoints)
        }
      } catch { addNotification('خطأ في تنسيق الملف المسحب', 'error') }
    }
    reader.readAsText(file)
  }

  // ═══ Item being edited (opened from the stations / sites lists) ═══
  const targetStation = editTarget?.kind === 'station' ? stations.find(s => s.id === editTarget.id) : undefined
  const targetPoint = editTarget?.kind === 'point' ? points.find(p => p.id === editTarget.id) : undefined

  if (targetStation || targetPoint) {
    const isStation = !!targetStation
    const item = (targetStation ?? targetPoint)!
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => setEditTarget(null)} style={{
            display: 'flex', alignItems: 'center', gap: 4, padding: '5px 8px', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)', background: 'none', color: 'var(--text-muted)', cursor: 'pointer',
            fontFamily: 'inherit', fontSize: '0.74rem',
          }}>
            <ArrowRight size={13} /> رجوع
          </button>
          <div style={{ flex: 1, fontSize: '0.8rem', fontWeight: 700 }}>{isStation ? 'تعديل محطة' : 'تعديل نقطة'}</div>
          <SmBtn icon={<Crosshair size={13} />} tip="عرض على الخريطة" onClick={() => flyTo?.(item.lat, item.lng)} />
          <SmBtn icon={<Trash2 size={13} />} tip="حذف" onClick={() => handleDelete(item.id, isStation ? 'station' : 'point')} danger />
        </div>
        {targetStation && (
          <StationForm key={targetStation.id} station={targetStation}
            onUpdate={u => { updateStationAsync(targetStation.id, u).then(saved) }} />
        )}
        {targetPoint && (
          <PointForm key={targetPoint.id} point={targetPoint}
            onUpdate={u => { updatePointAsync(targetPoint.id, u).then(saved) }} />
        )}
      </div>
    )
  }

  return (
    <div onDragOver={e => e.preventDefault()} onDrop={onFileDrop} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Tabs */}
      <div role="tablist" style={{ display: 'flex', gap: 4, padding: 3, borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
        <button role="tab" aria-selected={tab === 'tools'} style={tabSt(tab === 'tools')} onClick={() => setTab('tools')}>
          <Wrench size={13} /> الأدوات
        </button>
        <button role="tab" aria-selected={tab === 'contracts'} style={tabSt(tab === 'contracts')} onClick={() => setTab('contracts')}>
          <Building2 size={13} /> المؤسسات
        </button>
      </div>

      {tab === 'tools' && (
        <>
          <Section title="إضافة على الخريطة">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <ToolBtn icon={<Factory size={18} />} label="محطة"
                active={mode === 'station'} onClick={() => activateMode('station')} />
              <ToolBtn icon={<MapPin size={18} />} label="نقطة توزيع"
                active={mode === 'point'} onClick={() => activateMode('point')} />
              <ToolBtn icon={<AlertTriangle size={18} />} label="منطقة خطر"
                active={mode === 'zone_rect'} onClick={() => activateMode('zone_rect')} />
              <ToolBtn icon={<Ban size={18} />} label="إغلاق شارع"
                active={mode === 'zone_street'} onClick={() => { activateMode('zone_street'); useMapStore.getState().setLayerVisibility('streets', true) }} />
            </div>
          </Section>

          <Section title="بحث عن نقطة">
            <div style={{ display: 'flex', gap: 6 }}>
              <input value={osmQuery} onChange={e => setOsmQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && searchOSM()}
                placeholder="اسم مكان في غزة"
                aria-label="بحث عن نقطة"
                style={{ ...inputSt, flex: 1 }}
              />
              <button onClick={searchOSM} disabled={osmLoading} style={{
                padding: '7px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--primary)', color: '#fff',
                border: 'none', fontWeight: 600, fontSize: '0.76rem', cursor: 'pointer',
                fontFamily: 'inherit', opacity: osmLoading ? 0.6 : 1,
                display: 'flex', alignItems: 'center', gap: 4,
              }}><Globe size={13} /> {osmLoading ? '...' : 'بحث'}</button>
            </div>
            {osmResults.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                {osmResults.map(r => (
                  <div key={r.place_id} style={{
                    display: 'flex', alignItems: 'center', gap: 6, padding: '7px 10px',
                    borderBottom: '1px solid var(--border)', fontSize: '0.76rem',
                  }}>
                    <div style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text)' }}>
                      {r.display_name.split(',')[0]}
                    </div>
                    <SmBtn icon={<Crosshair size={12} />} tip="عرض" onClick={() => flyTo?.(+r.lat, +r.lon)} />
                    <SmBtn icon={<Plus size={12} />} tip="إضافة كنقطة" onClick={() => addOsmAs(r, 'point')} />
                    <SmBtn icon={<Factory size={12} />} tip="إضافة كمحطة" onClick={() => addOsmAs(r, 'station')} />
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="استيراد وتصدير">
            <input ref={fileRef} type="file" accept=".json,.csv" onChange={handleImport} style={{ display: 'none' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <ActionBtn icon={<Upload size={14} />} label="استيراد" onClick={() => fileRef.current?.click()} />
              <ActionBtn icon={<Download size={14} />} label="تصدير" onClick={doExportAll} />
            </div>
            <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>يمكن أيضًا إسقاط ملف JSON هنا</div>
          </Section>

          <Section title="منطقة الخطر">
            {!showClearConfirm ? (
              <button onClick={() => { setShowClearConfirm(true); setClearConfirmText('') }} style={{
                padding: '8px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 600,
                fontFamily: 'inherit', cursor: 'pointer', background: 'transparent',
                border: '1px solid var(--danger)', color: 'var(--danger)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: '100%',
              }}>
                <Trash2 size={15} /> مسح كل البيانات
              </button>
            ) : (
              <div style={{
                background: 'var(--danger-soft)', border: '1px solid var(--danger)',
                borderRadius: 'var(--radius-md)', padding: 12, display: 'flex', flexDirection: 'column', gap: 10,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--danger)', fontSize: '0.78rem', fontWeight: 700 }}>
                  <AlertTriangle size={16} /> سيُحذف كل شيء نهائيًا
                </div>
                <div>
                  <div style={lblSt}>اكتب «تأكيد» للمتابعة</div>
                  <input
                    value={clearConfirmText}
                    onChange={e => setClearConfirmText(e.target.value)}
                    placeholder="تأكيد"
                    autoFocus
                    aria-label="اكتب تأكيد"
                    style={{ ...inputSt, textAlign: 'center', fontWeight: 700 }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    disabled={clearConfirmText !== 'تأكيد'}
                    onClick={() => {
                      clearAllAsync()
                      // Reset map layers and boundaries to default
                      const mapStore = useMapStore.getState()
                      mapStore.setLayerVisibility('gov', true)
                      mapStore.setLayerVisibility('neigh', true)
                      mapStore.setLayerVisibility('bufferZone', true)
                      mapStore.setLayerVisibility('streets', false)
                      mapStore.map?.flyToBounds([[31.2, 34.2], [31.6, 34.6]], { duration: 1.5 })
                      addNotification('تم مسح كل البيانات', 'success')
                      setShowClearConfirm(false)
                      setClearConfirmText('')
                    }}
                    style={{
                      flex: 1, padding: '8px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 700,
                      fontFamily: 'inherit', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      cursor: clearConfirmText === 'تأكيد' ? 'pointer' : 'not-allowed',
                      background: clearConfirmText === 'تأكيد' ? 'var(--danger)' : 'transparent',
                      color: clearConfirmText === 'تأكيد' ? '#fff' : 'var(--danger)',
                      opacity: clearConfirmText === 'تأكيد' ? 1 : 0.5,
                    }}
                  >
                    <Trash2 size={14} /> مسح نهائي
                  </button>
                  <button
                    onClick={() => { setShowClearConfirm(false); setClearConfirmText('') }}
                    style={{
                      padding: '8px 14px', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 600,
                      fontFamily: 'inherit', cursor: 'pointer', background: 'var(--bg-card)',
                      border: '1px solid var(--border)', color: 'var(--text)',
                    }}
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}
          </Section>
        </>
      )}

      {tab === 'contracts' && (
        <ContractsTab
          institutions={institutions}
          stations={stations}
          onAdd={addInstitution}
          onRemove={removeInstitution}
          addNotification={addNotification}
        />
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════════
   Sub-Components
   ═══════════════════════════════════════════════ */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}>{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{children}</div>
    </div>
  )
}

function ToolBtn({ icon, label, active, onClick }: {
  icon: React.ReactNode; label: string; active: boolean; onClick: () => void
}) {
  return (
    <button onClick={onClick} aria-pressed={active} style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
      padding: '12px 8px', borderRadius: 'var(--radius-md)', cursor: 'pointer',
      fontFamily: 'inherit', transition: 'background-color 0.15s, border-color 0.15s',
      background: active ? 'var(--primary-soft)' : 'var(--bg-elevated)',
      border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
      color: active ? 'var(--primary)' : 'var(--text)',
    }}>
      {icon}
      <span style={{ fontSize: '0.72rem', fontWeight: 600 }}>{label}</span>
    </button>
  )
}

function ActionBtn({ icon, label, onClick, muted }: { icon: React.ReactNode; label: string; onClick: () => void; muted?: boolean }) {
  return (
    <button onClick={onClick} style={{
      padding: '8px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.73rem', fontWeight: 600,
      fontFamily: 'inherit', cursor: 'pointer', transition: 'all 0.2s',
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      color: muted ? 'var(--text-muted)' : 'var(--text)',
      display: 'flex', alignItems: 'center', gap: 5,
    }}>{icon} {label}</button>
  )
}

function SmBtn({ icon, tip, onClick, danger }: { icon: React.ReactNode; tip: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={e => { e.stopPropagation(); onClick() }} title={tip} style={{
      width: 26, height: 26, borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: danger ? 'var(--danger-soft)' : 'transparent',
      border: `1px solid ${danger ? 'var(--danger)' : 'var(--glass-border)'}`,
      color: danger ? 'var(--danger)' : 'var(--text)', cursor: 'pointer', transition: 'all 0.2s', flexShrink: 0,
    }}>{icon}</button>
  )
}

function EmptyMsg({ text }: { text: string }) {
  return <div style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)', fontSize: '0.8rem' }}>{text}</div>
}

/* ─── Edit forms (one item, opened from the lists) ─── */
function StationForm({ station, onUpdate }: { station: Station; onUpdate: (u: Partial<Station>) => void }) {
  const [name, setName] = useState(station.name)
  const [capacity, setCapacity] = useState(station.dailyCapacity)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div>
        <div style={lblSt}>الاسم</div>
        <input value={name} onChange={e => setName(e.target.value)} onBlur={() => name !== station.name && onUpdate({ name })} style={inputSt} />
      </div>
      <div>
        <div style={lblSt}>السعة اليومية (لتر)</div>
        <input type="number" min={0} value={capacity} onChange={e => setCapacity(+e.target.value)}
          onBlur={() => capacity !== station.dailyCapacity && onUpdate({ dailyCapacity: capacity })} style={inputSt} />
      </div>
      <ReadOnlyMeta items={[
        ['المحافظة', station.governorate || 'غير محدد'],
        ['الشاحنات المتعاقدة', String(station.trucks)],
        ['الإحداثيات', `${station.lat.toFixed(5)}, ${station.lng.toFixed(5)}`],
      ]} />
    </div>
  )
}

function PointForm({ point, onUpdate }: { point: Point; onUpdate: (u: Partial<Point>) => void }) {
  const [name, setName] = useState(point.name)
  const [demand, setDemand] = useState(point.demand)
  const [pop, setPop] = useState(point.population)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
      <div style={{ gridColumn: '1 / -1' }}>
        <div style={lblSt}>الاسم</div>
        <input value={name} onChange={e => setName(e.target.value)} onBlur={() => name !== point.name && onUpdate({ name })} style={inputSt} />
      </div>
      <div>
        <div style={lblSt}>النوع</div>
        <select value={point.type} onChange={e => onUpdate({ type: e.target.value as Point['type'] })} style={{ ...inputSt, cursor: 'pointer' }}>
          {Object.entries(TYPE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
      <div>
        <div style={lblSt}>الحالة</div>
        <select value={point.status} onChange={e => onUpdate({ status: e.target.value as Point['status'] })} style={{ ...inputSt, cursor: 'pointer' }}>
          <option value="critical">حرج</option>
          <option value="warning">تحذير</option>
          <option value="supplied">تم التوزيع</option>
        </select>
      </div>
      <div>
        <div style={lblSt}>الكمية (لتر)</div>
        <input type="number" min={0} value={demand} onChange={e => setDemand(+e.target.value)}
          onBlur={() => demand !== point.demand && onUpdate({ demand })} style={inputSt} />
      </div>
      <div>
        <div style={lblSt}>السكان</div>
        <input type="number" min={0} value={pop} onChange={e => setPop(+e.target.value)}
          onBlur={() => pop !== point.population && onUpdate({ population: pop })} style={inputSt} />
      </div>
      <div style={{ gridColumn: '1 / -1' }}>
        <ReadOnlyMeta items={[
          ['النقطة', [point.governorate, point.neighborhood].filter(Boolean).join(' — ') || 'غير محدد'],
          ['الإحداثيات', `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`],
        ]} />
      </div>
    </div>
  )
}

function ReadOnlyMeta({ items }: { items: [string, string][] }) {
  return (
    <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 12px', fontSize: '0.72rem',
      padding: '8px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)' }}>
      {items.map(([k, v]) => (
        <div key={k} style={{ display: 'contents' }}>
          <dt style={{ color: 'var(--text-muted)' }}>{k}</dt>
          <dd style={{ margin: 0, color: 'var(--text)' }} className="tabular">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/* ─── Contracts Tab (Institution Management) ─── */
function ContractsTab({ institutions, stations, onAdd, onRemove, addNotification }: {
  institutions: Institution[]; stations: Station[]
  onAdd: (inst: Institution) => void; onRemove: (id: string) => void
  addNotification: (msg: string, type?: 'warning' | 'success' | 'error' | 'info') => void
}) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [selectedInstId, setSelectedInstId] = useState('')
  const [selectedStationId, setSelectedStationId] = useState('')
  const [truckCount, setTruckCount] = useState(1)

  // Group contracts by institution
  const contractsByInst = useMemo(() => {
    const map = new Map<string, { inst: Institution; stationContracts: { stationId: string; stationName: string; trucks: number; contractId: string }[] }>()
    
    stations.forEach(st => {
      st.institutions?.forEach(inst => {
        if (!map.has(inst.name)) {
          map.set(inst.name, { inst, stationContracts: [] })
        }
        map.get(inst.name)!.stationContracts.push({
          stationId: st.id,
          stationName: st.name,
          trucks: inst.trucks,
          contractId: inst.id,
        })
      })
    })
    return Array.from(map.values())
  }, [stations, institutions])

  const handleAdd = () => {
    if (!selectedInstId || !selectedStationId || truckCount < 1) {
      addNotification('يرجى ملء جميع الحقول', 'warning')
      return
    }

    const inst = institutions.find(i => i.id === selectedInstId)
    if (!inst) {
      addNotification('المؤسسة غير موجودة', 'error')
      return
    }

    onAdd({
      id: `inst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: inst.name,
      trucks: truckCount,
      color: inst.color,
      stationIds: [selectedStationId],
    })

    addNotification(`تم ربط ${inst.name} بالمحطة (${truckCount} شاحنة)`, 'success')
    setShowAddForm(false)
    setTruckCount(1)
  }

  return (
    <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text)' }}>
          التعاقدات ({contractsByInst.length} مؤسسة)
        </div>
        <button onClick={() => setShowAddForm(!showAddForm)} style={{
          padding: '5px 12px', borderRadius: 'var(--radius-sm)', fontSize: '0.72rem', fontWeight: 600,
          fontFamily: 'inherit', cursor: 'pointer', transition: 'all 0.2s',
          background: showAddForm ? 'var(--bg-elevated)' : 'rgba(16,185,129,0.1)',
          border: `1px solid ${showAddForm ? 'var(--glass-border)' : 'rgba(16,185,129,0.4)'}`,
          color: showAddForm ? 'var(--text-muted)' : '#10b981',
          display: 'flex', alignItems: 'center', gap: 4,
        }}>
          {showAddForm ? <><X size={12} /> إلغاء</> : <><Plus size={12} /> إضافة تعاقد</>}
        </button>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div style={{
          padding: 12, borderRadius: 'var(--radius-md)', background: 'rgba(16,185,129,0.04)',
          border: '1.5px solid rgba(16,185,129,0.2)', animation: 'fadeIn 0.2s',
          display: 'flex', flexDirection: 'column', gap: 8,
        }}>
          <div>
            <div style={lblSt}>المؤسسة</div>
            <select value={selectedInstId} onChange={e => setSelectedInstId(e.target.value)}
              style={{ ...inputSt, cursor: 'pointer' }}>
              <option value="">— اختر مؤسسة —</option>
              {institutions.map(i => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </select>
          </div>
          <div>
            <div style={lblSt}>المحطة</div>
            <select value={selectedStationId} onChange={e => setSelectedStationId(e.target.value)}
              style={{ ...inputSt, cursor: 'pointer' }}>
              <option value="">— اختر محطة —</option>
              {stations.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.governorate || 'غير محدد'})</option>
              ))}
            </select>
          </div>
          <div>
            <div style={lblSt}>عدد الشاحنات</div>
            <input type="number" min={1} value={truckCount} onChange={e => setTruckCount(+e.target.value)} style={inputSt} />
          </div>
          <button onClick={handleAdd} style={{
            padding: '8px 12px', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 700,
            fontFamily: 'inherit', cursor: 'pointer', transition: 'all 0.2s',
            background: '#10b981', border: 'none', color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
          }}>
            <Check size={14} /> تأكيد التعاقد
          </button>

          {institutions.length === 0 && (
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', padding: 8 }}>
              لا توجد مؤسسات مسجلة حالياً
            </div>
          )}
        </div>
      )}

      {/* Contracts List */}
      {contractsByInst.length === 0 ? (
        <EmptyMsg text="لا توجد تعاقدات" />
      ) : (
        contractsByInst.map(({ inst, stationContracts }) => (
          <div key={inst.name} style={{
            borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)',
            border: '1.5px solid var(--glass-border)', overflow: 'hidden',
          }}>
            {/* Institution header */}
            <div style={{
              padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8,
              borderBottom: '1px solid var(--glass-border)',
              background: `${inst.color}08`,
            }}>
              <div style={{
                width: 10, height: 10, borderRadius: '50%', background: inst.color, flexShrink: 0,
              }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '0.82rem', color: inst.color }}>{inst.name}</div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  {stationContracts.length} محطة · {stationContracts.reduce((s, c) => s + c.trucks, 0)} شاحنة إجمالاً
                </div>
              </div>
            </div>

            {/* Station contracts */}
            {stationContracts.map(contract => (
              <div key={contract.contractId} style={{
                padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8,
                borderBottom: '1px solid var(--glass-border)',
                fontSize: '0.75rem',
              }}>
                <Factory size={12} color="#8b5cf6" style={{ flexShrink: 0 }} />
                <div style={{ flex: 1, color: 'var(--text)' }}>{contract.stationName}</div>
                <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Truck size={11} /> {contract.trucks}
                </div>
                <SmBtn icon={<Trash2 size={11} />} tip="إزالة التعاقد" onClick={() => {
                  onRemove(contract.contractId)
                  addNotification(`تم إلغاء تعاقد ${inst.name} مع ${contract.stationName}`, 'info')
                }} danger />
              </div>
            ))}
          </div>
        ))
      )}

      {/* Summary */}
      <div style={{
        padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)',
        border: '1px solid var(--border)', fontSize: '0.72rem',
        color: 'var(--text-muted)', textAlign: 'center',
      }}>
        مسارات العمل تعتمد على شاحنات المؤسسات المتعاقدة
      </div>
    </div>
  )
}
