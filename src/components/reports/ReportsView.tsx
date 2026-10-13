/**
 * WaterSync — Reports View
 * تقارير رسمية قابلة للطباعة، مصممة حسب فئة المستخدم:
 *  - الإدارة (المجلس): ملخص عام، المؤسسات، المحطات، النقاط الحرجة، سجلات التسليم، مناطق الخطر، تقرير مؤسسة
 *  - المؤسسة: ملخص المؤسسة، النقاط، المسارات، سجلات التسليم، أداء السائقين
 *  - السائق: تقرير الوردية
 */
import { useState, useMemo } from "react";
import { useDataStore } from "@/stores/useDataStore";
import { useFitZoom } from "@/lib/useFitZoom";
import { useAuthStore } from "@/stores/useAuthStore";

import type { Station, Point, Trip, DeliveryRecord } from "@/types";
import {
  aggregateInstitutions, byGovernorate, deliveredLiters, deliveriesSince, deliveryLiters, fmtNum, fmtPct,
  institutionSites, siteProgress, stationLoads, sum, validDeliveries,
  type AggregatedInstitution, type SiteProgress,
} from "@/lib/metrics";
import { Printer, Droplets } from "lucide-react";

/* ─── Formatting ─── */
const fmt = fmtNum;
const fmtDate = (d: string | Date) => new Date(d).toLocaleDateString("en-GB");
const fmtTime = (d: string | Date) =>
  new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const pct = fmtPct;
const place = (p: Point) => [p.governorate, p.neighborhood].filter(Boolean).join(" — ");

const POINT_STATUS: Record<string, { label: string; color: string }> = {
  supplied: { label: "تم التزويد", color: "var(--success)" },
  warning: { label: "تحذير", color: "var(--warning)" },
  critical: { label: "حرج", color: "var(--danger)" },
};

const deliveredLitersOf = deliveredLiters;

/* ─── Report catalog per role ─── */
type ReportKey =
  | "overview" | "institutions" | "stations" | "critical" | "deliveries" | "zones" | "institution"
  | "ngo_summary" | "ngo_points" | "ngo_trips" | "ngo_deliveries" | "ngo_drivers"
  | "driver_shift";

const CATALOG: Record<"admin" | "ngo" | "driver", { key: ReportKey; label: string }[]> = {
  admin: [
    { key: "overview", label: "الملخص العام" },
    { key: "institutions", label: "المؤسسات" },
    { key: "critical", label: "النقاط الحرجة" },
    { key: "deliveries", label: "سجلات التسليم" },
    { key: "institution", label: "تقرير مؤسسة" },
  ],
  ngo: [
    { key: "ngo_summary", label: "ملخص المؤسسة" },
    { key: "ngo_deliveries", label: "سجلات التسليم" },
    { key: "ngo_drivers", label: "السائقون" },
  ],
  driver: [{ key: "driver_shift", label: "تقرير الوردية" }],
};

/** Short code per report, used in the printed reference number */
const REF_CODE: Record<ReportKey, string> = {
  overview: "OV", institutions: "IN", stations: "ST", critical: "CR", deliveries: "DL", zones: "ZN", institution: "IR",
  ngo_summary: "NS", ngo_points: "NP", ngo_trips: "NT", ngo_deliveries: "ND", ngo_drivers: "DR", driver_shift: "SH",
};

