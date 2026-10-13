/**
 * WaterSync — Enterprise Dashboard View
 * مركز عمليات توزيع المياه والتحكم
 */
import { useMemo } from 'react'
import { Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { useDataStore } from '@/stores/useDataStore'
import { useUIStore } from '@/stores/useUIStore'
import { computeMetrics, stationLoads } from '@/lib/metrics'
import { 
  Activity, MapPin, Truck, AlertTriangle, 
  CheckCircle2, ShieldAlert, BarChart2,
  Clock, Navigation, LayoutDashboard, Database
} from 'lucide-react'

ChartJS.register(
  CategoryScale, LinearScale, ArcElement, Tooltip, Legend
)

export function DashboardView() {
  const stations = useDataStore((s) => s.stations)
  const points = useDataStore((s) => s.points)
  const trips = useDataStore((s) => s.trips)

  const theme = useUIStore((s) => s.theme)
  const isDark = theme === 'dark'

  const deliveries = useDataStore((s) => s.deliveries)
  const institutions = useDataStore((s) => s.institutions)

  // ──── Operation Metrics (unified source) ────
  const ops = useMemo(
    () => computeMetrics({ stations, points, trips, deliveries, institutions }),
    [stations, points, trips, deliveries, institutions],
  )
  const loads = useMemo(() => stationLoads(stations, deliveries), [stations, deliveries])
  const metrics = {
    coverage: ops.liters.progress * 100,
    totalTonnage: ops.liters.estimated,
    totalDistance: ops.routes.distanceKm,
    avgDistance: ops.routes.count > 0 ? ops.routes.distanceKm / ops.routes.count : 0,
    totalVehicles: ops.fleet.trucks,
    served: ops.sites.served,
    warning: ops.sites.warning,
    critical: ops.sites.critical,
  }

  const statusDoughnutData = useMemo(() => {
    return {
      labels: ['مُزوَّدة', 'تحذير', 'حرج'],
      datasets: [{
        data: [metrics.served, metrics.warning, metrics.critical],
        backgroundColor: ['rgba(45,106,79,0.9)', 'rgba(183,121,31,0.9)', 'rgba(155,34,38,0.9)'],
        borderColor: isDark ? '#0f172a' : '#ffffff',
        borderWidth: 2,
        hoverOffset: 6,
      }],
    }
  }, [metrics, isDark])

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '70%',
    plugins: {
      legend: { 
        position: 'right' as const,
        labels: { color: isDark ? '#cbd5e1' : '#64748b', font: { family: 'inherit', size: 12 }, usePointStyle: true, boxWidth: 8 } 
      },
      tooltip: {
        backgroundColor: isDark ? '#1e293b' : '#ffffff',
        titleColor: isDark ? '#f8fafc' : '#0f172a',
        bodyColor: isDark ? '#cbd5e1' : '#64748b',
        borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
        borderWidth: 1,
        rtl: true,
        textDirection: 'rtl' as const,
        padding: 12,
      },
    }
  }

  const formatNumber = (num: number) => new Intl.NumberFormat('en-US').format(Math.round(num))
  
  // Theme Variables and Styles
  const primaryColor = 'var(--primary)'
  const dangerColor = 'var(--danger)'
  const successColor = 'var(--success)'

  return (
    <div className="dash-root">
      <style>{DASH_CSS}</style>

      {/* ──── Header ──── */}
      <div className="dash-header">
        <LayoutDashboard size={22} className="opacity-90" />
        <span style={{ fontSize: '1.05rem', fontWeight: 700 }}>لوحة التحكم</span>
      </div>

      {/* ──── Body: fills the viewport, panels share the remaining height ──── */}
      <div className="dash-body">
        <div className="dash-inner">

          {/* TOP LEVEL METRICS */}
          <div className="dash-kpis">
             <MiniCard label="نسبة الإنجاز" value={`${metrics.coverage.toFixed(1)}%`} icon={<CheckCircle2 size={22}/>} color={successColor} valueColor={metrics.coverage === 0 ? 'var(--danger)' : metrics.coverage < 50 ? 'var(--warning)' : 'var(--success)'} />
             <MiniCard label="إجمالي الطلب" value={`${formatNumber(metrics.totalTonnage)} لتر`} icon={<BarChart2 size={22}/>} color={primaryColor} />
             <MiniCard label="مسافة المسارات" value={`${formatNumber(metrics.totalDistance)} كم`} icon={<Navigation size={22}/>} color={primaryColor} />
             <MiniCard label="النقاط الحرجة" value={`${metrics.critical}`} icon={<ShieldAlert size={22}/>} color={dangerColor} valueColor={metrics.critical > 0 ? 'var(--danger)' : undefined} />
          </div>

          <div className="dash-main">

            {/* SITE STATUS */}
            <div className="dash-card">
              <h3 className="dash-card-title">
                <MapPin size={18} color="var(--primary)" /> حالة النقاط
              </h3>
              <div className="dash-chart">
                {points.length > 0 ? (
                  <Doughnut data={statusDoughnutData} options={chartOptions as any} />
                ) : (
                  <EmptyState text="لا توجد نقاط مسجلة" />
                )}
              </div>
            </div>

            {/* STATIONS */}
            <div className="dash-card">
              <h3 className="dash-card-title">
                <Database size={18} color="var(--primary)" /> تشغيل المحطات
              </h3>

              <div className="dash-card-body">
                  {stations.length === 0 ? (
                     <EmptyState text="لا توجد محطات مسجلة" />
                  ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ color: 'var(--text-muted)' }}>
                          <th style={{ padding: '6px 10px', fontWeight: 600 }}>المحطة</th>
                          <th style={{ padding: '6px 10px', fontWeight: 600, whiteSpace: 'nowrap' }}>السعة (لتر)</th>
                          <th style={{ padding: '6px 10px', fontWeight: 600, width: '40%' }}>الإشغال</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...loads].sort((a, b) => b.load - a.load).map(({ station: st, load }) => {
                          const usageRatio = load * 100;
                          const indicatorColor = usageRatio > 90 ? 'var(--danger)' : usageRatio > 70 ? 'var(--warning)' : 'var(--success)';
                          return (
                            <tr key={st.id}>
                              <td style={{ padding: '9px 10px', fontWeight: 700, borderBottom: '1px solid var(--glass-border)' }}>{st.name || `محطة ${st.id.substring(0,4)}`}</td>
                              <td style={{ padding: '9px 10px', color: 'var(--text-muted)', fontFamily: 'monospace', borderBottom: '1px solid var(--glass-border)' }}>{formatNumber(st.dailyCapacity)}</td>
                              <td style={{ padding: '9px 10px', borderBottom: '1px solid var(--glass-border)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <div style={{ flex: 1, height: 6, background: 'var(--bg-dark)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                                    <div style={{ width: `${Math.min(usageRatio, 100)}%`, height: '100%', background: indicatorColor, borderRadius: 'var(--radius-sm)' }} />
                                  </div>
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', minWidth: 28, fontWeight: 600, fontFamily: 'monospace' }}>{usageRatio.toFixed(0)}%</span>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  )}
              </div>
            </div>

            {/* FLEET & ALERTS */}
            <div className="dash-col">
              <div className="dash-card" style={{ flex: 'none' }}>
                <h3 className="dash-card-title">
                  <Truck size={18} color="var(--primary)" /> الأسطول
                </h3>
                <div className="dash-card-body">
                  {metrics.totalVehicles === 0 && trips.length === 0 ? (
                    <EmptyState text="لا توجد مسارات بعد" />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <ListMetric label="الشاحنات العاملة" value={metrics.totalVehicles} icon={<Truck size={16}/>} />
                      <ListMetric label="المسارات المخططة" value={trips.length} icon={<Clock size={16}/>} />
                      <ListMetric label="متوسط مسافة المسار" value={`${metrics.avgDistance.toFixed(2)} كم`} icon={<Navigation size={16}/>} />
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Alerts */}
              {metrics.critical > 0 && (
                <div style={{
                  background: 'rgba(220, 38, 38, 0.05)', border: '1px solid rgba(220, 38, 38, 0.2)',
                  borderRadius: 'var(--radius-lg)', padding: '16px 20px', display: 'flex', alignItems: 'flex-start', gap: 14
                }}>
                  <div style={{ background: 'rgba(220, 38, 38, 0.1)', padding: 10, borderRadius: 'var(--radius-md)' }}>
                    <AlertTriangle size={24} color={dangerColor} />
                  </div>
                  <div>
                    <h4 style={{ color: dangerColor, fontSize: '1.05rem', fontWeight: 700, margin: '0 0 8px 0' }}>تنبيه</h4>
                    <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--text-muted)' }}>
                      {metrics.critical} نقطة توزيع بحالة حرجة. يلزم تدخل ميداني.
                    </p>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Styles ─── */
const DASH_CSS = `
.dash-root { position: fixed; top: var(--shell-header-h); bottom: 0; left: 0; right: 0; z-index: 1050;
  display: flex; flex-direction: column; background: var(--bg-dark); color: var(--text);
  font-family: inherit; animation: fadeIn 0.2s ease; }
.dash-header { display: flex; align-items: center; gap: 12px; height: 52px; padding: 0 24px; flex-shrink: 0;
  background: var(--bg-card); border-bottom: 1px solid var(--border); }
.dash-body { flex: 1; min-height: 0; overflow: hidden; padding: 20px 24px; display: flex; justify-content: center; }
.dash-inner { width: 100%; max-width: 1400px; min-height: 0; display: grid; grid-template-rows: auto minmax(0, 1fr); gap: 16px; }
.dash-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.dash-main { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr) minmax(0, 1fr); gap: 16px; min-height: 0; }
.dash-col { display: flex; flex-direction: column; gap: 16px; min-height: 0; }
.dash-card { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden;
  background: var(--bg-card); border: 1px solid var(--glass-border); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); }
.dash-card-title { display: flex; align-items: center; gap: 8px; margin: 0; padding: 14px 20px; flex-shrink: 0;
  font-size: 1.05rem; font-weight: 700; border-bottom: 1px solid var(--glass-border); }
.dash-card-body { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 16px; }
.dash-chart { flex: 1; min-height: 0; position: relative; margin: 16px; }
/* Narrow screens stack the panels and scroll */
@media (max-width: 1000px) {
  .dash-body { overflow-y: auto; padding: 16px; }
  .dash-inner { grid-template-rows: auto auto; }
  .dash-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dash-main { grid-template-columns: minmax(0, 1fr); }
  .dash-chart { flex: none; height: 240px; }
}
`

// ─── Shared UI Components ───

function MiniCard({ label, value, icon, color, valueColor }: any) {
  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--glass-border)',
      padding: '16px 20px', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-sm)',
      display: 'flex', alignItems: 'center', gap: 16
    }}>
      <div style={{ 
        width: 44, height: 44, flexShrink: 0, borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', 
        color: color || 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        border: '1px solid var(--glass-border)'
      }}>
        {icon}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: '1.4rem', fontWeight: 800, color: valueColor || 'var(--text)', fontFamily: 'system-ui' }}>{value}</span>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>{label}</span>
      </div>
    </div>
  )
}

function ListMetric({ label, value, icon }: any) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--glass-border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-muted)' }}>
        <div style={{ color: 'var(--primary)' }}>{icon}</div>
        <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{label}</span>
      </div>
      <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text)', fontFamily: 'monospace' }}>{value}</span>
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <div style={{ width: '100%', height: '100%', minHeight: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: 'var(--text-muted)' }}>
      <Activity size={32} style={{ opacity: 0.2 }} />
      <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{text}</span>
    </div>
  )
}
