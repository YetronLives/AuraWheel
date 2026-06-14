-- =============================================================================
-- AuraWheel - RA Referral Linking (Migration 0003)
-- -----------------------------------------------------------------------------
-- Introduces a personal RA referral code that links residents to a specific RA.
-- - users.ra_referral_code: each RA/admin's unique shareable code
-- - users.assigned_ra_id: the RA a resident is linked to
-- - redeem_resident_referral(): residents enter an RA code to link
-- - is_ra_for_resident() becomes link-based, scoping all RA visibility to the
--   residents linked to that RA (admins keep full access via is_admin()).
--
-- Run in the Supabase SQL editor after 0002_residence_pivot.sql.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------------
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS assigned_ra_id UUID REFERENCES public.users(id) ON DELETE SET NULL;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS ra_referral_code TEXT UNIQUE;

CREATE INDEX IF NOT EXISTS idx_users_assigned_ra_id ON public.users(assigned_ra_id);
CREATE INDEX IF NOT EXISTS idx_users_ra_referral_code ON public.users(ra_referral_code);

-- ---------------------------------------------------------------------------
-- 2. Referral code generation
-- ---------------------------------------------------------------------------
-- Generates a short, human-friendly, collision-checked code (e.g. "RA-7K2QX").
CREATE OR REPLACE FUNCTION public.generate_ra_referral_code()
RETURNS TEXT AS $$
DECLARE
  v_alphabet TEXT := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code TEXT;
  v_i INTEGER;
BEGIN
  LOOP
    v_code := 'RA-';
    FOR v_i IN 1..5 LOOP
      v_code := v_code || substr(v_alphabet, floor(random() * length(v_alphabet) + 1)::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.users WHERE ra_referral_code = v_code);
  END LOOP;
  RETURN v_code;
END;
$$ LANGUAGE plpgsql;

-- Ensure RAs/admins always have a referral code.
CREATE OR REPLACE FUNCTION public.ensure_ra_referral_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role IN ('ra', 'admin') AND NEW.ra_referral_code IS NULL THEN
    NEW.ra_referral_code := public.generate_ra_referral_code();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS ensure_ra_referral_code_trigger ON public.users;
CREATE TRIGGER ensure_ra_referral_code_trigger
  BEFORE INSERT OR UPDATE OF role ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.ensure_ra_referral_code();

-- Backfill existing RAs/admins.
UPDATE public.users
SET ra_referral_code = public.generate_ra_referral_code()
WHERE role IN ('ra', 'admin') AND ra_referral_code IS NULL;

-- ---------------------------------------------------------------------------
-- 3. redeem_ra_code(): ensure a referral code exists after promotion
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.redeem_ra_code(p_code TEXT)
RETURNS public.users AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_invite public.ra_invite_codes%ROWTYPE;
  v_hall_name TEXT;
  v_user public.users%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_invite
  FROM public.ra_invite_codes
  WHERE code = p_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  IF v_invite.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'Invite code already used';
  END IF;

  IF v_invite.expires_at IS NOT NULL AND v_invite.expires_at < NOW() THEN
    RAISE EXCEPTION 'Invite code expired';
  END IF;

  SELECT name INTO v_hall_name
  FROM public.residence_halls
  WHERE id = v_invite.residence_hall_id;

  UPDATE public.users
  SET role = v_invite.role,
      residence_hall_id = COALESCE(v_invite.residence_hall_id, residence_hall_id),
      residence_hall = COALESCE(v_hall_name, residence_hall),
      floor = COALESCE(v_invite.floor, floor),
      ra_referral_code = COALESCE(ra_referral_code, public.generate_ra_referral_code()),
      updated_at = NOW()
  WHERE id = v_uid
  RETURNING * INTO v_user;

  IF v_invite.residence_hall_id IS NOT NULL THEN
    INSERT INTO public.ra_assignments (ra_id, residence_hall_id, floor)
    VALUES (v_uid, v_invite.residence_hall_id, v_invite.floor)
    ON CONFLICT (ra_id, residence_hall_id, floor) DO NOTHING;
  END IF;

  UPDATE public.ra_invite_codes
  SET used_by = v_uid, used_at = NOW()
  WHERE id = v_invite.id;

  RETURN v_user;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- 4. redeem_resident_referral(): resident links to a specific RA
-- ---------------------------------------------------------------------------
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
    AND role IN ('ra', 'admin');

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
-- 5. Link-based RA visibility
-- ---------------------------------------------------------------------------
-- An RA can see a resident only when that resident is linked to them via the
-- referral code (assigned_ra_id). Admins are handled separately by is_admin()
-- in the RLS policies.
CREATE OR REPLACE FUNCTION public.is_ra_for_resident(p_resident UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users res
    WHERE res.id = p_resident
      AND res.assigned_ra_id = auth.uid()
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- 6. Attribute auto low-mood flags to the resident's linked RA
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_low_mood_flag()
RETURNS TRIGGER AS $$
DECLARE
  v_threshold INTEGER := 3;
  v_severity flag_severity;
  v_ra_id UUID;
BEGIN
  IF NEW.intensity IS NULL OR NEW.intensity > v_threshold THEN
    RETURN NEW;
  END IF;

  v_severity := CASE WHEN NEW.intensity <= 1 THEN 'high'
                     WHEN NEW.intensity <= 2 THEN 'medium'
                     ELSE 'low' END;

  IF EXISTS (
    SELECT 1 FROM public.resident_flags
    WHERE resident_id = NEW.user_id
      AND source = 'low_mood'
      AND status = 'open'
      AND created_at > NOW() - INTERVAL '24 hours'
  ) THEN
    RETURN NEW;
  END IF;

  SELECT assigned_ra_id INTO v_ra_id FROM public.users WHERE id = NEW.user_id;

  INSERT INTO public.resident_flags (resident_id, ra_id, source, severity, note)
  VALUES (
    NEW.user_id,
    v_ra_id,
    'low_mood',
    v_severity,
    'Auto-flagged: low mood intensity (' || NEW.intensity || ') for ' || NEW.primary_emotion
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
