-- =============================================================================
-- Campaura - Security hardening (Migration 0007)
-- -----------------------------------------------------------------------------
-- 1. Users can no longer change their own role, RA link, referral code or email.
-- 2. Remove permissive policies (open profile inserts, world-readable RSVPs and
--    group members, any-user event creation, self-assigned group ownership).
-- 3. Pin search_path on every public function.
-- 4. Mood summary functions are no longer callable from the API.
-- 5. Announcements, groups and storage use the shared staff helpers.
-- 6. RA invite and referral code redemption is rate limited.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Protect privileged user columns
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_user_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  -- API callers run as anon/authenticated. SECURITY DEFINER functions (code
  -- redemption, admin RPCs) and the service role run as other roles.
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.role := 'student';
    NEW.assigned_ra_id := NULL;
    NEW.ra_referral_code := NULL;
    RETURN NEW;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.role IS DISTINCT FROM OLD.role
     OR NEW.assigned_ra_id IS DISTINCT FROM OLD.assigned_ra_id
     OR NEW.ra_referral_code IS DISTINCT FROM OLD.ra_referral_code THEN
    RAISE EXCEPTION 'Role, RA link, referral code and email cannot be changed from the app'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

-- Must sort before ensure_ra_referral_code_trigger: same-timing triggers fire
-- in name order, and the guard has to see the caller's values first.
DROP TRIGGER IF EXISTS aa_guard_user_privileged_fields ON public.users;
CREATE TRIGGER aa_guard_user_privileged_fields
  BEFORE INSERT OR UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_privileged_fields();

-- -----------------------------------------------------------------------------
-- 2. Users policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Service role can insert users" ON public.users;
DROP POLICY IF EXISTS "Admins can view all users" ON public.users;

DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Leftover from an early manual setup; nothing references it.
DROP FUNCTION IF EXISTS public.is_admin_user();

-- -----------------------------------------------------------------------------
-- 3. Mood summary functions: server-side only
-- -----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.calculate_daily_mood_summary(uuid, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_weekly_mood_summary(uuid, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_monthly_mood_summary(uuid, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.calculate_yearly_mood_summary(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.calculate_daily_mood_summary(uuid, date) TO service_role;
GRANT EXECUTE ON FUNCTION public.calculate_weekly_mood_summary(uuid, date) TO service_role;
GRANT EXECUTE ON FUNCTION public.calculate_monthly_mood_summary(uuid, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.calculate_yearly_mood_summary(uuid, integer) TO service_role;

-- -----------------------------------------------------------------------------
-- 4. Announcements: staff create their own; supervisors manage all
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins can manage announcements" ON public.announcements;

DROP POLICY IF EXISTS "Staff create announcements" ON public.announcements;
CREATE POLICY "Staff create announcements" ON public.announcements
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_ra() AND created_by = auth.uid());

DROP POLICY IF EXISTS "Authors and supervisors update announcements" ON public.announcements;
CREATE POLICY "Authors and supervisors update announcements" ON public.announcements
  FOR UPDATE TO authenticated
  USING ((created_by = auth.uid() AND public.is_admin_or_ra()) OR public.is_supervisor())
  WITH CHECK ((created_by = auth.uid() AND public.is_admin_or_ra()) OR public.is_supervisor());

DROP POLICY IF EXISTS "Authors and supervisors delete announcements" ON public.announcements;
CREATE POLICY "Authors and supervisors delete announcements" ON public.announcements
  FOR DELETE TO authenticated
  USING ((created_by = auth.uid() AND public.is_admin_or_ra()) OR public.is_supervisor());

-- -----------------------------------------------------------------------------
-- 5. Events and RSVPs
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Organizers and staff can create events" ON public.events;
CREATE POLICY "Organizers and staff can create events" ON public.events
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (
      public.is_admin_or_ra()
      OR (
        group_id IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM public.group_members gm
          WHERE gm.group_id = events.group_id
            AND gm.user_id = auth.uid()
            AND gm.role IN ('owner', 'moderator')
        )
      )
    )
  );

-- RSVPs are visible for events the caller can see (events RLS applies inside).
DROP POLICY IF EXISTS "Anyone can view event rsvps" ON public.event_rsvps;
DROP POLICY IF EXISTS "View rsvps for visible events" ON public.event_rsvps;
CREATE POLICY "View rsvps for visible events" ON public.event_rsvps
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_rsvps.event_id));

