-- =============================================================================
-- Campaura - Multi-tenancy (Migration 0009)
-- -----------------------------------------------------------------------------
-- Every shared record now belongs to a school, and every policy is scoped to
-- the caller's school. Campuses become rows instead of the KSU-only
-- campus_type enum. Existing data is backfilled to Kennesaw State University.
--
-- The legacy text/enum columns (users.school, *.campus, announcements.
-- target_campus / target_residence_hall, events.target_campus) are kept for
-- now and dropped in a later migration once no client reads them.
--
-- Section 6 replaces ALL row-level policies in the public schema; it is the
-- single place to read the access rules.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Schools and campuses
-- -----------------------------------------------------------------------------
ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS short_name TEXT,
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'America/New_York',
  ADD COLUMN IF NOT EXISTS email_domains TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS website_url TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

UPDATE public.schools
SET slug = COALESCE(slug, trim(both '-' from regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g')));

ALTER TABLE public.schools ALTER COLUMN slug SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_schools_slug ON public.schools(slug);

DROP TRIGGER IF EXISTS update_schools_updated_at ON public.schools;
CREATE TRIGGER update_schools_updated_at
  BEFORE UPDATE ON public.schools
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Pilot school.
INSERT INTO public.schools (name, slug, short_name, email_domains, website_url, is_active)
VALUES ('Kennesaw State University', 'kennesaw-state-university', 'KSU',
        ARRAY['students.kennesaw.edu', 'kennesaw.edu'], 'https://www.kennesaw.edu', true)
ON CONFLICT (slug) DO UPDATE
SET short_name = EXCLUDED.short_name,
    email_domains = EXCLUDED.email_domains,
    website_url = EXCLUDED.website_url,
    is_active = true;

CREATE TABLE IF NOT EXISTS public.campuses (
  id UUID PRIMARY KEY DEFAULT extensions.uuid_generate_v4(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  latitude NUMERIC(9,6),
  longitude NUMERIC(9,6),
  latitude_delta NUMERIC(6,4) NOT NULL DEFAULT 0.015,
  longitude_delta NUMERIC(6,4) NOT NULL DEFAULT 0.015,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, name)
);
CREATE INDEX IF NOT EXISTS idx_campuses_school ON public.campuses(school_id);
ALTER TABLE public.campuses ENABLE ROW LEVEL SECURITY;

INSERT INTO public.campuses (school_id, name, latitude, longitude, latitude_delta, longitude_delta)
SELECT s.id, c.name, c.lat, c.lng, c.delta, c.delta
FROM public.schools s
CROSS JOIN (VALUES
  ('Kennesaw', 34.038300, -84.581400, 0.016),
  ('Marietta', 33.938800, -84.521400, 0.013)
) AS c(name, lat, lng, delta)
WHERE s.slug = 'kennesaw-state-university'
ON CONFLICT (school_id, name) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. school_id / campus_id columns
-- -----------------------------------------------------------------------------
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS campus_id UUID REFERENCES public.campuses(id) ON DELETE SET NULL;

ALTER TABLE public.residence_halls
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS campus_id UUID REFERENCES public.campuses(id) ON DELETE SET NULL;
ALTER TABLE public.residence_halls ALTER COLUMN campus DROP NOT NULL;

ALTER TABLE public.campus_places
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS campus_id UUID REFERENCES public.campuses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.campus_resources
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS campus_id UUID REFERENCES public.campuses(id) ON DELETE SET NULL;

ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS target_campus_id UUID REFERENCES public.campuses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS target_residence_hall_id UUID REFERENCES public.residence_halls(id) ON DELETE SET NULL;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS target_campus_id UUID REFERENCES public.campuses(id) ON DELETE SET NULL;

ALTER TABLE public.study_groups
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE;

ALTER TABLE public.ra_invite_codes
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE;

ALTER TABLE public.duty_shifts
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE;
ALTER TABLE public.rounds_log
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE;
ALTER TABLE public.maintenance_requests
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE;
ALTER TABLE public.recognitions
  ADD COLUMN IF NOT EXISTS school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE;

-- -----------------------------------------------------------------------------
-- 3. Backfill existing data to the pilot school
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_ksu UUID;
BEGIN
  SELECT id INTO v_ksu FROM public.schools WHERE slug = 'kennesaw-state-university';

  UPDATE public.residence_halls SET school_id = v_ksu WHERE school_id IS NULL;
  UPDATE public.campus_places SET school_id = v_ksu WHERE school_id IS NULL;
  UPDATE public.campus_resources SET school_id = v_ksu WHERE school_id IS NULL;
  UPDATE public.announcements SET school_id = v_ksu WHERE school_id IS NULL;
  UPDATE public.events SET school_id = v_ksu WHERE school_id IS NULL;
  UPDATE public.study_groups SET school_id = v_ksu WHERE school_id IS NULL;
  UPDATE public.ra_invite_codes SET school_id = v_ksu WHERE school_id IS NULL;
  UPDATE public.duty_shifts SET school_id = v_ksu WHERE school_id IS NULL;
  UPDATE public.rounds_log SET school_id = v_ksu WHERE school_id IS NULL;
  UPDATE public.maintenance_requests SET school_id = v_ksu WHERE school_id IS NULL;
  UPDATE public.recognitions SET school_id = v_ksu WHERE school_id IS NULL;

  -- Users: anyone who picked KSU, lives in a KSU hall, or is staff.
  UPDATE public.users u
  SET school_id = v_ksu
  WHERE u.school_id IS NULL
    AND (
      u.school ILIKE '%kennesaw%'
      OR u.residence_hall_id IS NOT NULL
      OR u.role IN ('admin', 'ra', 'ca', 'cc')
    );
END $$;

-- Campus enum -> campus rows (matched by name within the school).
UPDATE public.users t SET campus_id = c.id
FROM public.campuses c
WHERE t.campus_id IS NULL AND t.campus IS NOT NULL
  AND c.school_id = t.school_id AND c.name = t.campus::TEXT;

UPDATE public.residence_halls t SET campus_id = c.id
FROM public.campuses c
WHERE t.campus_id IS NULL AND t.campus IS NOT NULL
  AND c.school_id = t.school_id AND c.name = t.campus::TEXT;

UPDATE public.campus_places t SET campus_id = c.id
FROM public.campuses c
WHERE t.campus_id IS NULL AND t.campus IS NOT NULL
  AND c.school_id = t.school_id AND c.name = t.campus::TEXT;

UPDATE public.campus_resources t SET campus_id = c.id
FROM public.campuses c
WHERE t.campus_id IS NULL AND t.campus IS NOT NULL
  AND c.school_id = t.school_id AND c.name = t.campus::TEXT;

UPDATE public.announcements t SET target_campus_id = c.id
FROM public.campuses c
WHERE t.target_campus_id IS NULL AND t.target_campus IS NOT NULL
  AND c.school_id = t.school_id AND c.name = t.target_campus::TEXT;

UPDATE public.events t SET target_campus_id = c.id
FROM public.campuses c
WHERE t.target_campus_id IS NULL AND t.target_campus IS NOT NULL
  AND c.school_id = t.school_id AND c.name = t.target_campus::TEXT;

UPDATE public.announcements t SET target_residence_hall_id = h.id
FROM public.residence_halls h
WHERE t.target_residence_hall_id IS NULL AND t.target_residence_hall IS NOT NULL
  AND h.school_id = t.school_id AND h.name = t.target_residence_hall;

UPDATE public.users u SET school = s.name
FROM public.schools s
WHERE u.school_id = s.id AND u.school IS DISTINCT FROM s.name;

-- Legacy KSU defaults no longer apply.
ALTER TABLE public.residence_halls ALTER COLUMN school DROP DEFAULT;
ALTER TABLE public.campus_places ALTER COLUMN school DROP DEFAULT;
ALTER TABLE public.campus_resources ALTER COLUMN school DROP DEFAULT;
ALTER TABLE public.residence_halls ALTER COLUMN school DROP NOT NULL;
ALTER TABLE public.campus_places ALTER COLUMN school DROP NOT NULL;
ALTER TABLE public.campus_resources ALTER COLUMN school DROP NOT NULL;

-- -----------------------------------------------------------------------------
-- 4. Tenant helper functions
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_school_id()
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT school_id FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_campus_id()
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT campus_id FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_residence_hall_id()
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT residence_hall_id FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_school_staff()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND school_id IS NOT NULL AND role IN ('admin', 'ra', 'ca', 'cc')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_school_supervisor()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND school_id IS NOT NULL AND role IN ('admin', 'cc')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_school_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND school_id IS NOT NULL AND role = 'admin'
  );
$$;

-- True when the caller is an admin at the same school as p_user.
CREATE OR REPLACE FUNCTION public.is_school_admin_for(p_user UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users me
    JOIN public.users them ON them.id = p_user
    WHERE me.id = auth.uid()
      AND me.role = 'admin'
      AND me.school_id IS NOT NULL
      AND me.school_id = them.school_id
  );
$$;

-- The caller is the resident's linked RA at the same school.
CREATE OR REPLACE FUNCTION public.is_ra_for_resident(p_resident UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users res
    JOIN public.users me ON me.id = auth.uid()
    WHERE res.id = p_resident
      AND res.assigned_ra_id = me.id
      AND res.school_id = me.school_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_group_manager(p_group UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = p_group AND user_id = auth.uid() AND role IN ('owner', 'moderator')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_group_member(p_group UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = p_group AND user_id = auth.uid()
  );
$$;

-- Older helpers keep their names (storage policies use them) but now require
-- the caller to belong to a school.
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$ SELECT public.is_school_admin(); $$;

CREATE OR REPLACE FUNCTION public.is_admin_or_ra() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$ SELECT public.is_school_staff(); $$;

CREATE OR REPLACE FUNCTION public.is_supervisor() RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp
AS $$ SELECT public.is_school_supervisor(); $$;

-- Name/role lookup for people in the caller's school (chat senders, event
-- attendees, recognition authors) without exposing full profile rows.
CREATE OR REPLACE FUNCTION public.get_profiles(p_ids UUID[])
RETURNS TABLE (id UUID, name TEXT, role public.user_role, residence_hall TEXT)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT u.id, u.name, u.role, u.residence_hall
  FROM public.users u
  WHERE u.id = ANY (p_ids)
    AND u.school_id IS NOT NULL
    AND u.school_id = public.current_school_id();
$$;

-- -----------------------------------------------------------------------------
-- 5. Defaults, integrity and school selection
-- -----------------------------------------------------------------------------
-- New shared rows default to the creator's school; policies verify it.
ALTER TABLE public.campus_places ALTER COLUMN school_id SET DEFAULT public.current_school_id();
ALTER TABLE public.campus_places ALTER COLUMN created_by SET DEFAULT auth.uid();
ALTER TABLE public.campus_resources ALTER COLUMN school_id SET DEFAULT public.current_school_id();
ALTER TABLE public.residence_halls ALTER COLUMN school_id SET DEFAULT public.current_school_id();
ALTER TABLE public.announcements ALTER COLUMN school_id SET DEFAULT public.current_school_id();
ALTER TABLE public.events ALTER COLUMN school_id SET DEFAULT public.current_school_id();
ALTER TABLE public.study_groups ALTER COLUMN school_id SET DEFAULT public.current_school_id();
ALTER TABLE public.ra_invite_codes ALTER COLUMN school_id SET DEFAULT public.current_school_id();
ALTER TABLE public.duty_shifts ALTER COLUMN school_id SET DEFAULT public.current_school_id();
ALTER TABLE public.rounds_log ALTER COLUMN school_id SET DEFAULT public.current_school_id();
ALTER TABLE public.maintenance_requests ALTER COLUMN school_id SET DEFAULT public.current_school_id();
ALTER TABLE public.recognitions ALTER COLUMN school_id SET DEFAULT public.current_school_id();

ALTER TABLE public.campus_places ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.campus_resources ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.residence_halls ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.announcements ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.events ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.study_groups ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.ra_invite_codes ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.duty_shifts ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.rounds_log ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.maintenance_requests ALTER COLUMN school_id SET NOT NULL;
ALTER TABLE public.recognitions ALTER COLUMN school_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_users_school ON public.users(school_id);
CREATE INDEX IF NOT EXISTS idx_residence_halls_school ON public.residence_halls(school_id);
CREATE INDEX IF NOT EXISTS idx_campus_places_school ON public.campus_places(school_id);
CREATE INDEX IF NOT EXISTS idx_campus_resources_school ON public.campus_resources(school_id);
CREATE INDEX IF NOT EXISTS idx_announcements_school_created ON public.announcements(school_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_school_starts ON public.events(school_id, starts_at);
CREATE INDEX IF NOT EXISTS idx_study_groups_school ON public.study_groups(school_id);
CREATE INDEX IF NOT EXISTS idx_ra_invite_codes_school ON public.ra_invite_codes(school_id);
CREATE INDEX IF NOT EXISTS idx_duty_shifts_school ON public.duty_shifts(school_id);
CREATE INDEX IF NOT EXISTS idx_rounds_log_school ON public.rounds_log(school_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_school ON public.maintenance_requests(school_id);
CREATE INDEX IF NOT EXISTS idx_recognitions_school ON public.recognitions(school_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_group_members_user ON public.group_members(user_id);

-- Users: school changes only through set_my_school(); campus and hall must
-- belong to the user's school.
CREATE OR REPLACE FUNCTION public.guard_user_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  -- API callers run as anon/authenticated. SECURITY DEFINER functions (code
  -- redemption, school selection, admin RPCs) and the service role run as
  -- other roles.
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.role := 'student';
    NEW.assigned_ra_id := NULL;
    NEW.ra_referral_code := NULL;
    NEW.school_id := NULL;
    NEW.campus_id := NULL;
    NEW.residence_hall_id := NULL;
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.role IS DISTINCT FROM OLD.role
     OR NEW.assigned_ra_id IS DISTINCT FROM OLD.assigned_ra_id
     OR NEW.ra_referral_code IS DISTINCT FROM OLD.ra_referral_code
     OR NEW.school_id IS DISTINCT FROM OLD.school_id THEN
    RAISE EXCEPTION 'Role, school, RA link, referral code and email cannot be changed from the app'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.campus_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.campuses WHERE id = NEW.campus_id AND school_id = NEW.school_id
  ) THEN
    RAISE EXCEPTION 'That campus is not part of your school' USING ERRCODE = '23514';
  END IF;

  IF NEW.residence_hall_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.residence_halls WHERE id = NEW.residence_hall_id AND school_id = NEW.school_id
  ) THEN
    RAISE EXCEPTION 'That residence hall is not part of your school' USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_my_school(p_school_id UUID)
RETURNS public.users
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_me public.users%ROWTYPE;
  v_school public.schools%ROWTYPE;
  v_only_campus UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_me FROM public.users WHERE id = v_uid;
  SELECT * INTO v_school FROM public.schools WHERE id = p_school_id AND is_active;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'That school is not available yet' USING ERRCODE = '22023';
  END IF;

  IF v_me.school_id = p_school_id THEN
    RETURN v_me;
  END IF;

  IF v_me.role <> 'student' AND v_me.school_id IS NOT NULL THEN
    RAISE EXCEPTION 'Staff accounts stay with their school. Ask your housing admin to move you.'
      USING ERRCODE = '42501';
  END IF;

  -- Schools with a single campus skip the campus step.
  SELECT CASE WHEN COUNT(*) = 1 THEN MIN(id::TEXT)::UUID END INTO v_only_campus
  FROM public.campuses WHERE school_id = p_school_id AND is_active;

  UPDATE public.users
  SET school_id = p_school_id,
      school = v_school.name,
      campus_id = v_only_campus,
      campus = NULL,
      residence_hall_id = NULL,
      residence_hall = NULL,
      floor = NULL,
      room_number = NULL,
      assigned_ra_id = NULL,
      updated_at = NOW()
  WHERE id = v_uid
  RETURNING * INTO v_me;

  RETURN v_me;
END;
$$;

-- Code redemption: codes only work within one school.
CREATE OR REPLACE FUNCTION public.redeem_ra_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_me public.users%ROWTYPE;
  v_invite public.ra_invite_codes%ROWTYPE;
  v_hall public.residence_halls%ROWTYPE;
  v_user public.users%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF public.redemption_attempts_exceeded(v_uid) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Too many attempts. Try again in 15 minutes.');
  END IF;

  SELECT * INTO v_me FROM public.users WHERE id = v_uid;

  SELECT * INTO v_invite
  FROM public.ra_invite_codes
  WHERE upper(code) = upper(btrim(p_code))
  FOR UPDATE;

  IF NOT FOUND
     OR v_invite.used_at IS NOT NULL
     OR (v_invite.expires_at IS NOT NULL AND v_invite.expires_at < NOW())
     OR (v_me.school_id IS NOT NULL AND v_me.school_id <> v_invite.school_id) THEN
    INSERT INTO public.code_redemption_attempts (user_id, kind) VALUES (v_uid, 'ra_invite');
    RETURN jsonb_build_object('ok', false, 'error', 'That code is invalid, expired, or already used.');
  END IF;

  SELECT * INTO v_hall FROM public.residence_halls WHERE id = v_invite.residence_hall_id;

  UPDATE public.users
  SET role = v_invite.role,
      school_id = v_invite.school_id,
      school = (SELECT name FROM public.schools WHERE id = v_invite.school_id),
      residence_hall_id = COALESCE(v_hall.id, residence_hall_id),
      residence_hall = COALESCE(v_hall.name, residence_hall),
      campus_id = COALESCE(v_hall.campus_id, campus_id),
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

  UPDATE public.ra_invite_codes SET used_by = v_uid, used_at = NOW() WHERE id = v_invite.id;
  INSERT INTO public.code_redemption_attempts (user_id, kind, succeeded) VALUES (v_uid, 'ra_invite', true);

  RETURN jsonb_build_object('ok', true, 'user', to_jsonb(v_user));
END;
$$;

CREATE OR REPLACE FUNCTION public.redeem_resident_referral(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_me public.users%ROWTYPE;
  v_ra public.users%ROWTYPE;
  v_user public.users%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF public.redemption_attempts_exceeded(v_uid) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Too many attempts. Try again in 15 minutes.');
  END IF;

  SELECT * INTO v_me FROM public.users WHERE id = v_uid;

  SELECT * INTO v_ra
  FROM public.users
  WHERE ra_referral_code = upper(btrim(p_code))
    AND role IN ('ra', 'admin', 'ca', 'cc')
    AND school_id IS NOT NULL;

  IF NOT FOUND OR (v_me.school_id IS NOT NULL AND v_me.school_id <> v_ra.school_id) THEN
    INSERT INTO public.code_redemption_attempts (user_id, kind) VALUES (v_uid, 'resident_referral');
    RETURN jsonb_build_object('ok', false, 'error', 'That code is not valid. Check it with your RA.');
  END IF;

  IF v_ra.id = v_uid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You cannot link to your own code.');
  END IF;

  UPDATE public.users
  SET assigned_ra_id = v_ra.id,
      school_id = v_ra.school_id,
      school = v_ra.school,
      campus_id = COALESCE(v_ra.campus_id, campus_id),
      residence_hall_id = COALESCE(v_ra.residence_hall_id, residence_hall_id),
      residence_hall = COALESCE(v_ra.residence_hall, residence_hall),
      updated_at = NOW()
  WHERE id = v_uid
  RETURNING * INTO v_user;

  INSERT INTO public.code_redemption_attempts (user_id, kind, succeeded) VALUES (v_uid, 'resident_referral', true);

  RETURN jsonb_build_object('ok', true, 'user', to_jsonb(v_user));
END;
$$;

-- -----------------------------------------------------------------------------
-- 6. Row-level security: the complete rule set for the public schema
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  p RECORD;
BEGIN
  FOR p IN SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'public' LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, p.tablename);
  END LOOP;
END $$;

-- Schools and campuses ---------------------------------------------------------
CREATE POLICY "Active schools are public" ON public.schools
  FOR SELECT TO anon USING (is_active);
CREATE POLICY "View active schools and own school" ON public.schools
  FOR SELECT TO authenticated
  USING (is_active OR id = (SELECT public.current_school_id()));
CREATE POLICY "Admins update own school" ON public.schools
  FOR UPDATE TO authenticated
  USING (id = (SELECT public.current_school_id()) AND (SELECT public.is_school_admin()))
  WITH CHECK (id = (SELECT public.current_school_id()) AND (SELECT public.is_school_admin()));

CREATE POLICY "View campuses" ON public.campuses
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    OR EXISTS (SELECT 1 FROM public.schools s WHERE s.id = campuses.school_id AND s.is_active)
  );
CREATE POLICY "Admins manage campuses" ON public.campuses
  FOR ALL TO authenticated
  USING (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_admin()))
  WITH CHECK (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_admin()));

