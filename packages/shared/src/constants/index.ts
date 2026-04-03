/**
 * @watersync/shared — Shared Constants
 *
 * Constants shared across Web Dashboard, Mobile App, and Server.
 * Single source of truth for all enum-like values.
 */

// ============================================
// User Roles
// ============================================
export const USER_ROLES = ['admin', 'ngo', 'driver'] as const;

export const ROLE_LABELS: Record<string, string> = {
  admin: 'لجنة الطوارئ',
  ngo: 'مؤسسة إغاثية',
  driver: 'سائق',
};

// ============================================
// Organization Statuses
// ============================================
export const ORG_STATUSES = ['pending', 'approved', 'rejected', 'suspended'] as const;

export const ORG_STATUS_LABELS: Record<string, string> = {
  pending: 'قيد المراجعة',
  approved: 'معتمدة',
  rejected: 'مرفوضة',
  suspended: 'معلّقة',
};

// ============================================
// Trip Statuses
// ============================================
export const TRIP_STATUSES = ['pending', 'assigned', 'in_progress', 'completed', 'cancelled'] as const;

export const TRIP_STATUS_LABELS: Record<string, string> = {
  pending: 'قيد الانتظار',
  assigned: 'تم التعيين',
  in_progress: 'جارية',
  completed: 'مكتملة',
  cancelled: 'ملغاة',
};

// ============================================
// Delivery Statuses
// ============================================
export const DELIVERY_STATUSES = ['pending', 'loaded', 'in_transit', 'delivered', 'verified', 'cancelled'] as const;

export const DELIVERY_STATUS_LABELS: Record<string, string> = {
  pending: 'قيد الانتظار',
  loaded: 'تم التحميل',
  in_transit: 'في الطريق',
  delivered: 'تم التسليم',
  verified: 'تم التحقق',
  cancelled: 'ملغاة',
};

// ============================================
// Reservation Statuses
// ============================================
export const RESERVATION_STATUSES = ['active', 'completed', 'cancelled', 'expired'] as const;

export const RESERVATION_STATUS_LABELS: Record<string, string> = {
  active: 'نشطة',
  completed: 'مكتملة',
  cancelled: 'ملغاة',
  expired: 'منتهية',
};

// ============================================
// Point Types
// ============================================
export const POINT_TYPES = ['hospital', 'residential', 'camp', 'shelter'] as const;

export const POINT_TYPE_LABELS: Record<string, string> = {
  hospital: 'مستشفى',
  residential: 'منطقة سكنية',
  camp: 'مخيم',
  shelter: 'مركز إيواء',
};

// ============================================
// Point Statuses
// ============================================
export const POINT_STATUSES = ['supplied', 'warning', 'critical'] as const;

export const POINT_STATUS_LABELS: Record<string, string> = {
  supplied: 'مزوّدة',
  warning: 'تحذير',
  critical: 'حرجة',
};

// ============================================
// Zone Types
// ============================================
export const ZONE_TYPES = ['danger', 'buffer', 'restricted'] as const;
export const ZONE_SHAPES = ['circle', 'rectangle', 'polygon', 'street'] as const;

// ============================================
// Default Values
// ============================================

/** Default delivery quantity in cups per distribution point */
export const DEFAULT_DELIVERY_QUANTITY = 15;

/** JWT expiry in seconds (7 days) */
export const JWT_EXPIRY_SECONDS = 604800;

/** Minimum password length */
export const MIN_PASSWORD_LENGTH = 6;

/** Fake email domain for username-based auth */
export const FAKE_EMAIL_DOMAIN = 'watersync.local';

/** Weekly plan statuses */
export const WEEKLY_PLAN_STATUSES = ['draft', 'approved', 'active', 'completed'] as const;

/** Notification types */
export const NOTIFICATION_TYPES = {
  TRIP_ASSIGNED: 'trip_assigned',
  TRIP_COMPLETED: 'trip_completed',
  ORG_APPLICATION: 'org_application',
  ORG_APPROVED: 'org_approved',
  ORG_REJECTED: 'org_rejected',
  RESERVATION_CREATED: 'reservation_created',
  RESERVATION_CANCELLED: 'reservation_cancelled',
  DEFICIT_ALERT: 'deficit_alert',
  COVERAGE_ALERT: 'coverage_alert',
} as const;
