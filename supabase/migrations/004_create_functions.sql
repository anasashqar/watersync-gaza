-- ============================================
-- WaterSync — Migration 004: Database Functions
-- ============================================
-- Server-side functions and triggers for
-- business logic that must run atomically.
-- ============================================

-- ============================================
-- Function: Auto-create profile after signup
-- ============================================
-- Triggered after a new user signs up via Supabase Auth.
-- Creates a corresponding profile row.
-- ============================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, role, full_name, phone, org_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'role', 'driver'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.raw_user_meta_data->>'phone',
    (NEW.raw_user_meta_data->>'org_id')::UUID
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Bind to auth.users insert
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================
-- Function: Log audit event
-- ============================================
-- Called from the service layer to record actions.
-- ============================================
CREATE OR REPLACE FUNCTION log_audit(
  p_user_id UUID,
  p_action TEXT,
  p_entity TEXT,
  p_entity_id UUID DEFAULT NULL,
  p_details JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO audit_log (user_id, action, entity, entity_id, details)
  VALUES (p_user_id, p_action, p_entity, p_entity_id, p_details)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Function: Update point status after delivery
-- ============================================
-- Automatically updates a point's status and last_supply
-- when a delivery is marked as 'delivered'.
-- ============================================
CREATE OR REPLACE FUNCTION update_point_on_delivery()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'delivered' AND OLD.status != 'delivered' THEN
    UPDATE points
    SET
      last_supply = NEW.delivered_at,
      status = 'supplied',
      updated_at = now()
    WHERE id = NEW.point_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER trg_delivery_updates_point
  AFTER UPDATE ON deliveries
  FOR EACH ROW
  WHEN (NEW.status = 'delivered')
  EXECUTE FUNCTION update_point_on_delivery();

-- ============================================
-- Function: Expire old reservations
-- ============================================
-- Can be called periodically (via cron or Edge Function)
-- to expire reservations past their expiry time.
-- ============================================
CREATE OR REPLACE FUNCTION expire_reservations()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE reservations
  SET status = 'expired'
  WHERE status = 'active'
    AND expires_at IS NOT NULL
    AND expires_at < now();

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- Function: Get organization stats
-- ============================================
-- Returns summary statistics for an organization.
-- Used in the dashboard and reports.
-- ============================================
CREATE OR REPLACE FUNCTION get_org_stats(p_org_id UUID)
RETURNS TABLE (
  total_trips BIGINT,
  completed_trips BIGINT,
  total_deliveries BIGINT,
  total_quantity BIGINT,
  active_drivers BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*) FROM trips WHERE org_id = p_org_id),
    (SELECT COUNT(*) FROM trips WHERE org_id = p_org_id AND status = 'completed'),
    (SELECT COUNT(*) FROM deliveries WHERE org_id = p_org_id AND status = 'delivered'),
    (SELECT COALESCE(SUM(quantity), 0) FROM deliveries WHERE org_id = p_org_id AND status = 'delivered'),
    (SELECT COUNT(*) FROM drivers WHERE org_id = p_org_id AND is_active = true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;