-- Users ---------------------------------------------------------------------
CREATE POLICY "Users view own profile" ON public.users
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()));
CREATE POLICY "RAs and supervisors view residents" ON public.users
  FOR SELECT TO authenticated
  USING (
    public.is_ra_for_resident(id)
    OR (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_supervisor()))
  );
CREATE POLICY "Users insert own profile" ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY "Users update own profile" ON public.users
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- Personal data (owner only) ----------------------------------------------------
CREATE POLICY "Own preferences" ON public.user_preferences
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Own class schedule" ON public.class_schedules
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Own tasks" ON public.tasks
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Own AI chat sessions" ON public.ai_chat_sessions
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Own push tokens" ON public.user_push_tokens
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Own AI usage" ON public.ai_usage
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Wellbeing data: owner, their linked RA, and admins at their school -----------
CREATE POLICY "Own mood logs" ON public.mood_logs
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "RA and school admin view mood logs" ON public.mood_logs
  FOR SELECT TO authenticated
  USING (public.is_ra_for_resident(user_id) OR public.is_school_admin_for(user_id));

CREATE POLICY "Own wellness metrics" ON public.wellness_metrics
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "RA and school admin view wellness metrics" ON public.wellness_metrics
  FOR SELECT TO authenticated
  USING (public.is_ra_for_resident(user_id) OR public.is_school_admin_for(user_id));

