/**
 * Geographic Constants — Gaza Strip
 *
 * Bounds, center coordinates, and geographic metadata
 * for the Gaza Strip map view.
 */

/** Gaza Strip bounding box and center coordinates */
export const GAZA_BOUNDS = {
  /** Center latitude */
  centerLat: 31.4167,
  /** Center longitude */
  centerLng: 34.3333,
  /** Center as [lat, lng] tuple */
  center: [31.4167, 34.3333] as [number, number],
  /** Northern boundary */
  north: 31.5964,
  /** Southern boundary */
  south: 31.2165,
  /** Eastern boundary */
  east: 34.5584,
  /** Western boundary */
  west: 34.2174,
} as const;

/** Gaza governorates */
export const GAZA_GOVERNORATES = [
  'شمال غزة',
  'غزة',
  'دير البلح',
  'خانيونس',
  'رفح',
] as const;

export type GazaGovernorate = typeof GAZA_GOVERNORATES[number];
