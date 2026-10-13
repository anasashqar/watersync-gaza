import { useEffect } from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { MapContainer, TileLayer } from 'react-leaflet'
import { GAZA_BOUNDS } from '@/lib/constants/geography'
import { useUIStore } from '@/stores/useUIStore'
import { useDatabaseStore } from '@/stores/useDatabaseStore'
import { useDataStore } from '@/stores/useDataStore'
import { useMapStore } from '@/stores/useMapStore'
import { MapSetup, MapClickHandler, StationsLayer, PointsLayer, RoutesLayer, ExclusionZonesLayer, GovernoratesLayer, NeighborhoodsLayer, StreetsLayer, BufferZoneLayer, SpatialAnalysisControls, SimulationLayer, OpacityPane } from '@/components/map'
import { AppToolbar } from '@/components/toolbar'
import { Sidebar } from '@/components/sidebar'
import { ToastContainer, MapBaseControls } from '@/components/ui'
import { DashboardView, ReportsView } from '@/components/reports'

import { NotificationRulesEngine } from '@/services/NotificationRulesEngine'
import { useAuthStore } from '@/stores/useAuthStore'
import { NGOContractManager } from '@/components/onboarding/NGOContractManager'
import { LoginScreen } from '@/components/auth/LoginScreen'
import { DriverFieldView } from '@/components/driver'
import { isNativeApp, isMobileViewport } from '@/lib/native'
import { isDemoNGO, getDemoNGO, DEMO_NGOS } from '@/lib/demoAccounts'

/** Current full-screen view overlay (removed for router) */
// type AppView = 'map' | 'dashboard' | 'reports' | 'driver'

/**
 * WaterSync — نظام إدارة توزيع المياه الذكي
 * Root — Two-row header + Map + Sidebar layout (matching original)
 */