CREATE POLICY "Own daily summaries" ON public.daily_mood_summary
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "RA and school admin view daily summaries" ON public.daily_mood_summary
  FOR SELECT TO authenticated
  USING (public.is_ra_for_resident(user_id) OR public.is_school_admin_for(user_id));

CREATE POLICY "Own weekly summaries" ON public.weekly_mood_summary
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "RA and school admin view weekly summaries" ON public.weekly_mood_summary
  FOR SELECT TO authenticated
  USING (public.is_ra_for_resident(user_id) OR public.is_school_admin_for(user_id));

CREATE POLICY "Own monthly summaries" ON public.monthly_mood_summary
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "RA and school admin view monthly summaries" ON public.monthly_mood_summary
  FOR SELECT TO authenticated
  USING (public.is_ra_for_resident(user_id) OR public.is_school_admin_for(user_id));

CREATE POLICY "Own yearly summaries" ON public.yearly_mood_summary
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "RA and school admin view yearly summaries" ON public.yearly_mood_summary
  FOR SELECT TO authenticated
  USING (public.is_ra_for_resident(user_id) OR public.is_school_admin_for(user_id));

-- Campus directory -------------------------------------------------------------
CREATE POLICY "View own school halls" ON public.residence_halls
  FOR SELECT TO authenticated
  USING (school_id = (SELECT public.current_school_id()));