const pad = (n: number) => String(n).padStart(2, "0");
const refNumber = (key: ReportKey, d: Date) =>
  `WS-${REF_CODE[key]}-${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;

const PERIODS = [
  { days: 1, label: "اليوم" },
  { days: 7, label: "آخر 7 أيام" },
  { days: 30, label: "آخر 30 يومًا" },
  { days: 0, label: "كل الفترات" },
];

/* ─── Main View ─── */
export function ReportsView() {
  const stations = useDataStore((s) => s.stations);
  const points = useDataStore((s) => s.points);
  const trips = useDataStore((s) => s.trips);
  const deliveries = useDataStore((s) => s.deliveries);
  const zones = useDataStore((s) => s.exclusionZones);

  const role = useAuthStore((s) => s.role);
  const user = useAuthStore((s) => s.user);
  const userInstitutionId = useAuthStore((s) => s.institutionId);
  const currentNGO = useAuthStore((s) => s.getCurrentNGO());

  const catalog = CATALOG[role] ?? CATALOG.driver;
  const [reportKey, setReportKey] = useState<ReportKey>(catalog[0].key);
  const [periodDays, setPeriodDays] = useState(role === "driver" ? 1 : 0);

  const registered = useDataStore((s) => s.institutions);
  const institutions = useMemo(() => aggregateInstitutions(stations, registered), [stations, registered]);
  const [pickedInstId, setPickedInstId] = useState(institutions[0]?.id ?? "");

  // Institution in scope: fixed for NGO/driver, picked for admin
  const scopeInstId = role === "admin" ? pickedInstId || institutions[0]?.id || "" : userInstitutionId ?? "";
  const scopeInst: AggregatedInstitution | null =
    institutions.find((i) => i.id === scopeInstId) ??
    (scopeInstId ? { id: scopeInstId, name: currentNGO?.nameAr ?? "—", totalTrucks: 0, stationIds: [] } : null);

  // Period filter applies to field records only; site progress is current state (all records)
  const periodDeliveries = useMemo(() => deliveriesSince(deliveries, periodDays), [deliveries, periodDays]);
  const progress = useMemo(() => siteProgress(points, deliveries), [points, deliveries]);

  const instName = (id: string | null) => (id ? institutions.find((i) => i.id === id)?.name ?? "—" : "—");
  const reportLabel = catalog.find((r) => r.key === reportKey)?.label ?? "";
  const issuedAt = new Date();
  const refNo = refNumber(reportKey, issuedAt);

  // Explicit period dates — a printed report never says just "all periods"
  const periodRange = useMemo(() => {
    const today = fmtDate(issuedAt);
    if (periodDays) {
      const from = new Date();
      from.setDate(from.getDate() - (periodDays - 1));
      return periodDays === 1 ? today : `${fmtDate(from)} – ${today}`;
    }
    const first = deliveries.reduce<string | null>((m, d) => (!m || d.createdAt < m ? d.createdAt : m), null);
    return first ? `${fmtDate(first)} – ${today}` : `حتى ${today}`;
  }, [periodDays, deliveries]); // eslint-disable-line react-hooks/exhaustive-deps

  const issuer = role === "admin" ? "مجلس الخدمات المشترك · لجنة الطوارئ المركزية" : scopeInst?.name ?? "";
  const subject =
    role === "driver" ? user?.name ?? "" :
    role === "admin" && reportKey === "institution" ? scopeInst?.name ?? "" :
    "";

  const ctx: Ctx = {
    stations, points, trips, zones, institutions, progress,
    deliveries: periodDeliveries, allDeliveries: deliveries, instName, scopeInst, user,
  };

  // Paper scales to the viewport height — no page scroll for a full report
  const { outerRef, innerRef } = useFitZoom<HTMLDivElement, HTMLDivElement>(0.75, [reportKey]);

  return (
    <div className="rpt-root">
      <style>{REPORT_CSS}</style>

      {/* ── Toolbar: report, scope, period — then print ── */}
      <div className="rpt-toolbar">
        {catalog.length > 1 && (
          <select className="rpt-select" value={reportKey} onChange={(e) => setReportKey(e.target.value as ReportKey)}>
            {catalog.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
          </select>
        )}
        {role === "admin" && reportKey === "institution" && (
          <select className="rpt-select" value={scopeInstId} onChange={(e) => setPickedInstId(e.target.value)}>
            {institutions.length === 0 && <option value="">لا توجد مؤسسات</option>}
            {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        )}
        <select className="rpt-select" value={periodDays} onChange={(e) => setPeriodDays(Number(e.target.value))}>
          {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.label}</option>)}
        </select>
        <span style={{ flex: 1 }} />
        <button className="rpt-btn" onClick={() => window.print()}>
          <Printer size={15} /> طباعة
        </button>
      </div>

      {/* ── Paper ── */}
      <div className="rpt-scroll" ref={outerRef}>
        <div className="rpt-paper" ref={innerRef}>
          <header className="rpt-head">
            <div className="rpt-letter">
              <div className="rpt-brand">
                <div className="rpt-logo"><Droplets size={20} /></div>
                <div>
                  <div className="rpt-org">WaterSync — منصة توزيع المياه في الأزمات</div>
                  {issuer && <div className="rpt-issuer">{issuer}</div>}
                </div>
              </div>
              <dl className="rpt-ref">
                <div><dt>المرجع</dt><dd>{refNo}</dd></div>
                <div><dt>الإصدار</dt><dd>{fmtDate(issuedAt)} · {fmtTime(issuedAt)}</dd></div>
              </dl>
            </div>
            <div className="rpt-titlebar">
              <div>
                <h1 className="rpt-title">{reportLabel}</h1>
                {subject && <div className="rpt-subject">{subject}</div>}
              </div>
              <div className="rpt-period">
                <span>الفترة</span>
                <strong>{periodRange}</strong>
              </div>
            </div>
          </header>

          <ReportBody reportKey={reportKey} ctx={ctx} />

          <footer className="rpt-foot">
            <span>WaterSync — منصة توزيع المياه في الأزمات</span>
            <span>{refNo}</span>
            {user?.name && <span>أعدّه: {user.name}</span>}
          </footer>
        </div>
      </div>
    </div>
  );
}

/* ─── Report context ─── */
interface Ctx {
  stations: Station[];
  points: Point[];
  trips: Trip[];
  zones: unknown[];
  institutions: AggregatedInstitution[];
  /** Current per-site state, from all field records */
  progress: SiteProgress[];
  /** Field records within the selected period */
  deliveries: DeliveryRecord[];
  allDeliveries: DeliveryRecord[];
  instName: (id: string | null) => string;
  scopeInst: AggregatedInstitution | null;
  user: { id: string; name: string } | null;
}

function ReportBody({ reportKey, ctx }: { reportKey: ReportKey; ctx: Ctx }) {
  switch (reportKey) {
    case "overview": return <AdminOverview ctx={ctx} />;
    case "institutions": return <AdminInstitutions ctx={ctx} />;
    case "critical": return <CriticalPoints ctx={ctx} />;
    case "deliveries": return <DeliveriesReport ctx={ctx} list={ctx.deliveries} showInstitution />;
    case "institution":
    case "ngo_summary":
      return ctx.scopeInst ? <InstitutionSummary ctx={ctx} inst={ctx.scopeInst} /> : <Empty text="لا توجد مؤسسة" />;
    case "ngo_deliveries":
      return <DeliveriesReport ctx={ctx} list={ctx.deliveries.filter((d) => d.institutionId === ctx.scopeInst?.id)} />;
    case "ngo_drivers":
      return <DriversReport ctx={ctx} />;
    case "driver_shift":
      return <DriverShift ctx={ctx} />;
    default:
      return null;
  }
}

/* ─── Scope helpers ─── */

const driverLabel = (d: DeliveryRecord, trips: Trip[]) =>
  trips.find((t) => t.id === d.tripId)?.driverName || d.driverId || "—";

/* ══════════════ ADMIN ══════════════ */

function AdminOverview({ ctx }: { ctx: Ctx }) {
  const { progress, stations, allDeliveries, deliveries, institutions } = ctx;
  const estimated = sum(progress, (s) => s.estimated);
  const delivered = sum(progress, (s) => s.delivered);
  const remaining = sum(progress, (s) => s.remaining);
  const critical = progress.filter((s) => !s.served && s.point.status === "critical").length;
  const govs = useMemo(() => byGovernorate(progress), [progress]);
  const loads = useMemo(() => stationLoads(stations, allDeliveries), [stations, allDeliveries]);

  // Period activity (field records within the selected period)
  const periodValid = validDeliveries(deliveries);
  const periodTons = deliveredLitersOf(deliveries);
  const periodSites = new Set(periodValid.map((d) => d.pointId)).size;
  const byInst = institutions
    .map((inst) => {
      const del = deliveries.filter((d) => d.institutionId === inst.id);
      return { inst, count: validDeliveries(del).length, liters: deliveredLitersOf(del) };
    })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.liters - a.liters);

  const topGov = govs.find((g) => g.remaining > 0);

  return (
    <div className="rpt-cols">
      <div>
        <Lead>
          سُلّم {fmt(delivered)} لتر من أصل {fmt(estimated)} لتر مقدّرة في النقاط المسجلة ({progress.length})،
          بنسبة إنجاز {pct(delivered, estimated)}، ويتبقى {fmt(remaining)} لتر.{" "}
          {critical > 0
            ? <>النقاط الحرجة المفتوحة: {critical}{topGov && <>، وأكبر كمية متبقية في محافظة {topGov.governorate} ({fmt(topGov.remaining)} لتر)</>}.</>
            : "لا توجد نقاط حرجة مفتوحة."}{" "}
          خلال الفترة سُجّلت عمليات توزيع ({periodValid.length}) بإجمالي {fmt(periodTons)} لتر.
        </Lead>

        <Section title="الوضع الحالي" caption="حتى تاريخ الإصدار">
          <KeyFigures items={[
            { label: "الكمية المقدّرة", value: fmt(estimated), unit: "لتر" },
            { label: "تم تسليمه", value: fmt(delivered), unit: "لتر", meter: estimated > 0 ? delivered / estimated : 0, sub: `الإنجاز ${pct(delivered, estimated)}` },
            { label: "المتبقي", value: fmt(remaining), unit: "لتر" },
            { label: "نقاط حرجة", value: String(critical), sub: `من ${progress.length} نقطة`, tone: critical > 0 ? "danger" : undefined },
          ]} />

          <SubHead>حسب المحافظة</SubHead>
          {govs.length === 0 ? <Empty text="لا توجد نقاط" /> : (
            <Table
              headers={["المحافظة", "النقاط", "حرجة", "المتبقي (لتر)", "الإنجاز"]}
              numeric={[1, 2, 3]}
              rows={govs.map((g) => [g.governorate, g.sites, g.critical, fmt(g.remaining), <Bar value={g.delivered} total={g.estimated} />])}
              footer={["الإجمالي", progress.length, critical, fmt(remaining), <Bar value={delivered} total={estimated} />]}
            />
          )}
        </Section>
      </div>

      <div>
        <Section title="المحطات" caption="الإشغال اليوم">
          {loads.length === 0 ? <Empty text="لا توجد محطات" /> : (
            <Table
              headers={["المحطة", "المحافظة", "السعة (لتر/يوم)", "الوارد اليوم (لتر)", "الإشغال"]}
              numeric={[2, 3]}
              rows={loads.map(({ station: st, receivedToday }) => [
                st.name, st.governorate || "—", fmt(st.dailyCapacity), fmt(receivedToday),
                <Bar value={receivedToday} total={st.dailyCapacity} warnAbove={0.7} dangerAbove={0.9} />,
              ])}
            />
          )}
        </Section>

        <Section title="خلال الفترة" caption="سجلات التسليم الميدانية المؤكدة">
          <KeyFigures items={[
            { label: "عمليات التسليم", value: fmt(periodValid.length) },
            { label: "الكمية المجموعة", value: fmt(periodTons), unit: "لتر" },
            { label: "النقاط المخدومة", value: fmt(periodSites) },
            { label: "المؤسسات العاملة", value: fmt(byInst.length) },
          ]} />

          <SubHead>حسب المؤسسة</SubHead>
          {byInst.length === 0 ? <Empty text="لا توجد عمليات توزيع في هذه الفترة" /> : (
            <Table
              headers={["المؤسسة", "عمليات التسليم", "الكمية (لتر)", "الحصة"]}
              numeric={[1, 2]}
              rows={byInst.map((r) => [r.inst.name, r.count, fmt(r.liters), <Bar value={r.liters} total={periodTons} />])}
              footer={["الإجمالي", periodValid.length, fmt(periodTons), ""]}
            />
          )}
        </Section>
      </div>

      <Signatures labels={["إعداد", "مراجعة", "اعتماد"]} />
    </div>
  );
}

function AdminInstitutions({ ctx }: { ctx: Ctx }) {
  const { institutions, progress, deliveries } = ctx;
  if (institutions.length === 0) return <Empty text="لا توجد مؤسسات" />;
  const rows = institutions.map((inst) => {
    const del = deliveries.filter((d) => d.institutionId === inst.id);
    return { inst, count: validDeliveries(del).length, liters: deliveredLitersOf(del), remaining: sum(institutionSites(progress, inst), (s) => s.remaining) };
  });
  return (
    <Table
      headers={["#", "المؤسسة", "الشاحنات", "عمليات التسليم", "تم تسليمه (لتر)", "المتبقي (لتر)"]}
      numeric={[0, 2, 3, 4, 5]}
      rows={rows.map((r, i) => [i + 1, r.inst.name, r.inst.totalTrucks, r.count, fmt(r.liters), fmt(r.remaining)])}
      footer={[
        "", "الإجمالي", sum(institutions, (i) => i.totalTrucks), sum(rows, (r) => r.count),
        fmt(sum(rows, (r) => r.liters)), fmt(sum(rows, (r) => r.remaining)),
      ]}
    />
  );
}

function CriticalPoints({ ctx }: { ctx: Ctx }) {
  const list = ctx.progress
    .filter((s) => !s.served && s.remaining > 0 && s.point.status !== "supplied")
    .sort((a, b) =>
      (a.point.status === "critical" ? 0 : 1) - (b.point.status === "critical" ? 0 : 1) ||
      (b.point.missedCount || 0) - (a.point.missedCount || 0) || b.remaining - a.remaining);
  if (list.length === 0) return <Empty text="لا توجد نقاط حرجة" />;
  return (
    <Table
      headers={["#", "النقطة", "الحي", "الحالة", "المتبقي (لتر)", "التفويت", "المسؤول"]}
      numeric={[0, 4, 5]}
      rows={list.map(({ point: p, remaining }, i) => [
        i + 1, p.name, place(p), <StatusText status={p.status} />,
        fmt(remaining), p.missedCount,
        p.reservedBy ? ctx.instName(p.reservedBy) : <span style={{ color: "var(--danger)" }}>غير مسند</span>,
      ])}
      footer={["", "الإجمالي", "", "", fmt(sum(list, (s) => s.remaining)), "", ""]}
    />
  );
}

/* ══════════════ INSTITUTION ══════════════ */

function InstitutionSummary({ ctx, inst }: { ctx: Ctx; inst: AggregatedInstitution }) {
  const contracted = ctx.stations.filter((s) => inst.stationIds.includes(s.id));
  const pts = institutionSites(ctx.progress, inst);
  const demand = sum(pts, (s) => s.estimated);
  const received = sum(pts, (s) => s.delivered);
  const pending = pts.filter((s) => s.remaining > 0);

  return (
    <div className="rpt-cols">
      <div>
        <Lead>
          توزيعت المؤسسة {fmt(received)} لتر من أصل {fmt(demand)} لتر في نقاطها ({pts.length})، بنسبة إنجاز {pct(received, demand)}،
          ويتبقى {fmt(sum(pts, (s) => s.remaining))} لتر في نقاط قيد العمل ({pending.length}).
        </Lead>
        <KeyFigures items={[
          { label: "الشاحنات", value: fmt(inst.totalTrucks) },
          { label: "النقاط", value: fmt(pts.length) },
          { label: "تم تسليمه", value: fmt(received), unit: "لتر", meter: demand > 0 ? received / demand : 0, sub: `الإنجاز ${pct(received, demand)}` },
          { label: "المتبقي", value: fmt(sum(pts, (s) => s.remaining)), unit: "لتر" },
        ]} />

        <Section title="التعاقدات">
          {contracted.length === 0 ? <Empty text="لا توجد تعاقدات" /> : (
            <Table
              headers={["المحطة", "المنطقة", "الشاحنات"]}
              numeric={[2]}
              rows={contracted.map((st) => [st.name, st.governorate, st.institutions.find((x) => x.id === inst.id)?.trucks ?? 0])}
              footer={["الإجمالي", "", inst.totalTrucks]}
            />
          )}
        </Section>
      </div>

      <div>
        <Section title="نقاط قيد العمل">
          {pending.length === 0 ? <Empty text="لا توجد نقاط متبقية" /> : (
            <Table
              headers={["#", "النقطة", "الحي", "المتبقي (لتر)", "الحالة"]}
              numeric={[0, 3]}
              rows={pending.map(({ point: p, remaining }, i) => [i + 1, p.name, place(p), fmt(remaining), <StatusText status={p.status} />])}
              footer={["", "الإجمالي", "", fmt(sum(pending, (s) => s.remaining)), ""]}
            />
          )}
        </Section>
      </div>
    </div>
  );
}

function DriversReport({ ctx }: { ctx: Ctx }) {
  const del = ctx.deliveries.filter((d) => d.institutionId === ctx.scopeInst?.id);
  const groups = useMemo(() => {
    const m = new Map<string, DeliveryRecord[]>();
    for (const d of validDeliveries(del)) {
      const k = driverLabel(d, ctx.trips);
      m.set(k, [...(m.get(k) ?? []), d]);
    }
    return [...m.entries()].sort((a, b) => deliveredLitersOf(b[1]) - deliveredLitersOf(a[1]));
  }, [del, ctx.trips]);

  if (groups.length === 0) return <Empty text="لا توجد سجلات للفترة" />;
  return (
    <Table
      headers={["#", "السائق", "عمليات التسليم", "الكمية (لتر)", "آخر عملية"]}
      numeric={[0, 2, 3]}
      rows={groups.map(([name, list], i) => {
        const last = list.reduce((a, b) => (a.createdAt > b.createdAt ? a : b));
        return [i + 1, name, list.length, fmt(deliveredLitersOf(list)), `${fmtDate(last.createdAt)} ${fmtTime(last.createdAt)}`];
      })}
      footer={["", "الإجمالي", validDeliveries(del).length, fmt(deliveredLitersOf(del)), ""]}
    />
  );
}

/* ══════════════ DRIVER ══════════════ */

function DriverShift({ ctx }: { ctx: Ctx }) {
  const { user, scopeInst } = ctx;
  const myTrips = ctx.trips.filter((t) =>
    (user && t.driverName === user.name) || (!t.driverName && scopeInst && t.institutionId === scopeInst.id));
  const myDel = validDeliveries(ctx.deliveries.filter((d) =>
    d.driverId === user?.id || (d.institutionId === scopeInst?.id && myTrips.some((t) => t.id === d.tripId))));
  const stops = myTrips.flatMap((t) => t.stops);
  const doneIds = new Set(myDel.map((d) => d.pointId));
  const done = stops.filter((s) => doneIds.has(s.id)).length;

  return (
    <>
      <KeyFigures items={[
        { label: "الوقفات", value: fmt(stops.length) },
        { label: "المنجزة", value: fmt(done), meter: stops.length > 0 ? done / stops.length : 0, sub: `الإنجاز ${pct(done, stops.length)}` },
        { label: "الكمية", value: fmt(deliveredLitersOf(myDel)), unit: "لتر" },
      ]} />

      <Section title="الوقفات">
        {stops.length === 0 ? <Empty text="لا توجد مسارات مسندة" /> : (
          <Table
            headers={["#", "النقطة", "الكمية (لتر)", "الحالة"]}
            numeric={[0, 2]}
            rows={stops.map((s, i) => [
              i + 1, s.name, fmt(s.demand),
              doneIds.has(s.id)
                ? <span style={{ color: "var(--primary)", fontWeight: 600 }}>منجز</span>
                : <span style={{ color: "var(--text-muted)" }}>متبقٍ</span>,
            ])}
          />
        )}
      </Section>

      <Signatures labels={["توقيع السائق", "توقيع المشرف"]} />
    </>
  );
}

/* ══════════════ SHARED ══════════════ */

function DeliveriesReport({ ctx, list, showInstitution }: { ctx: Ctx; list: DeliveryRecord[]; showInstitution?: boolean }) {
  const valid = validDeliveries(list);
  const sorted = [...valid].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const headers = ["التاريخ", "النقطة", ...(showInstitution ? ["المؤسسة"] : []), "السائق", "الكمية (لتر)"];
  const tonsCol = headers.length - 1;
  return (
    <>
      <KeyFigures items={[
        { label: "عمليات التسليم", value: fmt(valid.length) },
        { label: "الكمية المجموعة", value: fmt(deliveredLitersOf(list)), unit: "لتر" },
        { label: "النقاط المخدومة", value: fmt(new Set(valid.map((d) => d.pointId)).size) },
      ]} />
      <Section title="السجلات">
        {sorted.length === 0 ? <Empty text="لا توجد سجلات للفترة" /> : (
          <Table
            headers={headers}
            numeric={[tonsCol]}
            rows={sorted.map((d) => [
              `${fmtDate(d.createdAt)} ${fmtTime(d.createdAt)}`,
              ctx.points.find((p) => p.id === d.pointId)?.name ?? "—",
              ...(showInstitution ? [ctx.instName(d.institutionId)] : []),
              driverLabel(d, ctx.trips),
              fmt(deliveryLiters(d)),
            ])}
            footer={headers.map((_, i) => (i === 0 ? "الإجمالي" : i === tonsCol ? fmt(deliveredLitersOf(list)) : ""))}
          />
        )}
      </Section>
    </>
  );
}

/* ─── Primitives ─── */
function StatusText({ status }: { status: string }) {
  const s = POINT_STATUS[status];
  return <span style={{ color: s?.color, fontWeight: 600 }}>{s?.label ?? status}</span>;
}

function Section({ title, caption, children }: { title: string; caption?: string; children: React.ReactNode }) {
  return (
    <section className="rpt-section">
      <h2 className="rpt-h2">
        {title}
        {caption && <span className="rpt-h2-caption">{caption}</span>}
      </h2>
      {children}
    </section>
  );
}

function SubHead({ children }: { children: React.ReactNode }) {
  return <h3 className="rpt-h3">{children}</h3>;
}

/** One-paragraph conclusion shown under the report heading */
function Lead({ children }: { children: React.ReactNode }) {
  return <p className="rpt-lead">{children}</p>;
}

interface Figure {
  label: string;
  value: string;
  unit?: string;
  /** Secondary line under the value */
  sub?: string;
  /** Ratio in [0, 1] drawn as a thin bar */
  meter?: number;
  tone?: "danger";
}

/** Key figures as one ruled strip — each fact appears once */
function KeyFigures({ items }: { items: Figure[] }) {
  return (
    <div className="rpt-kf">
      {items.map((f) => (
        <div key={f.label} className="rpt-kf-cell">
          <div className="rpt-kf-label">{f.label}</div>
          <div className="rpt-kf-value" style={f.tone ? { color: `var(--${f.tone})` } : undefined}>
            {f.value}
            {f.unit && <span className="rpt-kf-unit">{f.unit}</span>}
          </div>
          {f.meter !== undefined && (
            <div className="rpt-kf-meter"><span style={{ width: `${Math.min(1, f.meter) * 100}%` }} /></div>
          )}
          {f.sub && <div className="rpt-kf-sub">{f.sub}</div>}
        </div>
      ))}
    </div>
  );
}

/** Inline ratio cell: thin bar + percentage */
function Bar({ value, total, warnAbove, dangerAbove }: { value: number; total: number; warnAbove?: number; dangerAbove?: number }) {
  const r = total > 0 ? Math.min(1, value / total) : 0;
  const color = dangerAbove !== undefined && r > dangerAbove ? "var(--danger)"
    : warnAbove !== undefined && r > warnAbove ? "var(--warning)" : "var(--primary)";
  return (
    <span className="rpt-bar">
      <span className="rpt-bar-track"><span style={{ width: `${r * 100}%`, background: color }} /></span>
      <span className="rpt-bar-num">{pct(value, total)}</span>
    </span>
  );
}

function Signatures({ labels }: { labels: string[] }) {
  return (
    <div className="rpt-sign" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
      {labels.map((l) => (
        <div key={l} className="rpt-sign-cell">
          <strong>{l}</strong>
          <span className="rpt-sign-line" />
          <small>الاسم والتوقيع</small>
        </div>
      ))}
    </div>
  );
}

function Table({ headers, rows, footer, numeric = [] }: {
  headers: string[];
  rows: React.ReactNode[][];
  footer?: React.ReactNode[];
  numeric?: number[];
}) {
  const cls = (i: number) => (numeric.includes(i) ? "num" : undefined);
  return (
    <div className="rpt-table-wrap">
      <table className="rpt-table">
        <thead><tr>{headers.map((h, i) => <th key={i} className={cls(i)}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci} className={cls(ci)}>{c}</td>)}</tr>)}
        </tbody>
        {footer && <tfoot><tr>{footer.map((c, i) => <td key={i} className={cls(i)}>{c}</td>)}</tr></tfoot>}
      </table>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rpt-empty">{text}</div>;
}

/* ─── Styles ─── */
const REPORT_CSS = `
/* Full view under the app header — replaces the map, never stacks on it */
.rpt-root { position: fixed; top: var(--shell-header-h); bottom: 0; left: 0; right: 0; z-index: 1050;
  display: flex; flex-direction: column; background: var(--bg-dark); color: var(--text); direction: rtl;
  font-family: inherit; animation: fadeIn 0.15s ease; }
