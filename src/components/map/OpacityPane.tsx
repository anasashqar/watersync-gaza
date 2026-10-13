/**
 * WaterSync — Base layer pane with adjustable opacity
 * كل طبقة أساسية في لوحة Leaflet مستقلة؛ الشفافية تُطبَّق على اللوحة كاملة
 * فلا تتأثر أنماط التمرير ولا تُعاد رسم العناصر.
 */
import { useEffect } from 'react'
import { Pane, useMap } from 'react-leaflet'
import { useMapStore } from '@/stores/useMapStore'

function PaneOpacity({ name, opacity }: { name: string; opacity: number }) {
  const map = useMap()
  useEffect(() => {
    const pane = map.getPane(name)
    if (pane) pane.style.opacity = String(opacity)
  }, [map, name, opacity])
  return null
}

/** zIndex between tiles (200) and operational overlays (400) */
export function OpacityPane({ layer, zIndex, children }: { layer: string; zIndex: number; children: React.ReactNode }) {
  const opacity = useMapStore((s) => s.layerOpacity[layer] ?? 1)
  const name = `base-${layer}`
  return (
    <Pane name={name} style={{ zIndex }}>
      <PaneOpacity name={name} opacity={opacity} />
      {children}
    </Pane>
  )
}
