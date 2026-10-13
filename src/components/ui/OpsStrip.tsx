/**
 * WaterSync — Operations summary (top of the side panel)
 * المؤشرات الحالية مرة واحدة فقط + قائمة التدخل مرتبة حسب الخطورة ومدة الانتظار
 */
import type { OpsState } from '@/lib/useOps'
import { useMapStore } from '@/stores/useMapStore'
import { fmtNum, fmtPct, fmtVolume, ratio, type SiteProgress } from '@/lib/metrics'
import { getStatusColor } from '@/lib/utils'

export type QueueFilter = 'critical' | 'unassigned'

export const QUEUE_TITLES: Record<QueueFilter, string> = {
  critical: 'نقاط حرجة',
  unassigned: 'نقاط غير مسندة',
}

const waitLabel = (days: number | null) =>
  days === null ? 'لم تُزوَّد' : days === 0 ? 'اليوم' : days === 1 ? 'منذ يوم' : days === 2 ? 'منذ يومين' : `منذ ${days} أيام`

export function OpsSummary({ ops, showUnassigned, queue, onQueue }: {
  ops: OpsState
  showUnassigned: boolean
  queue: QueueFilter | null
  onQueue: (q: QueueFilter | null) => void
}) {
  const toggle = (q: QueueFilter) => onQueue(queue === q ? null : q)

  const progress = fmtPct(ops.delivered, ops.estimated)

  return (
    <div className="ops-panel" role="group" aria-label="مؤشرات التشغيل">
      <div className="ops-grid">
        <div className="ops-kpi" title={`الإنجاز ${progress}`}>
          <span className="ops-label">المتبقي · {progress}</span>
          <span className="ops-value">{fmtVolume(ops.remaining).value}<span className="ops-unit">{fmtVolume(ops.remaining).unit}</span></span>
        </div>
        <button className="ops-kpi" aria-pressed={queue === 'critical'} onClick={() => toggle('critical')}>
          <span className="ops-label">حرجة</span>
          <span className={`ops-value${ops.critical > 0 ? ' danger' : ''}`}>{ops.critical}</span>
        </button>
        {showUnassigned && (
          <button className="ops-kpi" aria-pressed={queue === 'unassigned'} onClick={() => toggle('unassigned')}>
            <span className="ops-label">غير مسندة</span>
            <span className={`ops-value${ops.unassigned > 0 ? ' warn' : ''}`}>{ops.unassigned}</span>
          </button>
        )}
        <div className="ops-kpi">
          <span className="ops-label">سُلّم اليوم</span>
          <span className="ops-value">{fmtVolume(ops.deliveredToday).value}<span className="ops-unit">{fmtVolume(ops.deliveredToday).unit}</span></span>
        </div>
        <div className="ops-kpi">
          <span className="ops-label">الأسطول</span>
          <span className="ops-value">{ops.trucks}</span>
        </div>
      </div>
      <div className="ops-meter" aria-hidden><span style={{ width: `${ratio(ops.delivered, ops.estimated) * 100}%` }} /></div>
    </div>
  )
}

/** Open sites for the chosen filter, most urgent first; a row flies the map to the site */
export function InterventionQueue({ ops, filter }: { ops: OpsState; filter: QueueFilter }) {
  const flyTo = useMapStore((s) => s.flyTo)
  const instName = (id: string | null) => ops.institutions.find((i) => i.id === id)?.name
  const list = filter === 'critical'
    ? ops.queue.filter((s) => s.point.status === 'critical')
    : ops.queue.filter((s) => !s.point.reservedBy)

  if (list.length === 0) return <div className="ops-empty">لا توجد نقاط</div>
  return (
    <div className="ops-queue-list">
      {list.map((s) => (
        <QueueRow key={s.point.id} site={s} owner={instName(s.point.reservedBy)} onSelect={() => flyTo(s.point.lat, s.point.lng, 16)} />
      ))}
    </div>
  )
}

function QueueRow({ site, owner, onSelect }: { site: SiteProgress; owner?: string; onSelect: () => void }) {
  const { point: p, remaining, waitingDays } = site
  return (
    <button className="ops-row" onClick={onSelect}>
      <span className="ops-row-dot" style={{ background: getStatusColor(p.status) }} />
      <span style={{ minWidth: 0 }}>
        <span className="ops-row-name">{p.name}</span>
        <span className="ops-row-meta">
          <span>{p.governorate || '—'}</span>
          <span aria-hidden>·</span>
          <span>{waitLabel(waitingDays)}</span>
          <span aria-hidden>·</span>
          {owner ? <span>{owner}</span> : <span className="ops-tag">غير مسند</span>}
        </span>
      </span>
      <span className="ops-row-qty">
        {fmtNum(remaining)}
        <small>لتر</small>
      </span>
    </button>
  )
}
