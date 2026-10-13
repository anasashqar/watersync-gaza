/**
 * WaterSync — Color Constants
 * ألوان النظام والخريطة
 */

/** Application color palette */
export const COLORS = {
  // Core semantic
  station: '#0369A1',            // محطة — أزرق مائي
  supplied: '#2D6A4F',           // مُزوَّد — أخضر
  warning: '#B7791F',            // تحذير — كهرماني
  critical: '#9B2226',           // حرج — أحمر

  // GIS Layers
  gov: '#673AB7',
  govBorder: '#D1C4E9',
  govLight: '#B39DDB',
  loc: '#2196F3',
  locLight: '#90CAF9',
  neigh: '#039BE5',
  neighBorder: '#81D4FA',
  neighLight: '#81D4FA',
  street: '#37474F',
  streetLight: '#78909C',

  // Route Colors — saturated cool hues that stand off the base map,
  // kept clear of the status red / amber / green
  route: [
    '#1D4ED8', '#0E7490', '#7E22CE', '#BE185D', '#1E293B', '#0369A1', '#6D28D9',
  ],
} as const

/** Unified truck capacity (15,000L) */
export const TRUCK_CAPACITY = 15_000

/** Minimum liters worth a stop — guards the greedy tour loop */
export const MIN_PICKUP_AMOUNT = 50

/** Point type → map marker shape */
export const TYPES: Record<string, string> = {
  hospital: 'diamond',
  residential: 'circle',
  camp: 'triangle',
  shelter: 'square',
}

/** Arabic labels for point types */
export const TYPE_LABELS: Record<string, string> = {
  hospital: 'مستشفى',
  residential: 'مربع سكني',
  camp: 'مخيم',
  shelter: 'مدرسة إيواء',
}

/** Exclusion zone types */
export const ZONE_TYPES = {
  danger: { name: 'منطقة خطرة', label: 'خطر', color: '#9B2226', icon: '' },
} as const

/** Status labels (Arabic) */
export const STATUS_LABELS: Record<string, string> = {
  supplied: 'مزوّد',
  warning: 'تحذير',
  critical: 'حرج',
}

/** Reservation status labels and colors (Plan 3) */
export const RESERVATION_STATUS = {
  available:  { name: 'متاح', color: '#6B7280', icon: '' },
  reserved:   { name: 'محجوز', color: '#F59E0B', icon: '' },
  in_transit: { name: 'في الطريق', color: '#3B82F6', icon: '' },
  delivered:  { name: 'تم التسليم', color: '#10B981', icon: '' },
  verified:   { name: 'مُؤكّد', color: '#059669', icon: '' },
} as const
