/**
 * Platform detection — distinguishes the Capacitor native shell (apps/mobile)
 * from a regular browser. Capacitor injects `window.Capacitor` at runtime,
 * so the web bundle needs no Capacitor dependency.
 */

interface CapacitorGlobal {
  isNativePlatform?: () => boolean
  getPlatform?: () => string
}

/** True when running inside the Capacitor Android/iOS shell. */
export function isNativeApp(): boolean {
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor
  return !!cap?.isNativePlatform?.()
}

/** True for phone-sized viewports (matches the driver mobile breakpoint). */
export function isMobileViewport(): boolean {
  return window.matchMedia('(max-width: 768px)').matches
}
