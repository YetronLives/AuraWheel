-- =============================================================================
-- AuraWheel - Schedule enhancements & CA/CC permissions (Migration 0005)
-- -----------------------------------------------------------------------------
-- Run AFTER 0004_add_ca_cc_roles.sql (the ca/cc enum values must already exist
-- and be committed before this migration references them).
--
-- - Broadens the staff helper to include CA/CC; adds is_supervisor() (cc/admin)
-- - Lets CA/CC receive referral codes and be linked to by residents (like RAs)
-- - Adds class_schedules columns: map-linked location, color, semester
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Staff permission helpers
-- ---------------------------------------------------------------------------
-- Staff = admin, RA, CA, or CC. Name kept as is_admin_or_ra() so existing RLS
-- policies that call it automatically include the new roles.
CREATE OR REPLACE FUNCTION is_admin_or_ra()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra', 'ca', 'cc')
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Supervisor = Community Coordinator or admin (for future supervisor-scoped RLS).
CREATE OR REPLACE FUNCTION is_supervisor()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'cc')
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- 2. Referral code support for CA/CC (mirror RA/admin behavior)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ensure_ra_referral_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role IN ('ra', 'admin', 'ca', 'cc') AND NEW.ra_referral_code IS NULL THEN
    NEW.ra_referral_code := public.generate_ra_referral_code();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS ensure_ra_referral_code_trigger ON public.users;
CREATE TRIGGER ensure_ra_referral_code_trigger
  BEFORE INSERT OR UPDATE OF role ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.ensure_ra_referral_code();

-- Backfill codes for any existing staff that are missing one.
UPDATE public.users
SET ra_referral_code = public.generate_ra_referral_code()
WHERE role IN ('ra', 'admin', 'ca', 'cc') AND ra_referral_code IS NULL;

-- Residents may link to any referral-code holder (RA/admin/CA/CC).
CREATE OR REPLACE FUNCTION public.redeem_resident_referral(p_code TEXT)
RETURNS public.users AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_ra public.users%ROWTYPE;
  v_user public.users%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_ra
  FROM public.users
  WHERE ra_referral_code = upper(btrim(p_code))
    AND role IN ('ra', 'admin', 'ca', 'cc');

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid referral code';
  END IF;

  IF v_ra.id = v_uid THEN
    RAISE EXCEPTION 'You cannot link to your own code';
  END IF;

  UPDATE public.users
  SET assigned_ra_id = v_ra.id,
      residence_hall_id = COALESCE(v_ra.residence_hall_id, residence_hall_id),
      residence_hall = COALESCE(v_ra.residence_hall, residence_hall),
      campus = COALESCE(v_ra.campus, campus),
      updated_at = NOW()
  WHERE id = v_uid
  RETURNING * INTO v_user;

  RETURN v_user;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- 3. class_schedules: map-linked location, color, semester
-- ---------------------------------------------------------------------------
ALTER TABLE public.class_schedules ADD COLUMN IF NOT EXISTS place_id UUID;
ALTER TABLE public.class_schedules ADD COLUMN IF NOT EXISTS location_text TEXT;
ALTER TABLE public.class_schedules ADD COLUMN IF NOT EXISTS color TEXT;
ALTER TABLE public.class_schedules ADD COLUMN IF NOT EXISTS semester TEXT;

-- Link a class to a campus place (added as a constraint so it is idempotent).
DO $$ BEGIN
  ALTER TABLE public.class_schedules
    ADD CONSTRAINT class_schedules_place_id_fkey
    FOREIGN KEY (place_id) REFERENCES public.campus_places(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
