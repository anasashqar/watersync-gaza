/**
 * @watersync/shared — Type Helpers & Semantic Aliases
 *
 * Provides friendly type aliases for database row types
 * and Insert/Update helper types used by services.
 *
 * These types are the "shared contract" between services and stores.
 * Services return these DB types → Stores map them to local UI types.
 */

import type { Tables, TablesInsert, TablesUpdate } from './database.types';

// ============================================
// Semantic Table Row Aliases (Read)
// ============================================

/** Water filling station row */
export type Station = Tables<'stations'>;

/** Distribution point row */
export type Point = Tables<'points'>;

/** Relief organization row */
export type Organization = Tables<'organizations'>;

/** Driver row — linked to a profile and an organization */
export type Driver = Tables<'drivers'>;

/** Trip row — daily delivery route from station to points */
export type Trip = Tables<'trips'>;

/** Point reservation row — booking with overlap protection */
export type Reservation = Tables<'reservations'>;

/** Delivery record row — GPS-stamped delivery log */
export type Delivery = Tables<'deliveries'>;

/** Institution contract row — org ↔ station agreement */
export type InstitutionContract = Tables<'institution_contracts'>;

/** User profile row */
export type Profile = Tables<'profiles'>;

/** Exclusion zone row */
export type ExclusionZone = Tables<'exclusion_zones'>;

/** Weekly plan row */
export type WeeklyPlan = Tables<'weekly_plans'>;

/** Notification row */
export type Notification = Tables<'notifications'>;

/** Audit log row */
export type AuditLog = Tables<'audit_log'>;

// ============================================
// Insert Row Aliases (Create)
// ============================================

/** Helper type: extract the Insert shape for a given table */
export type InsertRow<T extends keyof DatabaseTables> = TablesInsert<T>;

/** Helper type: extract the Update shape for a given table */
export type UpdateRow<T extends keyof DatabaseTables> = TablesUpdate<T> & { id: string };

// Internal helper — all table names
type DatabaseTables = {
  stations: unknown;
  points: unknown;
  organizations: unknown;
  drivers: unknown;
  trips: unknown;
  reservations: unknown;
  deliveries: unknown;
  institution_contracts: unknown;
  profiles: unknown;
  exclusion_zones: unknown;
  weekly_plans: unknown;
  notifications: unknown;
  audit_log: unknown;
};

// ============================================
// Common domain types used across the system
// ============================================

/** User role — matches profiles.role CHECK constraint */
export type UserRole = 'admin' | 'ngo' | 'driver';

/** Organization approval status */
export type OrgStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

/** Trip lifecycle status */
export type TripStatus = 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

/** Reservation status */
export type ReservationStatus = 'active' | 'completed' | 'cancelled' | 'expired';

/** Delivery status */
export type DeliveryStatus = 'pending' | 'loaded' | 'in_transit' | 'delivered' | 'verified' | 'cancelled';

/** Point supply status */
export type PointStatus = 'supplied' | 'warning' | 'critical';

/** Point type */
export type PointType = 'hospital' | 'residential' | 'camp' | 'shelter';

/** Weekly plan status */
export type WeeklyPlanStatus = 'draft' | 'approved' | 'active' | 'completed';

/** Exclusion zone type */
export type ZoneType = 'danger' | 'buffer' | 'restricted';

/** Exclusion zone shape */
export type ZoneShape = 'circle' | 'rectangle' | 'polygon' | 'street';
