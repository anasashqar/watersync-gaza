-- ============================================
-- WaterSync — Migration 002: Enable RLS
-- ============================================
-- Enables Row Level Security on all tables.
-- Implements the security model from SPEC.md:
--   Admin  → يرى ويُعدّل: كل شيء
--   NGO    → ترى: بياناتها فقط (org_id = user.org_id)
--   Driver → يرى: رحلته الحالية فقط
-- ============================================

-- ============================================
-- Helper: Get current user's role
-- ============================================
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================
-- Helper: Get current user's org_id
-- ============================================
CREATE OR REPLACE FUNCTION get_user_org_id()
RETURNS UUID AS $$
  SELECT org_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================
-- Helper: Check if current user is admin
-- ============================================
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================
-- profiles — ملفات المستخدمين
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
CREATE POLICY "profiles_read_own" ON profiles
  FOR SELECT USING (id = auth.uid());

-- Admin can read all profiles
CREATE POLICY "profiles_admin_read" ON profiles
  FOR SELECT USING (is_admin());

-- NGO can read profiles of their org members
CREATE POLICY "profiles_org_read" ON profiles
  FOR SELECT USING (org_id = get_user_org_id());

-- Users can update their own profile (limited fields)
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (id = auth.uid());

-- Admin can manage all profiles
CREATE POLICY "profiles_admin_all" ON profiles
  FOR ALL USING (is_admin());

-- ============================================
-- organizations — المؤسسات الإغاثية
-- ============================================
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- Everyone can read approved organizations
CREATE POLICY "organizations_read_approved" ON organizations
  FOR SELECT USING (status = 'approved' OR is_admin());

-- NGO can read their own org (any status)
CREATE POLICY "organizations_read_own" ON organizations
  FOR SELECT USING (id = get_user_org_id());

-- Admin can manage all organizations
CREATE POLICY "organizations_admin_all" ON organizations
  FOR ALL USING (is_admin());

-- Anyone can insert (apply for new org)
CREATE POLICY "organizations_insert" ON organizations
  FOR INSERT WITH CHECK (true);

-- ============================================
-- stations — محطات التعبئة
-- ============================================
ALTER TABLE stations ENABLE ROW LEVEL SECURITY;

-- Everyone can read stations
CREATE POLICY "stations_read_all" ON stations
  FOR SELECT USING (true);

-- Only admin can modify stations
CREATE POLICY "stations_admin_write" ON stations
  FOR ALL USING (is_admin());

-- ============================================
-- points — نقاط التوزيع
-- ============================================
ALTER TABLE points ENABLE ROW LEVEL SECURITY;

-- Everyone can read points
CREATE POLICY "points_read_all" ON points
  FOR SELECT USING (true);

-- Only admin can modify points
CREATE POLICY "points_admin_write" ON points
  FOR ALL USING (is_admin());

-- ============================================
-- contracts — التعاقدات
-- ============================================
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;

-- NGO can read their own contracts
CREATE POLICY "contracts_org_read" ON contracts
  FOR SELECT USING (
    org_id = get_user_org_id() OR is_admin()
  );

-- Admin can manage all contracts
CREATE POLICY "contracts_admin_all" ON contracts
  FOR ALL USING (is_admin());

-- ============================================
-- drivers — السائقون
-- ============================================
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Driver can read their own record
CREATE POLICY "drivers_read_own" ON drivers
  FOR SELECT USING (user_id = auth.uid());

-- NGO can read/manage their org's drivers
CREATE POLICY "drivers_org_read" ON drivers
  FOR SELECT USING (
    org_id = get_user_org_id() OR is_admin()
  );

-- NGO can create drivers for their org
CREATE POLICY "drivers_org_insert" ON drivers
  FOR INSERT WITH CHECK (
    org_id = get_user_org_id() OR is_admin()
  );

-- NGO can update their org's drivers
CREATE POLICY "drivers_org_update" ON drivers
  FOR UPDATE USING (
    org_id = get_user_org_id() OR is_admin()
  );

-- Admin can manage all drivers
CREATE POLICY "drivers_admin_all" ON drivers
  FOR ALL USING (is_admin());

-- ============================================
-- reservations — حجز النقاط
-- ============================================
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;

-- NGO can read their own reservations
CREATE POLICY "reservations_org_read" ON reservations
  FOR SELECT USING (
    org_id = get_user_org_id() OR is_admin()
  );

