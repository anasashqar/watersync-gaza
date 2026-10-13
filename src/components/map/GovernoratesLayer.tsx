import { GeoJSON } from 'react-leaflet'
import { useMapStore } from '@/stores/useMapStore'

const GOVERNORATE_NAMES: Record<number, string> = {
  0: "رفح",
  1: "خان يونس",
  2: "دير البلح",
  3: "شمال غزة",
  4: "غزة",
}

export function GovernoratesLayer() {
  const visible = useMapStore((s) => s.layerVisibility.gov)
  const features = useMapStore((s) => s.govFeatures)
  const color = useMapStore((s) => s.layerColors.gov) || '#334155'
  const showLabels = useMapStore((s) => s.showLabels)

  if (!visible || !features || features.length === 0) return null

  return (
    <GeoJSON
      key={features.length + '-' + String(showLabels)}
      data={features as any}
      style={{
        color: color,
        fillColor: color,
        weight: 1.8,
        opacity: 0.8,
        dashArray: '6 4',
        fillOpacity: 0,
      }}
      onEachFeature={(feature, layer: any) => {
        // Interactivity
        layer.on('mouseover', (e: any) => {
          e.target.setStyle({
            fillOpacity: 0.06,
            weight: 2.6,
          })
        })
        layer.on('mouseout', (e: any) => {
          e.target.setStyle({
            fillOpacity: 0,
            weight: 1.8,
          })
        })

        // Label
        let name = feature.properties.Name_AR || feature.properties.Name || feature.properties.NAME
        if (!name && feature.properties.id !== undefined) {
          name = GOVERNORATE_NAMES[feature.properties.id] || null
        }
        if (name && showLabels) {
          layer.bindTooltip(`${name}`, {
            direction: 'center',
            className: 'map-label map-label-governorates',
            permanent: true,
            opacity: 0.8
          })
        }
      }}
    />
  )
}
