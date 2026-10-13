/**
 * WaterSync — General Utility Functions
 * دوال مساعدة عامة
 */

/** Get status color from COLORS map */
export function getStatusColor(status: string): string {
  const statusColors: Record<string, string> = {
    supplied: '#2D6A4F',
    warning: '#B7791F',
    critical: '#9B2226',
  }
  return statusColors[status] || statusColors.critical
}