CREATE POLICY "Admins manage halls" ON public.residence_halls
  FOR ALL TO authenticated
  USING (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_admin()))
  WITH CHECK (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_admin()));

CREATE POLICY "View own school places" ON public.campus_places
  FOR SELECT TO authenticated
  USING (school_id = (SELECT public.current_school_id()));
CREATE POLICY "Staff add places" ON public.campus_places
  FOR INSERT TO authenticated
  WITH CHECK (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_staff()));
CREATE POLICY "Supervisors and authors update places" ON public.campus_places
  FOR UPDATE TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND ((SELECT public.is_school_supervisor()) OR (created_by = (SELECT auth.uid()) AND (SELECT public.is_school_staff())))
  )
  WITH CHECK (school_id = (SELECT public.current_school_id()));
CREATE POLICY "Supervisors and authors delete places" ON public.campus_places
  FOR DELETE TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND ((SELECT public.is_school_supervisor()) OR (created_by = (SELECT auth.uid()) AND (SELECT public.is_school_staff())))
  );

CREATE POLICY "View own school resources" ON public.campus_resources
  FOR SELECT TO authenticated
  USING (school_id = (SELECT public.current_school_id()));
CREATE POLICY "Supervisors manage resources" ON public.campus_resources
  FOR ALL TO authenticated
  USING (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_supervisor()))
  WITH CHECK (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_supervisor()));