-- NGO can create reservations for their org
CREATE POLICY "reservations_org_insert" ON reservations
  FOR INSERT WITH CHECK (
    org_id = get_user_org_id() OR is_admin()
  );

-- NGO can update/cancel their own reservations
CREATE POLICY "reservations_org_update" ON reservations
  FOR UPDATE USING (
    org_id = get_user_org_id() OR is_admin()
  );

-- Admin can manage all reservations
CREATE POLICY "reservations_admin_all" ON reservations
  FOR ALL USING (is_admin());

-- ============================================
-- trips — الرحلات
-- ============================================
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;

-- Driver can read their assigned trips only
CREATE POLICY "trips_driver_read" ON trips
  FOR SELECT USING (
    driver_id IN (SELECT id FROM drivers WHERE user_id = auth.uid())
    OR org_id = get_user_org_id()
    OR is_admin()
  );

-- NGO can create/manage trips for their org
CREATE POLICY "trips_org_insert" ON trips
  FOR INSERT WITH CHECK (
    org_id = get_user_org_id() OR is_admin()
  );

CREATE POLICY "trips_org_update" ON trips
  FOR UPDATE USING (
    org_id = get_user_org_id() OR is_admin()
  );

-- Admin can manage all trips
CREATE POLICY "trips_admin_all" ON trips
  FOR ALL USING (is_admin());

-- ============================================
-- deliveries — سجلات التسليم
-- ============================================
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;

-- NGO/Driver can read their org's deliveries
CREATE POLICY "deliveries_org_read" ON deliveries
  FOR SELECT USING (
    org_id = get_user_org_id()
    OR driver_id IN (SELECT id FROM drivers WHERE user_id = auth.uid())
    OR is_admin()
  );

-- Driver can insert deliveries for their trips
CREATE POLICY "deliveries_driver_insert" ON deliveries
  FOR INSERT WITH CHECK (
    driver_id IN (SELECT id FROM drivers WHERE user_id = auth.uid())
    OR is_admin()
  );

-- Driver can update their own pending deliveries
CREATE POLICY "deliveries_driver_update" ON deliveries
  FOR UPDATE USING (
    driver_id IN (SELECT id FROM drivers WHERE user_id = auth.uid())
    OR org_id = get_user_org_id()
    OR is_admin()
  );

-- Admin can manage all deliveries
CREATE POLICY "deliveries_admin_all" ON deliveries
  FOR ALL USING (is_admin());

-- ============================================
-- weekly_plans — الخطط الأسبوعية
-- ============================================
ALTER TABLE weekly_plans ENABLE ROW LEVEL SECURITY;

-- NGO can read their own plans
CREATE POLICY "weekly_plans_org_read" ON weekly_plans
  FOR SELECT USING (
    org_id = get_user_org_id() OR is_admin()
  );

-- NGO can create/update plans for their org
CREATE POLICY "weekly_plans_org_insert" ON weekly_plans
  FOR INSERT WITH CHECK (
    org_id = get_user_org_id() OR is_admin()
  );

CREATE POLICY "weekly_plans_org_update" ON weekly_plans
  FOR UPDATE USING (
    org_id = get_user_org_id() OR is_admin()
  );

-- Admin can manage all plans
CREATE POLICY "weekly_plans_admin_all" ON weekly_plans
  FOR ALL USING (is_admin());

-- ============================================
-- exclusion_zones — مناطق الاستبعاد
-- ============================================
ALTER TABLE exclusion_zones ENABLE ROW LEVEL SECURITY;

-- Everyone can read exclusion zones
CREATE POLICY "exclusion_zones_read_all" ON exclusion_zones
  FOR SELECT USING (true);

-- Only admin can modify exclusion zones
CREATE POLICY "exclusion_zones_admin_write" ON exclusion_zones
  FOR ALL USING (is_admin());

-- ============================================
-- notifications — الإشعارات
-- ============================================
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can only see their own notifications
CREATE POLICY "notifications_own" ON notifications
  FOR ALL USING (user_id = auth.uid());

-- Admin can manage all notifications (for system alerts)
CREATE POLICY "notifications_admin_all" ON notifications
  FOR ALL USING (is_admin());

-- ============================================
-- audit_log — سجل التدقيق
-- ============================================
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Only admin can read audit logs
CREATE POLICY "audit_log_admin_read" ON audit_log
  FOR SELECT USING (is_admin());

-- Anyone can insert (logging happens from service layer)
CREATE POLICY "audit_log_insert" ON audit_log
  FOR INSERT WITH CHECK (true);