function App() {
  const theme = useUIStore((s) => s.theme)
  const initDB = useDatabaseStore((s) => s.initialize)
  const navigate = useNavigate()
  const location = useLocation()
  const baseMapVisible = useMapStore((s) => s.layerVisibility.baseMap)
  const baseMapSource = useMapStore((s) => s.baseMapSource)
  const baseMapOpacity = useMapStore((s) => s.layerOpacity.baseMap ?? 1)

  const role = useAuthStore((s) => s.role)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const ngoSetupComplete = useAuthStore((s) => s.ngoSetupComplete)
  const contractManagerOpen = useAuthStore((s) => s.contractManagerOpen)
  const institutionId = useAuthStore((s) => s.institutionId)
  const institutions = useDataStore((s) => s.institutions)
  const stationsLoaded = useDataStore((s) => s.stations.length > 0)
  const isAdmin = role === 'admin'
  const isNGO = role === 'ngo'
  const isDriver = role === 'driver'
  
  // Check if NGO has existing contracts
  const ngoHasContracts = isNGO && institutionId ? institutions.some(i => i.id === institutionId) : false
  // Show initial setup only when NGO has no contracts AND setup flag is not set
  const showInitialSetup = isNGO && !ngoSetupComplete && !ngoHasContracts

  // Driver: set activeNGOFilter for block coloring + ensure sidebar is open
  useEffect(() => {
    if (!isAuthenticated || !isDriver || !institutionId) return

    // Set NGO filter so NeighborhoodsLayer colors blocks for this institution
    useDataStore.getState()._setActiveNGOFilter(institutionId)
    // Ensure sidebar is open and on trips tab (setActivePanel auto-opens sidebar)
    useUIStore.getState().setActivePanel('trips')
  }, [isAuthenticated, isDriver, institutionId])

  // Driver on a phone or inside the Capacitor app: open the mobile field view
  useEffect(() => {
    if (!isAuthenticated || !isDriver) return
    const openDriverView = () => {
      if (window.location.pathname === '/' && (isNativeApp() || isMobileViewport())) {
        navigate('/driver', { replace: true })
      }
    }
    openDriverView()
    // Re-check when the viewport crosses the phone breakpoint (rotation, devtools device mode)
    const mq = window.matchMedia('(max-width: 768px)')
    mq.addEventListener('change', openDriverView)
    return () => mq.removeEventListener('change', openDriverView)
  }, [isAuthenticated, isDriver, location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    initDB()
    
    // Load initial data
    import('@/services/DataLoaderService').then(({ DataLoaderService }) => {
      DataLoaderService.loadMainData()
    })

    // Start Notification Rules Engine
    NotificationRulesEngine.start()
    
    return () => {
      NotificationRulesEngine.stop()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ──── Seed demo NGO institution data after stations load ────
  useEffect(() => {
    if (role !== 'ngo' || !institutionId || !isDemoNGO(institutionId) || !stationsLoaded) return

    const { stations, institutions: currentInsts, addInstitution } = useDataStore.getState()
    if (currentInsts.some(i => i.id === institutionId)) return

    const ngoConfig = getDemoNGO(institutionId)
    if (!ngoConfig) return

    // Distribute stations: each demo NGO gets a different slice
    const ngoIndex = DEMO_NGOS.findIndex(n => n.id === institutionId)
    const perNgo = Math.max(1, Math.floor(stations.length / DEMO_NGOS.length))
    const start = ngoIndex * perNgo
    const allocated = stations.slice(start, start + Math.min(2, perNgo))
    const ngoStations = allocated.length > 0 ? allocated : [stations[0]]

    ngoStations.forEach(st => {
      addInstitution({
        id: ngoConfig.id,
        name: ngoConfig.org.nameAr,
        trucks: 2,
        color: ngoConfig.org.color,
        stationIds: [st.id],
      })
    })
  }, [role, institutionId, stationsLoaded])

  // ──── Keyboard Shortcuts (role-gated) ────
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return

      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'd':
            if (!isAdmin) break
            e.preventDefault()
            navigate(location.pathname === '/dashboard' ? '/' : '/dashboard')
            break
          case 'r':
            if (!isAdmin || !e.shiftKey) break
            e.preventDefault()
            navigate(location.pathname === '/reports' ? '/' : '/reports')
            break
           case 'e':
            if (!isAdmin) break
            e.preventDefault()
            navigate('/')
            useUIStore.getState().openEditor()
            break

        }
      }
      if (e.key === 'Escape') {
        navigate('/')
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isAdmin, isDriver, navigate, location.pathname])



  // Show role selection screen on first launch
  if (!isAuthenticated) {
    return <LoginScreen />
  }

  // Mobile driver interface — standalone, no map/sidebar underneath
  if (isDriver && location.pathname === '/driver') {
    return (
      <>
        <DriverFieldView onClose={() => navigate('/')} />
        <ToastContainer />
      </>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100dvh', width: '100vw', overflow: 'hidden' }}>
      <AppToolbar
        onOpenDashboard={() => navigate('/dashboard')}
        onOpenReports={() => navigate('/reports')}
      />

      {/* Workspace: sections rail + panel (reading start) | map */}
      <div className="shell-body">
        <Sidebar />

        <main className="shell-map">
          <MapContainer
            center={GAZA_BOUNDS.center as [number, number]}
            zoom={12}
            minZoom={10}
            maxZoom={16}
            zoomControl={false}
            attributionControl={false}
            maxBounds={[
              [GAZA_BOUNDS.south - 0.04, GAZA_BOUNDS.west - 0.04],
              [GAZA_BOUNDS.north + 0.04, GAZA_BOUNDS.east + 0.04],
            ]}
            maxBoundsViscosity={0.7}
            style={{ width: '100%', height: '100%' }}
          >
            <MapSetup />
            {isAdmin && <MapClickHandler />}

            {baseMapVisible && (
              <TileLayer
                opacity={baseMapOpacity}
                url={baseMapSource === 'offline' 
                  ? "/tiles/osm/{z}/{x}/{y}.webp" 
                  : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"}
                maxZoom={16} minZoom={10}
                errorTileUrl="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
            )}

            <OpacityPane layer="bufferZone" zIndex={350}><BufferZoneLayer /></OpacityPane>
            <OpacityPane layer="gov" zIndex={355}><GovernoratesLayer /></OpacityPane>
            <OpacityPane layer="neigh" zIndex={360}><NeighborhoodsLayer /></OpacityPane>
            <OpacityPane layer="streets" zIndex={365}><StreetsLayer /></OpacityPane>
            <StationsLayer />
            <PointsLayer />
            <RoutesLayer />
            {isAdmin && <ExclusionZonesLayer />}
            <SimulationLayer />
            {isAdmin && <SpatialAnalysisControls />}
          </MapContainer>

          {/* Drivers and NGOs have no analysis tools: base controls only */}
          {!isAdmin && <div className="map-tools"><MapBaseControls /></div>}
        </main>
      </div>

      {/* Toast Notifications */}
      <ToastContainer />

      {/* Full-screen Overlays routed by React Router */}
      <Routes>
        <Route path="/" element={null} />
        <Route path="/dashboard" element={isAdmin ? <DashboardView /> : null} />
        <Route path="/reports" element={(isAdmin || isNGO || isDriver) ? <ReportsView /> : null} />

      </Routes>

      {/* NGO Contract Manager — Initial Setup (first time only, when no contracts exist) */}
      {showInitialSetup && (
        <NGOContractManager
          isInitialSetup
          onClose={() => useAuthStore.getState().completeNGOSetup()}
        />
      )}

      {/* NGO Contract Manager — On-demand editing */}
      {isNGO && contractManagerOpen && !showInitialSetup && (
        <NGOContractManager
          onClose={() => useAuthStore.getState().closeContractManager()}
        />
      )}
    </div>
  )
}

export default App