-- Staff onboarding ----------------------------------------------------------------
CREATE POLICY "Admins manage invite codes" ON public.ra_invite_codes
  FOR ALL TO authenticated
  USING (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_admin()))
  WITH CHECK (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_admin()));

CREATE POLICY "View own or school assignments" ON public.ra_assignments
  FOR SELECT TO authenticated
  USING (
    ra_id = (SELECT auth.uid())
    OR (
      (SELECT public.is_school_supervisor())
      AND EXISTS (
        SELECT 1 FROM public.residence_halls h
        WHERE h.id = ra_assignments.residence_hall_id
          AND h.school_id = (SELECT public.current_school_id())
      )
    )
  );
CREATE POLICY "Admins manage assignments" ON public.ra_assignments
  FOR ALL TO authenticated
  USING (
    (SELECT public.is_school_admin())
    AND EXISTS (
      SELECT 1 FROM public.residence_halls h
      WHERE h.id = ra_assignments.residence_hall_id
        AND h.school_id = (SELECT public.current_school_id())
    )
  )
  WITH CHECK (
    (SELECT public.is_school_admin())
    AND EXISTS (
      SELECT 1 FROM public.residence_halls h
      WHERE h.id = ra_assignments.residence_hall_id
        AND h.school_id = (SELECT public.current_school_id())
    )
  );