DROP POLICY IF EXISTS "Users manage own rsvps" ON public.event_rsvps;
CREATE POLICY "Users manage own rsvps" ON public.event_rsvps
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_rsvps.event_id)
  );

-- -----------------------------------------------------------------------------
-- 6. Groups
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can view group members" ON public.group_members;
DROP POLICY IF EXISTS "View members of visible groups" ON public.group_members;
CREATE POLICY "View members of visible groups" ON public.group_members
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.study_groups g WHERE g.id = group_members.group_id));

-- Members join as plain members; ownership is granted by the server.
DROP POLICY IF EXISTS "Authenticated users can join groups" ON public.group_members;
CREATE POLICY "Authenticated users can join groups" ON public.group_members
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND role = 'member');

DROP POLICY IF EXISTS "Authenticated users can create groups" ON public.study_groups;
CREATE POLICY "Authenticated users can create groups" ON public.study_groups
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() AND (is_official IS NOT TRUE OR public.is_admin_or_ra()));

DROP POLICY IF EXISTS "Group creators and admins can update groups" ON public.study_groups;
CREATE POLICY "Group creators and admins can update groups" ON public.study_groups
  FOR UPDATE TO authenticated
  USING (auth.uid() = created_by OR public.is_admin_or_ra())
  WITH CHECK (auth.uid() = created_by OR public.is_admin_or_ra());

DROP POLICY IF EXISTS "Group creators and admins can delete groups" ON public.study_groups;
CREATE POLICY "Group creators and admins can delete groups" ON public.study_groups
  FOR DELETE TO authenticated
  USING (auth.uid() = created_by OR public.is_admin_or_ra());

-- -----------------------------------------------------------------------------
-- 7. Campus directory: staff add map pins, supervisors curate
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins and RAs manage residence halls" ON public.residence_halls;
DROP POLICY IF EXISTS "Admins manage residence halls" ON public.residence_halls;
CREATE POLICY "Admins manage residence halls" ON public.residence_halls
  FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins and RAs manage campus resources" ON public.campus_resources;
DROP POLICY IF EXISTS "Supervisors manage campus resources" ON public.campus_resources;
CREATE POLICY "Supervisors manage campus resources" ON public.campus_resources
  FOR ALL TO authenticated
  USING (public.is_supervisor()) WITH CHECK (public.is_supervisor());

DROP POLICY IF EXISTS "Admins and RAs manage campus places" ON public.campus_places;
DROP POLICY IF EXISTS "Staff add campus places" ON public.campus_places;
CREATE POLICY "Staff add campus places" ON public.campus_places
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_ra());
DROP POLICY IF EXISTS "Supervisors update campus places" ON public.campus_places;
CREATE POLICY "Supervisors update campus places" ON public.campus_places
  FOR UPDATE TO authenticated
  USING (public.is_supervisor()) WITH CHECK (public.is_supervisor());
DROP POLICY IF EXISTS "Supervisors delete campus places" ON public.campus_places;
CREATE POLICY "Supervisors delete campus places" ON public.campus_places
  FOR DELETE TO authenticated
  USING (public.is_supervisor());

-- -----------------------------------------------------------------------------
-- 8. Event poster storage: uploads go in the uploader's own folder
-- -----------------------------------------------------------------------------
-- The bucket is public, so poster URLs work without a SELECT policy; this one
-- only controls listing.
DROP POLICY IF EXISTS "Public read event posters" ON storage.objects;
DROP POLICY IF EXISTS "Signed-in users read event posters" ON storage.objects;
CREATE POLICY "Signed-in users read event posters" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'event-posters');

DROP POLICY IF EXISTS "Staff upload event posters" ON storage.objects;
CREATE POLICY "Staff upload event posters" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'event-posters'
    AND public.is_admin_or_ra()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Staff update event posters" ON storage.objects;
CREATE POLICY "Staff update event posters" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'event-posters'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_supervisor())
  );

DROP POLICY IF EXISTS "Staff delete event posters" ON storage.objects;
CREATE POLICY "Staff delete event posters" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'event-posters'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_supervisor())
  );

