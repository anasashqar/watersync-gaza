import { useLayoutEffect, useRef } from 'react'

/**
 * Scales `inner` down (CSS zoom) until it fits the height of `outer`, so a
 * full view reads without scrolling. Below `min` the view scrolls instead,
 * keeping text legible for long reports. Phone-width views never scale.
 */
export function useFitZoom<O extends HTMLElement, I extends HTMLElement>(min = 0.75, deps: unknown[] = []) {
  const outerRef = useRef<O>(null)
  const innerRef = useRef<I>(null)

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return
    if (!CSS.supports('zoom', '1')) {
      outer.style.overflowY = 'auto'
      return
    }
    let zoom = 1
    inner.style.zoom = '1'

    const fit = () => {
      const cs = getComputedStyle(outer)
      const avail = outer.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
      const height = inner.getBoundingClientRect().height
      if (avail <= 0 || height <= 0) return
      const floor = window.innerWidth < 900 ? 1 : min
      const next = Math.max(floor, Math.min(1, zoom * (avail / height)))
      // Shrink eagerly, grow only on a clear gain — avoids reflow ping-pong
      if (next < zoom - 0.005 || next > zoom + 0.02) {
        zoom = next
        inner.style.zoom = String(zoom)
      }
      outer.style.overflowY = height > avail + 1 && zoom <= floor ? 'auto' : 'hidden'
    }

    const ro = new ResizeObserver(fit)
    ro.observe(outer)
    ro.observe(inner)
    fit()
    return () => ro.disconnect()
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps

  return { outerRef, innerRef }
}
