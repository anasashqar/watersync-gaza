/**
 * WaterSync — Driver Field View
 * الواجهة الأساسية لتطبيق السائق (Capacitor) ومسار /driver على الويب
 * الرئيسية: رحلة اليوم + قائمة المهام. التنفيذ من شاشة الرحلة.
 */
import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useDataStore } from '@/stores/useDataStore'
import { useAuthStore } from '@/stores/useAuthStore'
import { useUIStore } from '@/stores/useUIStore'
import { RESERVATION_STATUS } from '@/lib/constants/colors'
import type { Point, DeliveryRecord } from '@/types'
import { getCurrentGPS, watchGPS, isNativeApp, isMobileViewport, type GPSPosition } from '@/lib/native'
import { DriverTripScreen, type DriverTripView } from './DriverTripScreen'
import * as S from './driverStyles'
import {
  X, Check, AlertTriangle, ArrowRight, Route, ChevronLeft, RefreshCw, LogOut,
} from 'lucide-react'

/* ═══════ Main Component ═══════ */
export function DriverFieldView({ onClose }: { onClose: () => void }) {
  const points = useDataStore((s) => s.points)
  const updateReservationStatus = useDataStore((s) => s.updateReservationStatus)
  const addDelivery = useDataStore((s) => s.addDelivery)
  const updateDelivery = useDataStore((s) => s.updateDelivery)
  const deliveries = useDataStore((s) => s.deliveries)
  const institutions = useDataStore((s) => s.institutions)
  const institutionId = useAuthStore((s) => s.institutionId)
  const userId = useAuthStore((s) => s.user?.id)
  const addNotification = useUIStore((s) => s.addNotification)
  const logout = useAuthStore((s) => s.logout)
  // On phones the desktop dashboard doesn't fit — offer logout instead of close
  const isPhone = isNativeApp() || isMobileViewport()

  const [confirmingPoint, setConfirmingPoint] = useState<Point | null>(null)
  const [gps, setGPS] = useState<GPSPosition | null>(null)
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [showPreview, setShowPreview] = useState(false)
  const [tripsLoading, setTripsLoading] = useState(false)
  const trips = useDataStore((s) => s.trips)

  // ── Get assigned tasks ──
  const myTasks = useMemo(() => {
    if (!institutionId) return points.filter((p) => p.reservedBy)
    return points.filter((p) => p.reservedBy === institutionId)
  }, [points, institutionId])

  const pendingTasks = useMemo(
    () => myTasks.filter((p) => p.reservationStatus === 'reserved' || p.reservationStatus === 'in_transit'),
    [myTasks]
  )

  const completedToday = useMemo(
    () => myTasks.filter((p) => p.reservationStatus === 'delivered' || p.reservationStatus === 'verified'),
    [myTasks]
  )

  const myNGO = useMemo(
    () => institutions.find((n) => n.id === institutionId) ?? null,
    [institutions, institutionId]
  )

  // Get my institution's trips
  const myTrips = useMemo(() => {
    if (!institutionId) return trips
    return trips.filter((t: any) => t.institution?.id === institutionId)
  }, [trips, institutionId])

  // ── GPS polling ──
  useEffect(() => {
    getCurrentGPS().then((pos) => pos && setGPS(pos))
    return watchGPS(setGPS)
  }, [])

  // ── Online/Offline ──
  useEffect(() => {
    const toggle = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', toggle)
    window.addEventListener('offline', toggle)
    return () => { window.removeEventListener('online', toggle); window.removeEventListener('offline', toggle) }
  }, [])

  // Trip screen is the driver's main workspace — open it once trips arrive
  const autoOpened = useRef(false)
  useEffect(() => {
    if (!autoOpened.current && myTrips.length > 0) {
      autoOpened.current = true
      setShowPreview(true)
    }
  }, [myTrips.length])

  // ── Trips: planned routes live in the local store (offline-first) ──
  const refreshTrips = useCallback(async () => {
    setTripsLoading(true)
    const count = useDataStore.getState().trips.length
    addNotification(count > 0 ? `الرحلات: ${count}` : 'لا توجد رحلات', 'info')
    setTripsLoading(false)
  }, [addNotification])

  // ── Actions ──
  const handleStartDelivery = useCallback((pointId: string) => {
    updateReservationStatus(pointId, 'in_transit')
    addNotification('انطلقت الشاحنة', 'info')
  }, [updateReservationStatus, addNotification])

  const handleArrived = useCallback((point: Point) => {
    setConfirmingPoint(point)
  }, [])

  const handleConfirmDelivery = useCallback(
    async (point: Point, receiverName: string, confirmedLiters: number, notes: string) => {
      const gpsNow = (await getCurrentGPS()) ?? gps
      const gpsCoords: [number, number] | null = gpsNow ? [gpsNow.lat, gpsNow.lng] : null
      const delivery: DeliveryRecord = {
        id: `del_${Date.now()}`,
        tripId: 'field_direct',
        pointId: point.id,
        institutionId: institutionId || 'unknown',
        driverId: userId || 'unknown',
        stationId: 'field',
        liters: confirmedLiters,
        status: 'unloaded',
        loadedAt: null,
        loadedGPS: null,
        unloadedAt: new Date().toISOString(),
        unloadedGPS: gpsCoords,
        receipt: {
          receiverName,
          confirmedLiters,
          notes: notes || '',
          confirmedAt: new Date().toISOString(),
          confirmedGPS: gpsCoords,
        },
        createdAt: new Date().toISOString(),
        pendingSync: !isOnline,
      }
      addDelivery(delivery)
      updateReservationStatus(point.id, 'delivered')

      setTimeout(() => {
        updateReservationStatus(point.id, 'verified')
        updateDelivery(delivery.id, { status: 'verified' })
        addNotification('تم التأكيد', 'success')
      }, 3000)

      setConfirmingPoint(null)
      addNotification(`تم التوزيع: ${point.name}`, 'success')
    },
    [institutionId, userId, isOnline, gps, addDelivery, updateReservationStatus, updateDelivery, addNotification]
  )

  // ══════ Collection form (above everything) ══════
  if (confirmingPoint) {
    return (
      <QuickConfirmScreen
        point={confirmingPoint}
        gps={gps}
        onConfirm={(name, tons, notes) => handleConfirmDelivery(confirmingPoint, name, tons, notes)}
        onCancel={() => setConfirmingPoint(null)}
      />
    )
  }

  // ══════ Trip screen ══════
  if (showPreview) {
    return (
      <DriverTripScreen
        trips={myTrips as DriverTripView[]}
        points={points}
        gps={gps}
        loading={tripsLoading}
        onStart={handleStartDelivery}
        onArrived={handleArrived}
        onRefresh={refreshTrips}
        onClose={() => setShowPreview(false)}
      />
    )
  }

  const stopCount = myTrips.reduce((n: number, t: any) => n + (t.stops?.length || 0), 0)

  // ══════ Home ══════
  return (
    <div style={{ ...S.screen, zIndex: 2000 }}>
      <div style={S.header}>
        <div style={{ flex: 1, minWidth: 0, paddingInlineStart: 4 }}>
          <div style={S.title}>سائق</div>
          {myNGO && <div style={{ ...S.caption, ...S.ellipsis }}>{myNGO.name}</div>}
        </div>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, ...S.caption }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: isOnline ? 'var(--success)' : '#dc2626' }} />
          {isOnline ? 'متصل' : 'غير متصل'}
        </span>
        <button
          onClick={isPhone ? logout : onClose}
          aria-label={isPhone ? 'خروج' : 'إغلاق'}
          style={S.iconBtn}
        >
          {isPhone ? <LogOut size={18} /> : <X size={18} />}
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 12px calc(20px + env(safe-area-inset-bottom))' }}>
        <div style={{ ...S.content, display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Today's trip */}
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setShowPreview(true)}
              style={{
                ...S.panel, flex: 1, minHeight: 56, padding: '8px 12px',
                display: 'flex', alignItems: 'center', gap: 12,
                cursor: 'pointer', fontFamily: 'inherit', color: 'var(--text)', textAlign: 'start',
                borderInlineStart: `3px solid ${myTrips.length > 0 ? 'var(--primary)' : 'var(--glass-border)'}`,
              }}
            >
              <Route size={20} color="var(--primary)" style={{ flexShrink: 0 }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ ...S.title, display: 'block' }}>رحلتي</span>
                <span style={{ ...S.caption, display: 'block' }}>
                  {myTrips.length > 0 ? `${myTrips.length} رحلة · ${stopCount} محطة` : 'لا توجد رحلة'}
                </span>
              </span>
              <ChevronLeft size={18} color="var(--text-muted)" />
            </button>
            <button onClick={refreshTrips} disabled={tripsLoading} aria-label="تحديث" style={{ ...S.iconBtn, height: 'auto', width: 48, background: 'var(--bg-card)' }}>
              <RefreshCw size={18} style={tripsLoading ? { animation: 'spin 1s linear infinite' } : undefined} />
            </button>
          </div>

          {/* Progress */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
              <span style={S.title}>المهام</span>
              <span style={S.caption}>{completedToday.length}/{myTasks.length} منجزة</span>
            </div>
            <div style={{ height: 3, background: 'var(--glass-border)' }}>
              <div style={{
                height: '100%', background: 'var(--success)', transition: 'width .4s',
                width: myTasks.length ? `${(completedToday.length / myTasks.length) * 100}%` : '0%',
              }} />
            </div>
          </div>

          {/* Tasks */}
          {myTasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 16px', ...S.caption, fontSize: '0.85rem' }}>
              لا توجد مهام
            </div>
          ) : (
            <>
              {pendingTasks.length > 0 && (
                <div style={{ ...S.panel, overflow: 'hidden' }}>
                  {pendingTasks.map((point, i) => (
                    <TaskRow
                      key={point.id}
                      point={point}
                      divider={i > 0}
                      onStart={() => handleStartDelivery(point.id)}
                      onArrived={() => handleArrived(point)}
                    />
                  ))}
                </div>
              )}

              {completedToday.length > 0 && (
                <div>
                  <div style={{ ...S.caption, marginBottom: 6 }}>المنجزة ({completedToday.length})</div>
                  <div style={{ ...S.panel, overflow: 'hidden' }}>
                    {completedToday.map((point, i) => (
                      <CompletedRow
                        key={point.id}
                        point={point}
                        delivery={deliveries.find((d) => d.pointId === point.id)}
                        divider={i > 0}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* ─── Task row ─── */
function TaskRow({ point, divider, onStart, onArrived }: {
  point: Point; divider: boolean; onStart: () => void; onArrived: () => void
}) {
  const inTransit = point.reservationStatus === 'in_transit'
  const status = RESERVATION_STATUS[point.reservationStatus as keyof typeof RESERVATION_STATUS]
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', minHeight: 60,
      borderTop: divider ? '1px solid var(--glass-border)' : undefined,
      borderInlineStart: inTransit ? '3px solid var(--success)' : '3px solid transparent',
    }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 700, ...S.ellipsis }}>{point.name}</div>
        <div style={{ ...S.caption, ...S.ellipsis, marginTop: 2 }}>
          {point.governorate}{point.neighborhood ? ` — ${point.neighborhood}` : ''} · {S.fmt(point.demand)} لتر
          {status && <span style={{ color: status.color }}> · {status.name}</span>}
        </div>
      </div>
      {inTransit
        ? <button onClick={onArrived} style={{ ...S.successBtn, height: 36, fontSize: '0.8rem', padding: '0 12px' }}>تأكيد</button>
        : <button onClick={onStart} style={{ ...S.outlineBtn, height: 36, fontSize: '0.8rem', padding: '0 12px' }}>بدء</button>}
    </div>
  )
}

/* ─── Completed row ─── */
function CompletedRow({ point, delivery, divider }: { point: Point; delivery?: DeliveryRecord; divider: boolean }) {
  const pending = delivery?.pendingSync
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
      borderTop: divider ? '1px solid var(--glass-border)' : undefined,
    }}>
      <Check size={16} color="var(--success)" style={{ flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 600, ...S.ellipsis }}>{point.name}</div>
        <div style={{ ...S.caption, marginTop: 2 }}>
          {S.fmt(delivery?.liters ?? point.demand)} لتر
          {delivery?.receipt?.receiverName && ` · ${delivery.receipt.receiverName}`}
        </div>
      </div>
      <span style={{ ...S.caption, color: pending ? 'var(--warning)' : 'var(--success)' }}>
        {pending ? 'قيد المزامنة' : point.reservationStatus === 'verified' ? 'مؤكّد' : 'تم التوزيع'}
      </span>
    </div>
  )
}