-- Announcements -----------------------------------------------------------------
CREATE POLICY "View announcements for my audience" ON public.announcements
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (
      created_by = (SELECT auth.uid())
      OR (SELECT public.is_school_staff())
      OR target_audience = 'all'
      OR (target_audience = 'campus' AND target_campus_id = (SELECT public.current_campus_id()))
      OR (target_audience IN ('residence_hall', 'floor')
          AND target_residence_hall_id = (SELECT public.current_residence_hall_id()))
    )
  );
CREATE POLICY "Staff create announcements" ON public.announcements
  FOR INSERT TO authenticated
  WITH CHECK (
    school_id = (SELECT public.current_school_id())
    AND created_by = (SELECT auth.uid())
    AND (SELECT public.is_school_staff())
  );
CREATE POLICY "Authors and supervisors update announcements" ON public.announcements
  FOR UPDATE TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND ((created_by = (SELECT auth.uid()) AND (SELECT public.is_school_staff())) OR (SELECT public.is_school_supervisor()))
  )
  WITH CHECK (school_id = (SELECT public.current_school_id()));
CREATE POLICY "Authors and supervisors delete announcements" ON public.announcements
  FOR DELETE TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND ((created_by = (SELECT auth.uid()) AND (SELECT public.is_school_staff())) OR (SELECT public.is_school_supervisor()))
  );

