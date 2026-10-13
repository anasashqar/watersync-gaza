/**
 * WaterSync — Collection Hubs Panel (Supply Tab) — عرض فقط
 * محطات تعبئة المياه
 * أزرار التحرير والحذف تُحال للمحرر (LayerEditorPanel)
 */
import { useState } from "react";
import { useDataStore } from "@/stores/useDataStore";
import { useMapStore } from "@/stores/useMapStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { fmtNum } from "@/lib/metrics";
import { ChevronDown, ChevronRight, Navigation, Truck, Users, Factory, Pencil } from 'lucide-react';
import { useUIStore } from "@/stores/useUIStore";

export function StationsPanel() {
  const allStations = useDataStore((s) => s.stations);
  const role = useAuthStore((s) => s.role);
  const institutionId = useAuthStore((s) => s.institutionId);
  const isNGO = role === 'ngo';
  const openEditor = useUIStore((s) => s.openEditor);
  const map = useMapStore((s) => s.map);

  // NGO view: only show stations where this NGO has contracts
  const stations = isNGO && institutionId
    ? allStations.filter(st => st.institutions.some(inst => inst.id === institutionId))
    : allStations;

  // For NGO view: filter institutions within each station to only show own
  const getVisibleInstitutions = (stationInstitutions: any[]) => {
    if (isNGO && institutionId) {
      return stationInstitutions.filter((inst: any) => inst.id === institutionId);
    }
    return stationInstitutions;
  };

  const [expandedStation, setExpandedStation] = useState<string | null>(null);

  const flyTo = (lat: number, lng: number) =>
    map?.flyTo([lat, lng], 15, { duration: 0.8 });

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      minHeight: '100%',
      background: 'var(--bg-elevated, #ffffff)',
      border: '1px solid var(--border, #e2e8f0)',
      borderRadius: 'var(--radius-sm)',
      overflow: 'clip',
    }}>
      



      {/* List Container */}
      <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-elevated, #fff)' }}>
        {stations.length === 0 ? (
          <div style={{ 
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: '48px 16px', color: 'var(--text-muted, #94a3b8)' 
          }}>
            <Factory size={36} strokeWidth={1} style={{ marginBottom: 12, opacity: 0.5 }} />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main, #475569)' }}>لا توجد محطات</span>
            <span style={{ fontSize: '0.75rem', marginTop: 4, textAlign: 'center' }}>أضف محطة عبر المحرر</span>
          </div>
        ) : (
          stations.map((station) => {
            const isExpanded = expandedStation === station.id;
            const fillPct = station.dailyCapacity > 0 ? Math.round(((station.usedCapacity ?? 0) / station.dailyCapacity) * 100) : 0;

            return (
              <div key={station.id} style={{
                borderBottom: '1px solid var(--border, rgba(0,0,0,0.05))',
              }}>
                {/* Row Header */}
                <div
                  onClick={() => setExpandedStation(isExpanded ? null : station.id)}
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
                  
                  {/* Status Indicator (Fill circle) */}
                  <div style={{ 
                    width: 12, height: 12, borderRadius: '50%', flexShrink: 0,
                    background: `conic-gradient(var(--primary, #22c55e) ${fillPct}%, var(--border, #e2e8f0) 0)` 
                  }} title={`المخطط: ${fillPct}% من السعة اليومية`} />
                  
                  {/* Info Column */}
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ 
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', 
                        fontWeight: 600, fontSize: '0.8rem', color: 'var(--text-main, #1e293b)' 
                      }}>
                        {station.name}
                      </span>
                    </div>
                    {/* Compact Subtitle */}
                    <div className="tabular" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', color: 'var(--text-muted, #64748b)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{station.governorate || 'غير محدد'}</span>
                      <span aria-hidden>·</span>
                      <span title="السعة اليومية">{fmtNum(station.dailyCapacity)} لتر/يوم</span>
                      <span aria-hidden>·</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 3 }} title="الشاحنات المتعاقدة">
                        <Truck size={11} /> {isNGO && institutionId ? getVisibleInstitutions(station.institutions).reduce((s: number, i: any) => s + i.trucks, 0) : station.trucks}
                      </span>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <button onClick={(e) => { e.stopPropagation(); flyTo(station.lat, station.lng); }} 
                      style={{
                        background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px',
                        color: 'var(--text-muted, #94a3b8)'
                      }} title="عرض">
                        <Navigation size={14} />
                    </button>
                    {role === 'admin' && (
                      <button onClick={(e) => { e.stopPropagation(); openEditor({ kind: 'station', id: station.id }); }}
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px', color: 'var(--text-muted, #94a3b8)' }}
                        title="تعديل" aria-label={`تعديل ${station.name}`}>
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
                     <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr', gap: '4px 8px',
                      fontSize: '0.75rem', marginBottom: 12, color: 'var(--text-main, #334155)'
                    }}>
                      <div style={{ color: 'var(--text-muted, #64748b)' }}>سعة المحطة</div>
                      <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                         {(station.dailyCapacity ?? 0).toLocaleString('en-US')} لتر/يوم
                         <div style={{ flex: 1, height: 4, background: 'var(--border, #e2e8f0)', borderRadius: 'var(--radius-xs)', marginLeft: 8, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${fillPct}%`, background: 'var(--primary, #22c55e)' }}></div>
                         </div>
                      </div>
                      
                      <div style={{ color: 'var(--text-muted, #64748b)' }}>تم التوزيع</div>
                      <div style={{ fontWeight: 500, color: 'var(--primary, #22c55e)' }}>{(station.usedCapacity ?? 0).toLocaleString('en-US')} لتر ({fillPct}%)</div>

                      <div style={{ color: 'var(--text-muted, #64748b)' }}>المحافظة</div>
                      <div style={{ fontWeight: 500 }}>{station.governorate?.replace('_', ' ') || '-'}</div>
                    </div>

                    {/* Institutions Dense List */}
                    <div style={{ 
                        fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary-soft, #64748b)', 
                        borderBottom: '1px solid var(--border, #e2e8f0)', paddingBottom: 4, marginBottom: 8,
                        display: 'flex', alignItems: 'center', gap: 6
                    }}>
                      <Users size={12} /> {isNGO ? 'تعاقداتي' : `المؤسسات المتعاقدة (${station.institutions.length})`}
                    </div>

                    {getVisibleInstitutions(station.institutions).map((inst: any) => (
                      <div key={inst.id} style={{ 
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '4px 8px', background: 'var(--bg-elevated, #fff)', 
                        border: '1px solid var(--border, #e2e8f0)', borderRadius: 'var(--radius-sm)', marginBottom: 4
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: 'var(--radius-xs)', background: inst.color }} />
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-main, #334155)' }}>{inst.name}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                           <span style={{ fontSize: '0.65rem', color: 'var(--text-muted, #64748b)' }}>{inst.trucks} شاحنة</span>
                        </div>
                      </div>
                    ))}

                  </div>
                )}
              </div>
            )
          })
        )}
      </div>



    </div>
  );
}