/* ─── Collection form ─── */
function QuickConfirmScreen({ point, gps, onConfirm, onCancel }: {
  point: Point
  gps: GPSPosition | null
  onConfirm: (name: string, liters: number, notes: string) => void
  onCancel: () => void
}) {
  const [receiverName, setReceiverName] = useState('')
  const [confirmedLiters, setConfirmedLiters] = useState(point.demand)
  const [notes, setNotes] = useState('')
  const canSubmit = receiverName.trim().length >= 2 && confirmedLiters > 0
  const now = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  return (
    <div style={{ ...S.screen, zIndex: 3500 }}>
      <div style={S.header}>
        <button onClick={onCancel} aria-label="رجوع" style={S.iconBtn}><ArrowRight size={20} /></button>
        <div style={S.title}>توثيق التسليم</div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        <div style={{ ...S.content, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ ...S.panel, padding: 12 }}>
            <div style={{ fontSize: '0.95rem', fontWeight: 800, marginBottom: 8 }}>{point.name}</div>
            <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 12px', margin: 0, fontSize: '0.78rem' }}>
              <dt style={S.caption}>المنطقة</dt>
              <dd style={{ margin: 0 }}>{point.governorate}{point.neighborhood ? ` — ${point.neighborhood}` : ''}</dd>
              <dt style={S.caption}>المتوقع</dt>
              <dd style={{ margin: 0 }}>{S.fmt(point.demand)} لتر</dd>
              <dt style={S.caption}>الوقت</dt>
              <dd style={{ margin: 0 }}><bdi>{now}</bdi></dd>
              <dt style={S.caption}>النقطة</dt>
              <dd style={{ margin: 0 }}><bdi>{gps ? `${gps.lat.toFixed(5)}, ${gps.lng.toFixed(5)}` : '—'}</bdi></dd>
            </dl>
          </div>

          <div>
            <label style={S.label}>مشرف النقطة</label>
            <input value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="الاسم" autoFocus style={S.input} />
          </div>

          <div>
            <label style={S.label}>الكمية (لتر)</label>
            <input
              value={String(confirmedLiters)} onChange={(e) => setConfirmedLiters(+e.target.value || 0)}
              type="number" inputMode="decimal" style={S.input}
            />
            {confirmedLiters < point.demand && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: '0.75rem', fontWeight: 600, color: 'var(--warning)' }}>
                <AlertTriangle size={14} /> أقل من المتوقع
              </div>
            )}
          </div>

          <div>
            <label style={S.label}>ملاحظات</label>
            <textarea
              value={notes} onChange={(e) => setNotes(e.target.value)}
              style={{ ...S.input, height: 'auto', minHeight: 72, padding: '10px 12px', resize: 'vertical' }}
            />
          </div>
        </div>
      </div>

      <div style={{ flexShrink: 0, padding: '10px 12px calc(10px + env(safe-area-inset-bottom))', background: 'var(--bg-card)', borderTop: '1px solid var(--glass-border)' }}>
        <div style={S.content}>
          <button
            onClick={() => onConfirm(receiverName, confirmedLiters, notes)}
            disabled={!canSubmit}
            style={{ ...S.successBtn, width: '100%', height: 48, opacity: canSubmit ? 1 : 0.45, cursor: canSubmit ? 'pointer' : 'not-allowed' }}
          >
            <Check size={18} /> تأكيد التسليم
          </button>
        </div>
      </div>
    </div>
  )
}