-- -----------------------------------------------------------------------------
-- 9. Rate-limited code redemption
-- -----------------------------------------------------------------------------
-- Failed attempts must be committed, so the redeem functions return a result
-- object instead of raising on a bad code.
CREATE TABLE IF NOT EXISTS public.code_redemption_attempts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('ra_invite', 'resident_referral')),
  succeeded BOOLEAN NOT NULL DEFAULT false,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_code_redemption_attempts_user
  ON public.code_redemption_attempts (user_id, attempted_at DESC);
-- RLS on with no policies: only SECURITY DEFINER functions touch this table.
ALTER TABLE public.code_redemption_attempts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.redemption_attempts_exceeded(p_user UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COUNT(*) >= 5
  FROM public.code_redemption_attempts
  WHERE user_id = p_user
    AND NOT succeeded
    AND attempted_at > NOW() - INTERVAL '15 minutes';
$$;
REVOKE EXECUTE ON FUNCTION public.redemption_attempts_exceeded(UUID) FROM PUBLIC, anon, authenticated;

DROP FUNCTION IF EXISTS public.redeem_ra_code(TEXT);
CREATE FUNCTION public.redeem_ra_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_invite public.ra_invite_codes%ROWTYPE;
  v_hall_name TEXT;
  v_user public.users%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF public.redemption_attempts_exceeded(v_uid) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Too many attempts. Try again in 15 minutes.');
  END IF;

  SELECT * INTO v_invite
  FROM public.ra_invite_codes
  WHERE upper(code) = upper(btrim(p_code))
  FOR UPDATE;

  IF NOT FOUND
     OR v_invite.used_at IS NOT NULL
     OR (v_invite.expires_at IS NOT NULL AND v_invite.expires_at < NOW()) THEN
    INSERT INTO public.code_redemption_attempts (user_id, kind) VALUES (v_uid, 'ra_invite');
    RETURN jsonb_build_object('ok', false, 'error', 'That code is invalid, expired, or already used.');
  END IF;

  SELECT name INTO v_hall_name FROM public.residence_halls WHERE id = v_invite.residence_hall_id;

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

  UPDATE public.ra_invite_codes SET used_by = v_uid, used_at = NOW() WHERE id = v_invite.id;
  INSERT INTO public.code_redemption_attempts (user_id, kind, succeeded) VALUES (v_uid, 'ra_invite', true);

  RETURN jsonb_build_object('ok', true, 'user', to_jsonb(v_user));
END;
$$;

DROP FUNCTION IF EXISTS public.redeem_resident_referral(TEXT);
CREATE FUNCTION public.redeem_resident_referral(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_ra public.users%ROWTYPE;
  v_user public.users%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF public.redemption_attempts_exceeded(v_uid) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Too many attempts. Try again in 15 minutes.');
  END IF;

  SELECT * INTO v_ra
  FROM public.users
  WHERE ra_referral_code = upper(btrim(p_code))
    AND role IN ('ra', 'admin', 'ca', 'cc');

  IF NOT FOUND THEN
    INSERT INTO public.code_redemption_attempts (user_id, kind) VALUES (v_uid, 'resident_referral');
    RETURN jsonb_build_object('ok', false, 'error', 'That code is not valid. Check it with your RA.');
  END IF;

  IF v_ra.id = v_uid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'You cannot link to your own code.');
  END IF;

  UPDATE public.users
  SET assigned_ra_id = v_ra.id,
      residence_hall_id = COALESCE(v_ra.residence_hall_id, residence_hall_id),
      residence_hall = COALESCE(v_ra.residence_hall, residence_hall),
      campus = COALESCE(v_ra.campus, campus),
      updated_at = NOW()
  WHERE id = v_uid
  RETURNING * INTO v_user;

  INSERT INTO public.code_redemption_attempts (user_id, kind, succeeded) VALUES (v_uid, 'resident_referral', true);

  RETURN jsonb_build_object('ok', true, 'user', to_jsonb(v_user));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.redeem_ra_code(TEXT) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.redeem_resident_referral(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_ra_code(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_resident_referral(TEXT) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_ra_referral_code() FROM PUBLIC, anon;

-- -----------------------------------------------------------------------------
-- 10. Pin search_path on every function in the public schema
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  fn RECORD;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    LEFT JOIN pg_depend d ON d.objid = p.oid AND d.deptype = 'e'
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND d.objid IS NULL
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = public, pg_temp', fn.sig);
  END LOOP;
END $$;
