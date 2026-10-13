/**
 * Geolocation — GPS capture for delivery confirmation.
 * Uses the standard Web Geolocation API, which Capacitor's WebView exposes
 * natively once the Android location permissions are granted.
 */

export interface GPSPosition {
  lat: number
  lng: number
  accuracy: number
  timestamp: number
}

const GPS_OPTIONS: PositionOptions = { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }

function toPosition(p: GeolocationPosition): GPSPosition {
  return {
    lat: p.coords.latitude,
    lng: p.coords.longitude,
    accuracy: Math.round(p.coords.accuracy),
    timestamp: p.timestamp,
  }
}

/** One-time high-accuracy read. Resolves null when unavailable or denied. */
export function getCurrentGPS(): Promise<GPSPosition | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve(null)
    navigator.geolocation.getCurrentPosition(
      (p) => resolve(toPosition(p)),
      () => resolve(null),
      GPS_OPTIONS,
    )
  })
}

/** Continuous tracking. Returns a stop function. */
export function watchGPS(onUpdate: (pos: GPSPosition) => void): () => void {
  if (!('geolocation' in navigator)) return () => {}
  const id = navigator.geolocation.watchPosition((p) => onUpdate(toPosition(p)), () => {}, GPS_OPTIONS)
  return () => navigator.geolocation.clearWatch(id)
}
