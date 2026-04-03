-- ============================================
-- WaterSync — Migration 001: Create Tables
-- ============================================
-- Creates all 13 database tables as defined in SPEC.md.
-- Tables are created in dependency order.
-- ============================================

-- ============================================
-- 1. organizations — المؤسسات الإغاثية
-- ============================================
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  operating_area TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  approved_at TIMESTAMPTZ,
  approved_by UUID, -- Will reference profiles(id) after profiles table is created
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- 2. profiles — ملفات المستخدمين
-- ============================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'ngo', 'driver')),
  full_name TEXT NOT NULL,
  phone TEXT,
  org_id UUID REFERENCES organizations(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add the deferred foreign key from organizations to profiles
ALTER TABLE organizations
  ADD CONSTRAINT fk_organizations_approved_by
  FOREIGN KEY (approved_by) REFERENCES profiles(id);

-- ============================================
-- 3. stations — محطات التعبئة
-- ============================================
CREATE TABLE stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  governorate TEXT NOT NULL,
  neighborhood TEXT,
  daily_capacity INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- 4. points — نقاط التوزيع
-- ============================================
CREATE TABLE points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('hospital', 'residential', 'camp', 'shelter')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  governorate TEXT NOT NULL,
  neighborhood TEXT,
  population INTEGER DEFAULT 0,
  beneficiary_count INTEGER DEFAULT 0,
  demand INTEGER DEFAULT 0,
  capacity INTEGER DEFAULT 0,
  status TEXT DEFAULT 'critical'
    CHECK (status IN ('supplied', 'warning', 'critical')),
  last_supply TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- 5. contracts — التعاقدات (مؤسسة ↔ محطة)
-- ============================================
CREATE TABLE contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id),
  station_id UUID NOT NULL REFERENCES stations(id),
  truck_count INTEGER NOT NULL DEFAULT 1,
  start_date DATE NOT NULL,
  end_date DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(org_id, station_id)
);

-- ============================================
-- 6. drivers — السائقون
-- ============================================
CREATE TABLE drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  org_id UUID NOT NULL REFERENCES organizations(id),
  truck_plate TEXT,
  truck_capacity INTEGER DEFAULT 15,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- 7. reservations — حجز النقاط
-- ============================================
CREATE TABLE reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  point_id UUID NOT NULL REFERENCES points(id),
  org_id UUID NOT NULL REFERENCES organizations(id),
  reserved_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ,
  status TEXT DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'cancelled', 'expired')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(point_id, status) -- نقطة واحدة = حجز واحد نشط فقط
);

-- ============================================
-- 8. weekly_plans — الخطط الأسبوعية
-- ============================================
CREATE TABLE weekly_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id),
  week_start DATE NOT NULL,
  status TEXT DEFAULT 'draft'
    CHECK (status IN ('draft', 'approved', 'active', 'completed')),
  plan_data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(org_id, week_start)
);

-- ============================================
-- 9. trips — الرحلات
-- ============================================
CREATE TABLE trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id),
  driver_id UUID REFERENCES drivers(id),
  station_id UUID NOT NULL REFERENCES stations(id),
  plan_id UUID REFERENCES weekly_plans(id),
  scheduled_date DATE NOT NULL,
  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'assigned', 'in_progress', 'completed', 'cancelled')),
  stops JSONB NOT NULL DEFAULT '[]',
  route_geometry JSONB,
  total_distance DOUBLE PRECISION DEFAULT 0,
  total_demand INTEGER DEFAULT 0,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- 10. deliveries — سجلات التسليم
-- ============================================
CREATE TABLE deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES trips(id),
  point_id UUID NOT NULL REFERENCES points(id),
  org_id UUID NOT NULL REFERENCES organizations(id),
  driver_id UUID NOT NULL REFERENCES drivers(id),
  station_id UUID NOT NULL REFERENCES stations(id),
  quantity INTEGER DEFAULT 15,
  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'loaded', 'in_transit', 'delivered', 'verified', 'cancelled')),
  loaded_at TIMESTAMPTZ,
  loaded_gps DOUBLE PRECISION[2],
  delivered_at TIMESTAMPTZ,
  delivered_gps DOUBLE PRECISION[2],
  pending_sync BOOLEAN DEFAULT false,
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- 11. exclusion_zones — مناطق الاستبعاد
-- ============================================
CREATE TABLE exclusion_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  zone_type TEXT NOT NULL CHECK (zone_type IN ('danger', 'buffer', 'restricted')),
  shape TEXT NOT NULL CHECK (shape IN ('circle', 'rectangle', 'polygon', 'street')),
  center_lat DOUBLE PRECISION,
  center_lng DOUBLE PRECISION,
  radius DOUBLE PRECISION,
  bounds JSONB,
  path JSONB,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================
-- 12. notifications — الإشعارات
-- ============================================
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Index for fast unread count
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE NOT is_read;

-- ============================================
-- 13. audit_log — سجل التدقيق
-- ============================================
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id UUID,
  details JSONB DEFAULT '{}',
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_audit_log_entity ON audit_log(entity, entity_id);
CREATE INDEX idx_audit_log_user ON audit_log(user_id, created_at DESC);

-- ============================================
-- Auto-update updated_at trigger
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to tables with updated_at
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_organizations_updated_at BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_stations_updated_at BEFORE UPDATE ON stations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_points_updated_at BEFORE UPDATE ON points
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_weekly_plans_updated_at BEFORE UPDATE ON weekly_plans
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_trips_updated_at BEFORE UPDATE ON trips
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
