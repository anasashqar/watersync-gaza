/**
 * WaterSync — Map Icon Factory
 * إنشاء أيقونات الخريطة بصيغة SVG
 */
import L from 'leaflet'

/** Lucide icon bodies (24-unit viewBox, stroke-drawn) — inlined so DivIcons stay plain HTML */
const GLYPHS: Record<string, string> = {
  // house — residential block
  circle: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  // school — shelter school
  square: '<path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M18 5v16"/><path d="m4 6 7.106-3.79a2 2 0 0 1 1.788 0L20 6"/><path d="m6 11-3.52 2.147a1 1 0 0 0-.48.854V19a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a1 1 0 0 0-.48-.853L18 11"/><path d="M6 5v16"/><circle cx="12" cy="9" r="2"/>',
  // tent — displacement camp
  triangle: '<path d="M3.5 21 14 3"/><path d="M20.5 21 10 3"/><path d="M15.5 21 12 15l-3.5 6"/><path d="M2 21h20"/>',
  // plus — hospital
  diamond: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  // droplet — filling station
  station: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
}
GLYPHS.hospital = GLYPHS.diamond
GLYPHS.shelter = GLYPHS.square
GLYPHS.school = GLYPHS.square

/**
 * Create a Leaflet DivIcon as a bare cartographic glyph:
 * the site-type icon stroked in the status color over a white halo (no badge).
 * On-screen size also follows the map zoom via `--marker-scale` (see MapSetup).
 */
export function createIcon(shape: string, color: string, size?: number): L.DivIcon {
  const finalSize = shape === 'station' ? 18 : size || 15
  const glyph = GLYPHS[shape] ?? GLYPHS.circle

  // Halo layer first (white, wide, filled) so the glyph stays legible on any basemap
  const svg = `<svg viewBox="-2 -2 28 28" width="100%" height="100%" stroke-linecap="round" stroke-linejoin="round">
    <g fill="#fff" stroke="#fff" stroke-width="5.5">${glyph}</g>
    <g fill="${color}" fill-opacity="0.14" stroke="${color}" stroke-width="2.3">${glyph}</g>
  </svg>`

  return L.divIcon({
    className: 'minimal-geo-icon',
    html: `<div class="geo-symbol" style="width:${finalSize}px; height:${finalSize}px; filter:drop-shadow(0 0.5px 1px rgba(0,0,0,0.3));">${svg}</div>`,
    iconSize: [finalSize, finalSize],
    iconAnchor: [finalSize / 2, finalSize / 2],
    popupAnchor: [0, -finalSize / 2],
  })
}