-- Events and RSVPs ---------------------------------------------------------------
CREATE POLICY "View events for my audience" ON public.events
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (
      created_by = (SELECT auth.uid())
      OR (SELECT public.is_school_staff())
      OR target_audience = 'all'
      OR (target_audience = 'campus' AND target_campus_id = (SELECT public.current_campus_id()))
      OR (target_audience IN ('residence_hall', 'floor')
          AND target_residence_hall_id = (SELECT public.current_residence_hall_id()))
      OR (target_audience = 'group' AND public.is_group_member(group_id))
    )
  );
CREATE POLICY "Staff and group managers create events" ON public.events
  FOR INSERT TO authenticated
  WITH CHECK (
    school_id = (SELECT public.current_school_id())
    AND created_by = (SELECT auth.uid())
    AND ((SELECT public.is_school_staff()) OR (group_id IS NOT NULL AND public.is_group_manager(group_id)))
  );
CREATE POLICY "Organizers and staff update events" ON public.events
  FOR UPDATE TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (
      created_by = (SELECT auth.uid())
      OR (SELECT public.is_school_staff())
      OR (group_id IS NOT NULL AND public.is_group_manager(group_id))
    )
  )
  WITH CHECK (school_id = (SELECT public.current_school_id()));
CREATE POLICY "Organizers and staff delete events" ON public.events
  FOR DELETE TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (
      created_by = (SELECT auth.uid())
      OR (SELECT public.is_school_staff())
      OR (group_id IS NOT NULL AND public.is_group_manager(group_id))
    )
  );

CREATE POLICY "View RSVPs for visible events" ON public.event_rsvps
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_rsvps.event_id));
CREATE POLICY "Own RSVPs" ON public.event_rsvps
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_rsvps.event_id)
  );

-- Groups and chat -----------------------------------------------------------------
CREATE POLICY "View own school groups" ON public.study_groups
  FOR SELECT TO authenticated
  USING (school_id = (SELECT public.current_school_id()));
CREATE POLICY "Create groups in own school" ON public.study_groups
  FOR INSERT TO authenticated
  WITH CHECK (
    school_id = (SELECT public.current_school_id())
    AND created_by = (SELECT auth.uid())
    AND (is_official IS NOT TRUE OR (SELECT public.is_school_staff()))
  );
CREATE POLICY "Managers and staff update groups" ON public.study_groups
  FOR UPDATE TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (created_by = (SELECT auth.uid()) OR public.is_group_manager(id) OR (SELECT public.is_school_staff()))
  )
  WITH CHECK (school_id = (SELECT public.current_school_id()));
CREATE POLICY "Creators and staff delete groups" ON public.study_groups
  FOR DELETE TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (created_by = (SELECT auth.uid()) OR (SELECT public.is_school_staff()))
  );

CREATE POLICY "View members of visible groups" ON public.group_members
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.study_groups g WHERE g.id = group_members.group_id));
CREATE POLICY "Join visible groups as member" ON public.group_members
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND role = 'member'
    AND EXISTS (SELECT 1 FROM public.study_groups g WHERE g.id = group_members.group_id)
  );
CREATE POLICY "Leave or remove members" ON public.group_members
  FOR DELETE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.is_group_manager(group_id)
    OR (
      (SELECT public.is_school_staff())
      AND EXISTS (SELECT 1 FROM public.study_groups g WHERE g.id = group_members.group_id)
    )
  );

CREATE POLICY "Members read group chat" ON public.group_chats
  FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));
CREATE POLICY "Members post in group chat" ON public.group_chats
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND public.is_group_member(group_id));
CREATE POLICY "Authors and managers delete messages" ON public.group_chats
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_group_manager(group_id));

-- RA monitor -----------------------------------------------------------------------
CREATE POLICY "View flags" ON public.resident_flags
  FOR SELECT TO authenticated
  USING (
    (resident_id = (SELECT auth.uid()) AND source = 'self_report')
    OR public.is_ra_for_resident(resident_id)
    OR public.is_school_admin_for(resident_id)
  );
