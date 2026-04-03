/**
 * @watersync/shared — Zod Validation Schemas
 *
 * Zod schemas matching the PostgreSQL tables from SPEC.md.
 * Used for client-side + server-side validation.
 * Same schemas work in Web, Mobile, and (future) Edge Functions.
 */

import { z } from 'zod';

// ============================================
// Shared field validators
// ============================================
const uuid = z.string().uuid();
const timestamp = z.string().datetime();
const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);

// ============================================
// Organization Schema
// ============================================
export const OrganizationSchema = z.object({
  name: z.string().min(2).max(200),
  contact_phone: z.string().min(8).max(20),
  contact_name: z.string().min(2).max(100),
  operating_area: z.string().max(200).nullable().optional(),
});

export const OrganizationStatusSchema = z.enum([
  'pending', 'approved', 'rejected', 'suspended',
]);

// ============================================
// Station Schema
// ============================================
export const StationSchema = z.object({
  name: z.string().min(2).max(200),
  lat: latitude,
  lng: longitude,
  governorate: z.string().min(1),
  neighborhood: z.string().nullable().optional(),
  daily_capacity: z.number().int().min(0),
  is_active: z.boolean().default(true),
});

// ============================================
// Point (Distribution Point) Schema
// ============================================
export const PointSchema = z.object({
  name: z.string().min(2).max(200),
  type: z.enum(['hospital', 'residential', 'camp', 'shelter']),
  lat: latitude,
  lng: longitude,
  governorate: z.string().min(1),
  neighborhood: z.string().nullable().optional(),
  population: z.number().int().min(0).default(0),
  beneficiary_count: z.number().int().min(0).default(0),
  demand: z.number().int().min(0).default(0),
  capacity: z.number().int().min(0).default(0),
  status: z.enum(['supplied', 'warning', 'critical']).default('critical'),
  is_active: z.boolean().default(true),
});

// ============================================
// Contract Schema
// ============================================
export const ContractSchema = z.object({
  org_id: uuid,
  station_id: uuid,
  truck_count: z.number().int().min(1),
  start_date: z.string(),
  end_date: z.string().nullable().optional(),
  is_active: z.boolean().default(true),
});

// ============================================
// Driver Schema
// ============================================
export const DriverSchema = z.object({
  user_id: uuid,
  org_id: uuid,
  truck_plate: z.string().max(20).nullable().optional(),
  truck_capacity: z.number().int().min(1).default(15),
  is_active: z.boolean().default(true),
});

// ============================================
// Reservation Schema
// ============================================
export const ReservationSchema = z.object({
  point_id: uuid,
  org_id: uuid,
  expires_at: timestamp.nullable().optional(),
  status: z.enum(['active', 'completed', 'cancelled', 'expired']).default('active'),
});

// ============================================
// Trip Schema
// ============================================
export const TripStopSchema = z.object({
  point_id: uuid,
  order: z.number().int().min(0),
  demand: z.number().int().min(0),
  status: z.enum(['pending', 'delivered', 'skipped']).default('pending'),
});

export const TripSchema = z.object({
  org_id: uuid,
  driver_id: uuid.nullable().optional(),
  station_id: uuid,
  plan_id: uuid.nullable().optional(),
  scheduled_date: z.string(),
  status: z.enum(['pending', 'assigned', 'in_progress', 'completed', 'cancelled']).default('pending'),
  stops: z.array(TripStopSchema).default([]),
  route_geometry: z.unknown().nullable().optional(),
  total_distance: z.number().min(0).default(0),
  total_demand: z.number().int().min(0).default(0),
});

// ============================================
// Delivery Schema
// ============================================
export const DeliverySchema = z.object({
  trip_id: uuid,
  point_id: uuid,
  org_id: uuid,
  driver_id: uuid,
  station_id: uuid,
  quantity: z.number().int().min(1).default(15),
  status: z.enum(['pending', 'loaded', 'in_transit', 'delivered', 'verified', 'cancelled']).default('pending'),
  loaded_at: timestamp.nullable().optional(),
  loaded_gps: z.tuple([z.number(), z.number()]).nullable().optional(),
  delivered_at: timestamp.nullable().optional(),
  delivered_gps: z.tuple([z.number(), z.number()]).nullable().optional(),
  pending_sync: z.boolean().default(false),
});

// ============================================
// Weekly Plan Schema
// ============================================
export const WeeklyPlanSchema = z.object({
  org_id: uuid,
  week_start: z.string(),
  status: z.enum(['draft', 'approved', 'active', 'completed']).default('draft'),
  plan_data: z.record(z.unknown()).default({}),
});

// ============================================
// Exclusion Zone Schema
// ============================================
export const ExclusionZoneSchema = z.object({
  name: z.string().min(2).max(200),
  zone_type: z.enum(['danger', 'buffer', 'restricted']),
  shape: z.enum(['circle', 'rectangle', 'polygon', 'street']),
  center_lat: latitude.nullable().optional(),
  center_lng: longitude.nullable().optional(),
  radius: z.number().min(0).nullable().optional(),
  bounds: z.unknown().nullable().optional(),
  path: z.unknown().nullable().optional(),
  is_active: z.boolean().default(true),
});

// ============================================
// Notification Schema
// ============================================
export const NotificationSchema = z.object({
  user_id: uuid,
  type: z.string().min(1),
  title: z.string().min(1).max(200),
  message: z.string().min(1),
  data: z.record(z.unknown()).default({}),
  is_read: z.boolean().default(false),
});

// ============================================
// Audit Log Schema
// ============================================
export const AuditLogSchema = z.object({
  user_id: uuid.nullable().optional(),
  action: z.string().min(1),
  entity: z.string().min(1),
  entity_id: uuid.nullable().optional(),
  details: z.record(z.unknown()).default({}),
  ip_address: z.string().nullable().optional(),
});

// ============================================
// Profile Schema
// ============================================
export const ProfileSchema = z.object({
  role: z.enum(['admin', 'ngo', 'driver']),
  full_name: z.string().min(2).max(100),
  phone: z.string().max(20).nullable().optional(),
  org_id: uuid.nullable().optional(),
  is_active: z.boolean().default(true),
});