.rpt-toolbar { display: flex; align-items: center; gap: 8px; min-height: 52px; padding: 8px 24px; flex-shrink: 0;
  flex-wrap: wrap; background: var(--bg-card); border-bottom: 1px solid var(--border); }
.rpt-toolbar .rpt-select { min-width: 170px; }
.rpt-select { padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-dark);
  color: var(--text); font-family: inherit; font-size: 0.82rem; max-width: 60vw; }
.rpt-btn { display: flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: var(--radius-sm); cursor: pointer;
  border: none; background: var(--primary); color: #fff; font-family: inherit; font-size: 0.82rem; font-weight: 600; }
.rpt-btn:hover { filter: brightness(1.08); }
.rpt-icon-btn:hover { background: var(--bg-hover); }
.rpt-icon-btn { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;
  border: none; border-radius: var(--radius-sm); background: transparent; color: var(--text-muted); cursor: pointer; }
.rpt-scroll { flex: 1; min-height: 0; overflow: auto; padding: 16px; }
.rpt-paper { max-width: 1240px; margin: 0 auto; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-sm);
  padding: 22px 22px 16px; counter-reset: rpt-sec; }

/* Letterhead */
.rpt-head { margin-bottom: 18px; }
.rpt-letter { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap;
  padding-bottom: 12px; border-bottom: 3px double var(--text-muted); }
