/**
 * @watersync/shared — Database Entity Types
 *
 * TypeScript interfaces matching the PostgreSQL schema defined in SPEC.md.
 * These types are the single source of truth for all database entities
 * across Web Dashboard, Mobile App, and Server.
 */

// ============================================
// Table 1: profiles — ملفات المستخدمين
// ============================================
export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string | null;
  org_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ============================================
// Table 2: organizations — المؤسسات الإغاثية
// ============================================
export interface Organization {
  id: string;
  name: string;
  contact_phone: string;
  contact_name: string;
  operating_area: string | null;
  status: OrganizationStatus;
  approved_at: string | null;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
}

export type OrganizationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

// ============================================
// Table 3: stations — محطات التعبئة
// ============================================
export interface Station {
  id: string;
  name: string;
  lat: number;
  lng: number;
  governorate: string;
  neighborhood: string | null;
  daily_capacity: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ============================================
// Table 4: points — نقاط التوزيع
// ============================================
export interface Point {
  id: string;
  name: string;
  type: PointType;
  lat: number;
  lng: number;
  governorate: string;
  neighborhood: string | null;
  population: number;
  beneficiary_count: number;
  demand: number;
  capacity: number;
  status: PointStatus;
  last_supply: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type PointType = 'hospital' | 'residential' | 'camp' | 'shelter';
export type PointStatus = 'supplied' | 'warning' | 'critical';

// ============================================
// Table 5: contracts — التعاقدات (مؤسسة ↔ محطة)
// ============================================
export interface Contract {
  id: string;
  org_id: string;
  station_id: string;
  truck_count: number;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
}

// ============================================
// Table 6: drivers — السائقون
// ============================================
export interface Driver {
  id: string;
  user_id: string;
  org_id: string;
  truck_plate: string | null;
  truck_capacity: number;
  is_active: boolean;
  created_at: string;
}

// ============================================
// Table 7: reservations — حجز النقاط
// ============================================
export interface Reservation {
  id: string;
  point_id: string;
  org_id: string;
  reserved_at: string;
  expires_at: string | null;
  status: ReservationStatus;
  created_at: string;
}

export type ReservationStatus = 'active' | 'completed' | 'cancelled' | 'expired';

// ============================================
// Table 8: trips — الرحلات
// ============================================
export interface Trip {
  id: string;
  org_id: string;
  driver_id: string | null;
  station_id: string;
  plan_id: string | null;
  scheduled_date: string;
  status: TripStatus;
  stops: TripStop[];
  route_geometry: unknown | null;
  total_distance: number;
  total_demand: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export type TripStatus = 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

export interface TripStop {
  point_id: string;
  order: number;
  demand: number;
  status: 'pending' | 'delivered' | 'skipped';
}

// ============================================
// Table 9: deliveries — سجلات التسليم
// ============================================
export interface Delivery {
  id: string;
  trip_id: string;
  point_id: string;
  org_id: string;
  driver_id: string;
  station_id: string;
  quantity: number;
  status: DeliveryStatus;
  loaded_at: string | null;
  loaded_gps: [number, number] | null;
  delivered_at: string | null;
  delivered_gps: [number, number] | null;
  pending_sync: boolean;
  synced_at: string | null;
  created_at: string;
}

export type DeliveryStatus = 'pending' | 'loaded' | 'in_transit' | 'delivered' | 'verified' | 'cancelled';

// ============================================
// Table 10: weekly_plans — الخطط الأسبوعية
// ============================================
export interface WeeklyPlan {
  id: string;
  org_id: string;
  week_start: string;
  status: WeeklyPlanStatus;
  plan_data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export type WeeklyPlanStatus = 'draft' | 'approved' | 'active' | 'completed';

// ============================================
// Table 11: exclusion_zones — مناطق الاستبعاد
// ============================================
export interface ExclusionZone {
  id: string;
  name: string;
  zone_type: ZoneType;
  shape: ZoneShape;
  center_lat: number | null;
  center_lng: number | null;
  radius: number | null;
  bounds: unknown | null;
  path: unknown | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

export type ZoneType = 'danger' | 'buffer' | 'restricted';
export type ZoneShape = 'circle' | 'rectangle' | 'polygon' | 'street';

// ============================================
// Table 12: notifications — الإشعارات
// ============================================
export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

// ============================================
// Table 13: audit_log — سجل التدقيق
// ============================================
export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}

// ============================================
// Shared utility type aliases
// ============================================
export type UserRole = 'admin' | 'ngo' | 'driver';

/** Insert type — omits server-generated fields */
export type InsertRow<T> = Omit<T, 'id' | 'created_at' | 'updated_at'>;

/** Update type — all fields optional except id */
export type UpdateRow<T> = Partial<Omit<T, 'id'>> & { id: string };
