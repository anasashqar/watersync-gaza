/**
 * WaterSync — Unified App Header + Toolbar
 * شريط موحد واحد — شعار + أدوات + أزرار العرض
 */
import { useUIStore } from "@/stores/useUIStore";
import { useMapStore } from "@/stores/useMapStore";
import { useDataStore } from "@/stores/useDataStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { calculateMDCVRP } from "@/lib/engine/mdcvrp";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Route,
  Moon,
  Sun,
  Map as MapIcon,
  LayoutDashboard,
  FileText,
  Factory,
  MapPin,
  AlertTriangle,
  X,
  Droplets,
  FileSignature,
  LogOut,
  ChevronDown,
} from "lucide-react";

interface ToolbarProps {
  onOpenDashboard?: () => void;
  onOpenReports?: () => void;
}

export function AppToolbar({
  onOpenDashboard,
  onOpenReports,
}: ToolbarProps) {
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const addNotification = useUIStore((s) => s.addNotification);

  const role = useAuthStore((s) => s.role);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const institutionId = useAuthStore((s) => s.institutionId);
  const openContractManager = useAuthStore((s) => s.openContractManager);
  const isAdmin = role === "admin";
  const isNGO = role === "ngo";

  const setMode = useMapStore((s) => s.setMode);
  const mode = useMapStore((s) => s.mode);
  const graph = useMapStore((s) => s.graph);
  const findGovernorate = useMapStore((s) => s.findGovernorate);

  const stations = useDataStore((s) => s.stations);
  const points = useDataStore((s) => s.points);
  const exclusionZones = useDataStore((s) => s.exclusionZones);
  const institutions = useDataStore((s) => s.institutions);
  const currentInst = institutions.find((n) => n.id === institutionId) || institutions[0];
  const setTrips = useDataStore((s) => s.setTrips);
  const incrementDistribution = useDataStore((s) => s.incrementDistribution);
  const setPoints = useDataStore((s) => s.setPoints);


  const handleCalculate = () => {
    if (stations.length === 0)
      return addNotification("أضف محطة تعبئة أولاً", "warning");
    if (points.length === 0)
      return addNotification("أضف نقاط توزيع أولاً", "warning");
    const totalInstitutions = stations.reduce(
      (sum, s) => sum + s.institutions.length,
      0,
    );
    if (totalInstitutions === 0)
      return addNotification("أضف مؤسسات للمحطات أولاً", "warning");

    // For NGOs: filter stations to only those the NGO has contracted with
    let inputStations = [...stations];
    let inputPoints = [...points];
    if (isNGO && institutionId) {
      // Only use stations that have this institution
      inputStations = stations.filter(st =>
        st.institutions.some(inst => inst.id === institutionId)
      ).map(st => ({
        ...st,
        // Keep only this institution's data in the station
        institutions: st.institutions.filter(inst => inst.id === institutionId),
        trucks: st.institutions.filter(inst => inst.id === institutionId).reduce((s, i) => s + i.trucks, 0),
      }));
      if (inputStations.length === 0)
        return addNotification("لا توجد تعاقدات محطات بعد", "warning");
    }

    const bufferZoneFeature = useMapStore.getState().bufferZoneFeature;

    const result = calculateMDCVRP({
      stations: inputStations,
      points: inputPoints,
      exclusionZones,
      graph,
      findGovernorate,
      bufferZoneFeature,
    });

    if (isNGO && institutionId) {
      // NGO mode: only show this institution's trips, store activeNGOFilter
      const ngoTrips = result.trips.filter((t: any) => t.institution?.id === institutionId);
      setTrips(ngoTrips);
      // Set the active NGO distribution filter
      useDataStore.getState()._setActiveNGOFilter(institutionId);
    } else {
      // Admin mode: show all trips
      setTrips(result.trips);
      useDataStore.getState()._setActiveNGOFilter(null);
    }
    setPoints([...points]);
    incrementDistribution();

    if (result.unservedPoints.length > 0) {
      addNotification(
        `${result.trips.length} مسار | غير مغطى: ${result.unservedPoints.length}`,
        "warning",
      );
    } else {
      const tripCount = isNGO ? result.trips.filter((t: any) => t.institution?.id === institutionId).length : result.trips.length;
      addNotification(`تم تخطيط ${tripCount} مسار`, "success");
    }
  };

  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the user menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  const path = location.pathname;
  const roleLabel = isAdmin ? "مدير النظام" : isNGO ? "مؤسسة" : "سائق";
  const orgLabel = isAdmin ? "مجلس الخدمات المشترك" : currentInst?.name ?? "";
  const initials = (user?.name ?? "؟").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");

  const views = [
    { key: "/", label: "الخريطة", icon: <MapIcon size={16} />, show: true, onClick: () => navigate("/") },
    { key: "/dashboard", label: "لوحة التحكم", icon: <LayoutDashboard size={16} />, show: isAdmin, onClick: () => onOpenDashboard?.() },
    { key: "/reports", label: "التقارير", icon: <FileText size={16} />, show: true, onClick: () => onOpenReports?.() },
  ];

  return (
    <header className="shell-header">
      {/* ═══ Brand ═══ */}
      <div className="shell-brand">
        <div className="shell-brand-mark"><Droplets size={17} /></div>
        <div>
          <div className="shell-brand-name">WaterSync</div>
          <div className="shell-brand-sub">توزيع المياه في الأزمات</div>
        </div>
      </div>

      {/* ═══ Views ═══ */}
      <nav className="shell-tabs" aria-label="العروض">
        {views.filter((v) => v.show).map((v) => (
          <button
            key={v.key}
            className="shell-tab"
            aria-current={path === v.key ? "page" : undefined}
            onClick={v.onClick}
          >
            {v.icon} {v.label}
          </button>
        ))}
      </nav>

      <div className="shell-sep" />

      {/* ═══ Tools ═══ */}
      {isNGO && (
        <button className="shell-tab" onClick={() => openContractManager()}>
          <FileSignature size={15} /> التعاقدات
        </button>
      )}

      <div className="shell-spacer" />

      {/* ═══ Route Planning — primary action ═══ */}
      {(isAdmin || isNGO) && (
        <button className="shell-cta" onClick={handleCalculate}>
          <Route size={16} /> تخطيط المسارات
        </button>
      )}

      <div className="shell-sep" />

      {/* ═══ User menu ═══ */}
      {user && (
        <div className="shell-user-wrap" ref={menuRef}>
          <button
            className="shell-user"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span className="shell-avatar">{initials}</span>
            <span>
              <span className="shell-user-name" style={{ display: "block" }}>{user.name}</span>
              <span className="shell-user-role" style={{ display: "block" }}>
                {user.name === roleLabel ? orgLabel || roleLabel : roleLabel}
              </span>
            </span>
            <ChevronDown size={14} style={{ opacity: 0.6 }} />
          </button>
          {menuOpen && (
            <div className="shell-menu" role="menu">
              <div className="shell-menu-head">
                <strong>{user.name}</strong>
                <span>{roleLabel}{orgLabel ? ` · ${orgLabel}` : ""}</span>
              </div>
              <button className="shell-menu-item" role="menuitem" onClick={() => { setMenuOpen(false); toggleTheme(); }}>
                {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
                {theme === "dark" ? "المظهر الفاتح" : "المظهر الداكن"}
              </button>
              <button className="shell-menu-item danger" role="menuitem" onClick={logout}>
                <LogOut size={15} /> تسجيل الخروج
              </button>
            </div>
          )}
        </div>
      )}

      {/* ═══ Placement mode (admin) ═══ */}
      {isAdmin && mode && (
        <div className="shell-mode" role="status">
          <span className="shell-mode-dot" />
          {mode === "station" ? <Factory size={14} /> : mode === "point" ? <MapPin size={14} /> : <AlertTriangle size={14} />}
          <span>
            {mode === "station" && "انقر لإضافة محطات تعبئة"}
            {mode === "point" && "انقر لإضافة نقاط توزيع"}
            {mode === "zone_rect" && "اسحب لرسم مناطق خطر"}
            {mode === "zone_street" && "انقر على الشوارع لإغلاقها"}
          </span>
          <kbd className="shell-kbd">Esc</kbd>
          <span style={{ opacity: 0.7 }}>للإنهاء</span>
          <button onClick={() => setMode(null)} aria-label="إلغاء">
            <X size={13} />
          </button>
        </div>
      )}
    </header>
  );
}