.rpt-brand { display: flex; align-items: center; gap: 10px; }
.rpt-logo { width: 38px; height: 38px; border-radius: var(--radius-md); background: var(--primary-soft); color: var(--primary);
  display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.rpt-org { font-size: 0.82rem; font-weight: 700; }
.rpt-issuer { font-size: 0.72rem; color: var(--text-muted); margin-top: 2px; }
.rpt-ref { margin: 0; display: grid; gap: 2px; font-size: 0.7rem; }
.rpt-ref div { display: flex; gap: 8px; justify-content: flex-end; }
.rpt-ref dt { color: var(--text-muted); }
.rpt-ref dd { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; direction: ltr; }
.rpt-titlebar { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; padding-top: 14px; }
.rpt-title { font-size: 1.35rem; font-weight: 800; margin: 0; line-height: 1.3; }
.rpt-subject { font-size: 0.82rem; color: var(--text-muted); margin-top: 2px; }
.rpt-period { display: flex; flex-direction: column; align-items: flex-end; gap: 1px; font-size: 0.7rem; color: var(--text-muted); }
.rpt-period strong { font-size: 0.82rem; color: var(--text); font-variant-numeric: tabular-nums; }

/* Conclusion */
.rpt-lead { margin: 0 0 6px; padding: 12px 14px; font-size: 0.84rem; line-height: 1.9; color: var(--text-main);
  background: var(--bg-elevated); border-radius: var(--radius-sm); }

/* Sections — numbered like an official document */
.rpt-section { margin-top: 26px; }
.rpt-h2 { counter-increment: rpt-sec; display: flex; align-items: baseline; gap: 10px; margin: 0 0 10px;
  font-size: 0.95rem; font-weight: 800; }
.rpt-h2::before { content: counter(rpt-sec) "."; color: var(--primary); font-variant-numeric: tabular-nums; }
.rpt-h2-caption { font-size: 0.7rem; font-weight: 500; color: var(--text-muted); }
.rpt-h3 { margin: 18px 0 6px; font-size: 0.78rem; font-weight: 700; color: var(--text-muted); }

/* Key figures — one ruled strip */
.rpt-kf { display: flex; flex-wrap: wrap; border-top: 2px solid var(--text); border-bottom: 1px solid var(--border); margin-top: 12px; }
.rpt-kf-cell { flex: 1 1 110px; padding: 10px 14px 12px; }
.rpt-kf-cell + .rpt-kf-cell { border-inline-start: 1px solid var(--border); }
.rpt-kf-label { font-size: 0.7rem; font-weight: 600; color: var(--text-muted); }
.rpt-kf-value { display: flex; align-items: baseline; gap: 4px; margin-top: 4px; font-size: 1.35rem; font-weight: 800;
  line-height: 1.15; font-variant-numeric: tabular-nums; }
.rpt-kf-unit { font-size: 0.72rem; font-weight: 500; color: var(--text-muted); }
.rpt-kf-meter { height: 4px; margin-top: 8px; border-radius: var(--radius-xs); background: var(--bg-elevated); overflow: hidden; }
.rpt-kf-meter span { display: block; height: 100%; background: var(--primary); }
.rpt-kf-sub { margin-top: 4px; font-size: 0.68rem; color: var(--text-muted); font-variant-numeric: tabular-nums; }

/* Inline ratio */
.rpt-bar { display: inline-flex; align-items: center; gap: 8px; min-width: 0; width: 100%; }
.rpt-bar-track { flex: 1; min-width: 20px; height: 5px; border-radius: var(--radius-xs); background: var(--bg-elevated); overflow: hidden; }
.rpt-bar-track span { display: block; height: 100%; }
.rpt-bar-num { min-width: 34px; text-align: left; font-variant-numeric: tabular-nums; font-weight: 600; }

/* Tables */
.rpt-table-wrap { overflow-x: auto; }
.rpt-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
.rpt-table th, .rpt-table td { padding: 7px 10px; text-align: right; white-space: nowrap; border-bottom: 1px solid var(--border); }
.rpt-table thead th { color: var(--text-muted); font-weight: 700; font-size: 0.72rem; border-bottom: 1.5px solid var(--text); }
.rpt-table tbody tr:last-child td { border-bottom: none; }
.rpt-table tfoot td { font-weight: 700; border-top: 1.5px solid var(--text); border-bottom: none; }
.rpt-table .num { text-align: left; font-variant-numeric: tabular-nums; }
.rpt-empty { padding: 16px; text-align: center; color: var(--text-muted); font-size: 0.78rem;
  border: 1px dashed var(--border); border-radius: var(--radius-sm); }

/* Sign-off */
.rpt-sign { display: grid; gap: 32px; margin-top: 44px; font-size: 0.78rem; break-inside: avoid; }
.rpt-sign-cell { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.rpt-sign-line { align-self: stretch; height: 40px; border-bottom: 1px solid var(--text-muted); }
.rpt-sign-cell small { color: var(--text-muted); font-size: 0.66rem; }
.rpt-foot { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: 36px; padding-top: 10px;
  border-top: 1px solid var(--border); font-size: 0.68rem; color: var(--text-muted); font-variant-numeric: tabular-nums; }
@media (max-width: 700px) {
  .rpt-paper { padding: 16px 12px; }
}

/* Screen: wide layout that fits one viewport — letterhead in one row, report in two columns */
@media screen {
  .rpt-sign { display: none; }
  .rpt-foot { margin-top: 20px; }
}
@media screen and (min-width: 1100px) {
  .rpt-head { display: flex; align-items: center; gap: 24px; margin-bottom: 16px;
    padding-bottom: 12px; border-bottom: 3px double var(--text-muted); }
  .rpt-letter { display: contents; }
  .rpt-titlebar { order: 1; flex: 1; align-items: center; padding: 0 24px; border-inline: 1px solid var(--border); }
  .rpt-ref { order: 2; }
  .rpt-title { font-size: 1.2rem; }
  .rpt-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 32px; align-items: start; }
  .rpt-cols > div > :first-child { margin-top: 0; }
  .rpt-cols > .rpt-sign { grid-column: 1 / -1; }
  .rpt-section { margin-top: 20px; }
}
@media print {
  @page { size: A4; margin: 12mm; }
  body * { visibility: hidden; }
  .rpt-paper, .rpt-paper * { visibility: visible; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .rpt-root { position: static; width: auto; background: #fff; box-shadow: none; border: none; animation: none; }
  .rpt-paper { position: absolute; top: 0; right: 0; left: 0; max-width: none; border: none; border-radius: 0;
    padding: 0; background: #fff; color: #000; zoom: 1 !important; }
  .rpt-table tr { break-inside: avoid; }
}
`;