CREATE POLICY "Create flags" ON public.resident_flags
  FOR INSERT TO authenticated
  WITH CHECK (
    (resident_id = (SELECT auth.uid()) AND source = 'self_report')
    OR public.is_ra_for_resident(resident_id)
    OR public.is_school_admin_for(resident_id)
  );
CREATE POLICY "RA and school admin update flags" ON public.resident_flags
  FOR UPDATE TO authenticated
  USING (public.is_ra_for_resident(resident_id) OR public.is_school_admin_for(resident_id));

CREATE POLICY "View RA notes" ON public.ra_notes
  FOR SELECT TO authenticated
  USING (ra_id = (SELECT auth.uid()) OR public.is_school_admin_for(resident_id));
CREATE POLICY "RAs add notes for their residents" ON public.ra_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    ra_id = (SELECT auth.uid())
    AND (public.is_ra_for_resident(resident_id) OR public.is_school_admin_for(resident_id))
  );
CREATE POLICY "Authors edit RA notes" ON public.ra_notes
  FOR UPDATE TO authenticated
  USING (ra_id = (SELECT auth.uid()))
  WITH CHECK (ra_id = (SELECT auth.uid()));
CREATE POLICY "Authors and school admin delete RA notes" ON public.ra_notes
  FOR DELETE TO authenticated
  USING (ra_id = (SELECT auth.uid()) OR public.is_school_admin_for(resident_id));

-- Staff field tools ------------------------------------------------------------------
CREATE POLICY "Staff manage own shifts" ON public.duty_shifts
  FOR ALL TO authenticated
  USING (staff_id = (SELECT auth.uid()))
  WITH CHECK (
    staff_id = (SELECT auth.uid())
    AND school_id = (SELECT public.current_school_id())
    AND (SELECT public.is_school_staff())
  );
CREATE POLICY "Supervisors view school shifts" ON public.duty_shifts
  FOR SELECT TO authenticated
  USING (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_supervisor()));

CREATE POLICY "Staff manage own rounds" ON public.rounds_log
  FOR ALL TO authenticated
  USING (staff_id = (SELECT auth.uid()))
  WITH CHECK (
    staff_id = (SELECT auth.uid())
    AND school_id = (SELECT public.current_school_id())
    AND (SELECT public.is_school_staff())
  );
CREATE POLICY "Supervisors view school rounds" ON public.rounds_log
  FOR SELECT TO authenticated
  USING (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_supervisor()));

CREATE POLICY "View maintenance requests" ON public.maintenance_requests
  FOR SELECT TO authenticated
  USING (
    reported_by = (SELECT auth.uid())
    OR (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_staff()))
  );
CREATE POLICY "Staff report maintenance" ON public.maintenance_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    reported_by = (SELECT auth.uid())
    AND school_id = (SELECT public.current_school_id())
    AND (SELECT public.is_school_staff())
  );
CREATE POLICY "Staff update maintenance" ON public.maintenance_requests
  FOR UPDATE TO authenticated
  USING (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_staff()))
  WITH CHECK (school_id = (SELECT public.current_school_id()));

CREATE POLICY "View recognitions" ON public.recognitions
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (
      is_public
      OR from_user = (SELECT auth.uid())
      OR to_user = (SELECT auth.uid())
      OR (SELECT public.is_school_staff())
    )
  );
CREATE POLICY "Staff give recognition" ON public.recognitions
  FOR INSERT TO authenticated
  WITH CHECK (
    from_user = (SELECT auth.uid())
    AND school_id = (SELECT public.current_school_id())
    AND (SELECT public.is_school_staff())
  );
CREATE POLICY "Authors and school admin delete recognitions" ON public.recognitions
  FOR DELETE TO authenticated
  USING (
    from_user = (SELECT auth.uid())
    OR (school_id = (SELECT public.current_school_id()) AND (SELECT public.is_school_admin()))
  );

-- code_redemption_attempts: RLS on, no policies (functions only).

-- -----------------------------------------------------------------------------
-- 7. Function privileges
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  fn TEXT;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'public.current_school_id()',
    'public.current_campus_id()',
    'public.current_residence_hall_id()',
    'public.is_school_staff()',
    'public.is_school_supervisor()',
    'public.is_school_admin()',
    'public.is_school_admin_for(uuid)',
    'public.is_ra_for_resident(uuid)',
    'public.is_group_manager(uuid)',
    'public.is_group_member(uuid)',
    'public.is_admin()',
    'public.is_admin_or_ra()',
    'public.is_supervisor()',
    'public.get_profiles(uuid[])',
    'public.set_my_school(uuid)',
    'public.get_group_member_count(uuid)'
  ] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', fn);
  END LOOP;
END $$;
