import { useDataStore } from '@/stores/useDataStore'
import { useMapStore } from '@/stores/useMapStore'
import { useAuthStore } from '@/stores/useAuthStore'

/**
 * Service to load initial data into the application state.
 *
 * On startup:
 * 1. If user is authenticated → fetch stations & points from Supabase
 * 2. Always load GeoJSON data (governorates, neighborhoods, streets, buffer zones)
 */
export class DataLoaderService {
  /**
   * Loads the main data into the data store.
   * If authenticated, fetches from Supabase; otherwise starts with empty state.
   */
  static async loadMainData(): Promise<void> {
    try {
      const { points, stations } = useDataStore.getState()

      // If data is already populated (e.g. via cross-tab sync), do NOT overwrite
      if (points.length > 0 || stations.length > 0) {
        console.log('[INFO] Data already present in store (via sync). Skipping default load.')
        DataLoaderService.loadGeoData()
        return
      }

      // Check if user is authenticated → fetch from Supabase
      const { isAuthenticated } = useAuthStore.getState()
      if (isAuthenticated) {
        console.log('[INFO] User authenticated — fetching data from Supabase...')
        await DataLoaderService.loadFromSupabase()
      } else {
        console.log('[OK] Starting empty (user not authenticated)')
      }

      // Load GeoJSON data (Governorates, Neighborhoods, Streets, Buffer Zones)
      DataLoaderService.loadGeoData()
      
    } catch (error) {
      console.error('[ERR] Error loading main data:', error)
      throw error // Re-throw to allow callers to handle it
    }
  }

  /**
   * Fetch stations and points from Supabase and populate the store.
   * Non-blocking: errors are logged but don't crash the app.
   */
  static async loadFromSupabase(): Promise<void> {
    const { fetchStationsFromSupabase, fetchPointsFromSupabase, fetchExclusionZonesFromSupabase } = useDataStore.getState()

    try {
      // Fetch in parallel for speed
      await Promise.all([
        fetchStationsFromSupabase(),
        fetchPointsFromSupabase(),
        fetchExclusionZonesFromSupabase(),
      ])
      console.log('[OK] Supabase data loaded successfully')
    } catch (err) {
      console.warn('[WARN] Failed to load data from Supabase — continuing with local state:', err)
    }
  }

  static async loadGeoData() {
    try {
      const { setGovFeatures, setNeighFeatures, buildGraph } = useMapStore.getState()
      
      const [govRes, neighRes, streetsRes] = await Promise.all([
        fetch('/data/governorates.json'),
        fetch('/data/neighborhoods.json'),
        fetch('/data/streets.json')
      ])

      if (govRes.ok) {
        const data = await govRes.json()
        if (data.features) setGovFeatures(data.features)
      }

      if (neighRes.ok) {
        const data = await neighRes.json()
        if (data.features) setNeighFeatures(data.features)
      }

      if (streetsRes.ok) {
         const data = await streetsRes.json()
         if (data.features) {
           useMapStore.setState({ streetsGeoJSON: data } as any)
           buildGraph(data)
         }
      }

      // Load buffer zone (Yellow Line) data
      try {
        const bzRes = await fetch('/data/buffer_zone.json')
        if (bzRes.ok) {
          const bzData = await bzRes.json()
          if (bzData.features) {
            const { setBufferZoneFeature } = useMapStore.getState()
            
            // Find the Yellow Line danger_area feature (largest polygon)
            const yellowLine = bzData.features.find((f: any) => 
              f.properties?.name === 'Yellow Line' || 
              (f.properties?.military === 'danger_area' && f.geometry?.coordinates?.[0]?.length > 50)
            )
            
            if (yellowLine) {
              setBufferZoneFeature(yellowLine)
              console.log(`[OK] Yellow Line buffer zone feature loaded`)
            }
          }
        }
      } catch (bzErr) {
        console.warn('[WARN] Could not load buffer zone:', bzErr)
      }

      console.log('[OK] GeoJSON data loaded successfully')
    } catch (e) {
      console.error('[ERR] Error loading GeoJSON data:', e)
    }
  }
}
