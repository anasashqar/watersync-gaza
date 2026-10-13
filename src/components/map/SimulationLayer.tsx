import { useEffect, useRef, useCallback, useMemo } from 'react';
import { Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useSimulationStore, getInterpolatedPosition } from '@/stores/useSimulationStore';
import { useDataStore } from '@/stores/useDataStore';
import { COLORS } from '@/lib/constants/colors';

/* ─── Icon ─── */
// Flat disc in the route's color with a white truck glyph (Lucide `truck`)
const truckIcon = (color: string) => L.divIcon({
  className: 'minimal-geo-icon',
  html: `<div style="width:26px;height:26px;border-radius:50%;background:${color};border:2px solid #fff;
    box-shadow:0 1px 3px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/>
      <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
      <circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>
    </svg></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
})

/* ─── Component ─── */
export function SimulationLayer() {
  const isActive = useSimulationStore(s => s.isActive);
  const isPlaying = useSimulationStore(s => s.isPlaying);
  const activeRoute = useSimulationStore(s => s.activeRoute);
  const activeTripId = useSimulationStore(s => s.activeTripId);
  const setTime = useSimulationStore(s => s.setTime);
  const setPlaying = useSimulationStore(s => s.setPlaying);
  
  const tripColor = useDataStore((s) => s.trips.find((t) => t.id === activeTripId)?.color) || COLORS.route[0];
  const icon = useMemo(() => truckIcon(tripColor), [tripColor]);
  const markerRef = useRef<L.Marker>(null);
  const map = useMap();
  const requestRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  // Stable reference for updating marker position
  const updateMarkerPosition = useCallback((time: number) => {
    const route = useSimulationStore.getState().activeRoute;
    if (route.length === 0) return;
    const pos = getInterpolatedPosition(route, time);
    if (markerRef.current) {
      markerRef.current.setLatLng([pos.lat, pos.lng]);
    }
  }, []);

  // Fit map bounds when simulation starts or route changes
  useEffect(() => {
    if (!isActive || activeRoute.length === 0) return;
    
    const bounds = L.latLngBounds(activeRoute.map(p => [p.lat, p.lng]));
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
    
    // Position marker at start
    updateMarkerPosition(0);
  }, [isActive, activeRoute, map, updateMarkerPosition]);

  // Animation loop
  useEffect(() => {
    if (!isActive || !isPlaying) {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      lastFrameRef.current = null;
      return;
    }

    const animate = (frameTime: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = frameTime;
        requestRef.current = requestAnimationFrame(animate);
        return;
      }
      
      const deltaSeconds = (frameTime - lastFrameRef.current) / 1000;
      lastFrameRef.current = frameTime;

      const state = useSimulationStore.getState();
      const maxTime = state.activeRoute.length > 0 
        ? state.activeRoute[state.activeRoute.length - 1].timeOffset 
        : 0;
      
      if (maxTime === 0) return;
      
      let newTime = state.currentTime + (deltaSeconds * state.playbackSpeed);
      
      if (newTime >= maxTime) {
        newTime = maxTime;
        setTime(newTime);
        updateMarkerPosition(newTime);
        setPlaying(false);
        lastFrameRef.current = null;
        return; // Stop the loop
      }
      
      setTime(newTime);
      updateMarkerPosition(newTime);
      
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
    };
  }, [isActive, isPlaying, setPlaying, setTime, updateMarkerPosition]);

  // Handle manual scrubbing (slider drag while paused)
  useEffect(() => {
    const unsub = useSimulationStore.subscribe((state, prevState) => {
      // Only update marker on manual scrub (not during animation playback)
      if (!state.isPlaying && state.currentTime !== prevState.currentTime) {
        updateMarkerPosition(state.currentTime);
      }
    });
    return unsub;
  }, [updateMarkerPosition]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  if (!isActive || activeRoute.length === 0) return null;

  return (
    <Marker
      ref={markerRef}
      position={[activeRoute[0].lat, activeRoute[0].lng]}
      icon={icon}
      zIndexOffset={1000}
      interactive={false}
    />
  );
}
