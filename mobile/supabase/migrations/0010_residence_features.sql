-- =============================================================================
-- Campaura migration 0010: residence-first pilot features
--
-- 1. Onboarding completion stored on the server; push notification preferences
-- 2. Sign-up picks the school automatically from the email domain
-- 3. Group requests need staff approval; creators become owners; member counts
-- 4. Group chat: message limits, paging index, live updates
-- 5. Push notification fan-out for new announcements and events
-- 6. Staff dashboard stats and resident mood trend computed in the database
-- 7. Mood summary tables kept current by a trigger (plus a one-time backfill)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Onboarding and notification preferences
-- -----------------------------------------------------------------------------
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz;

-- People who finished the old onboarding (it ended by saving preferences) are done.
UPDATE public.users u
SET onboarding_completed_at = COALESCE(u.updated_at, u.created_at, now())
WHERE u.onboarding_completed_at IS NULL
  AND EXISTS (SELECT 1 FROM public.user_preferences p WHERE p.user_id = u.id);

ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS notify_announcements boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notify_events boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notify_group_messages boolean NOT NULL DEFAULT true;

-- -----------------------------------------------------------------------------
-- 2. School from email domain at sign-up
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_domain text := lower(split_part(NEW.email, '@', 2));
  v_school public.schools%ROWTYPE;
  v_campus uuid;
BEGIN
  SELECT s.* INTO v_school
  FROM public.schools s
  WHERE s.is_active
    AND EXISTS (
      SELECT 1 FROM unnest(s.email_domains) d
      WHERE v_domain = lower(d) OR v_domain LIKE '%.' || lower(d)
    )
  ORDER BY s.created_at
  LIMIT 1;

  IF v_school.id IS NOT NULL THEN
    SELECT CASE WHEN count(*) = 1 THEN (array_agg(c.id))[1] END INTO v_campus
    FROM public.campuses c
    WHERE c.school_id = v_school.id AND c.is_active;
  END IF;

  INSERT INTO public.users (id, email, name, role, school, school_id, campus_id)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(btrim(NEW.raw_user_meta_data->>'name'), ''), split_part(NEW.email, '@', 1)),
    'student',
    COALESCE(v_school.name, ''),
    v_school.id,
    v_campus
  );
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. Groups: approval flow, owners, member counts
-- -----------------------------------------------------------------------------
ALTER TABLE public.study_groups
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'study_groups_status_check') THEN
    ALTER TABLE public.study_groups
      ADD CONSTRAINT study_groups_status_check CHECK (status IN ('pending', 'approved', 'rejected'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_study_groups_school_status ON public.study_groups(school_id, status);

-- Runs as the caller so current_user tells app requests apart from trusted code.
CREATE OR REPLACE FUNCTION public.guard_study_group()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_staff boolean;
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  v_staff := public.is_school_staff();

  IF TG_OP = 'INSERT' THEN
    NEW.created_by := auth.uid();
    IF v_staff THEN
      NEW.status := 'approved';
      NEW.reviewed_by := auth.uid();
      NEW.reviewed_at := now();
    ELSE
      NEW.status := 'pending';
      NEW.is_official := false;
      NEW.reviewed_by := NULL;
      NEW.reviewed_at := NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF NOT v_staff THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       OR NEW.is_official IS DISTINCT FROM OLD.is_official
       OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.created_by IS DISTINCT FROM OLD.created_by THEN
      RAISE EXCEPTION 'Only staff can review or change official group settings'
        USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.reviewed_by := auth.uid();
    NEW.reviewed_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_study_group_trigger ON public.study_groups;
CREATE TRIGGER guard_study_group_trigger
  BEFORE INSERT OR UPDATE ON public.study_groups
  FOR EACH ROW EXECUTE FUNCTION public.guard_study_group();

CREATE OR REPLACE FUNCTION public.add_group_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.created_by IS NOT NULL THEN
    INSERT INTO public.group_members (group_id, user_id, role)
    VALUES (NEW.id, NEW.created_by, 'owner')
    ON CONFLICT (group_id, user_id) DO UPDATE SET role = 'owner';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS add_group_owner_trigger ON public.study_groups;
CREATE TRIGGER add_group_owner_trigger
  AFTER INSERT ON public.study_groups
  FOR EACH ROW EXECUTE FUNCTION public.add_group_owner();

DROP POLICY IF EXISTS "View own school groups" ON public.study_groups;
DROP POLICY IF EXISTS "View approved groups, own requests, or as staff" ON public.study_groups;
CREATE POLICY "View approved groups, own requests, or as staff" ON public.study_groups
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (
      status = 'approved'
      OR created_by = (SELECT auth.uid())
      OR (SELECT public.is_school_staff())
    )
  );

DROP POLICY IF EXISTS "Join visible groups as member" ON public.group_members;
DROP POLICY IF EXISTS "Join approved groups as member" ON public.group_members;
CREATE POLICY "Join approved groups as member" ON public.group_members
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND role = 'member'
    AND EXISTS (
      SELECT 1 FROM public.study_groups g
      WHERE g.id = group_members.group_id AND g.status = 'approved'
    )
  );

-- Member counts for every group the caller can see, without exposing who the members are.
CREATE OR REPLACE FUNCTION public.get_group_member_counts(p_group_ids uuid[])
RETURNS TABLE (group_id uuid, member_count integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT g.id, (SELECT count(*)::integer FROM public.group_members m WHERE m.group_id = g.id)
  FROM public.study_groups g
  WHERE g.id = ANY (p_group_ids)
    AND g.school_id = public.current_school_id()
    AND (g.status = 'approved' OR g.created_by = auth.uid() OR public.is_school_staff());
$$;

-- The old per-group counter ignored school boundaries.
DROP FUNCTION IF EXISTS public.get_group_member_count(uuid);

-- -----------------------------------------------------------------------------
-- 4. Group chat
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'group_chats_message_length') THEN
    ALTER TABLE public.group_chats
      ADD CONSTRAINT group_chats_message_length
      CHECK (char_length(btrim(message)) BETWEEN 1 AND 2000) NOT VALID;
  END IF;
END $$;

ALTER TABLE public.group_chats ALTER COLUMN user_id SET DEFAULT auth.uid();
CREATE INDEX IF NOT EXISTS idx_group_chats_group_created ON public.group_chats(group_id, created_at DESC);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'group_chats'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.group_chats;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 5. Push notification fan-out
--
-- New announcements and events call the send-push edge function through pg_net.
-- The function URL comes from a Vault secret named 'project_url'; until it is
-- set the trigger does nothing and the app's own call to send-push is used.
-- send-push claims each row once via push_sent_at, so duplicate calls are harmless.
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS push_sent_at timestamptz;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS push_sent_at timestamptz;
ALTER TABLE public.announcements ALTER COLUMN created_by SET DEFAULT auth.uid();
ALTER TABLE public.events ALTER COLUMN created_by SET DEFAULT auth.uid();

CREATE OR REPLACE FUNCTION public.request_push_fanout()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_url text;
BEGIN
  SELECT decrypted_secret INTO v_url
  FROM vault.decrypted_secrets
  WHERE name = 'project_url'
  LIMIT 1;

  IF v_url IS NULL OR v_url = '' THEN
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := rtrim(v_url, '/') || '/functions/v1/send-push',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('type', TG_TABLE_NAME, 'id', NEW.id)
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'push fan-out request failed: %', SQLERRM;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS announcements_push_fanout ON public.announcements;
CREATE TRIGGER announcements_push_fanout
  AFTER INSERT ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.request_push_fanout();

DROP TRIGGER IF EXISTS events_push_fanout ON public.events;
CREATE TRIGGER events_push_fanout
  AFTER INSERT ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.request_push_fanout();

REVOKE EXECUTE ON FUNCTION public.request_push_fanout() FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 6. Staff stats and resident mood trend
--
-- RAs see totals for residents linked to them; CCs and admins see the school.
-- Only aggregates leave the database.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.staff_resident_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT u.id
  FROM public.users u
  WHERE public.is_school_staff()
    AND u.role = 'student'
    AND u.school_id = public.current_school_id()
    AND (public.is_school_supervisor() OR u.assigned_ra_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.get_staff_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_school uuid := public.current_school_id();
  v_result jsonb;
BEGIN
  IF NOT public.is_school_staff() THEN
    RAISE EXCEPTION 'Staff access required' USING ERRCODE = '42501';
  END IF;

  WITH residents AS (
    SELECT id FROM public.staff_resident_ids() AS id
  ),
  recent_logs AS (
    SELECT m.user_id, m.primary_emotion
    FROM public.mood_logs m
    WHERE m.user_id IN (SELECT id FROM residents)
      AND COALESCE(m.logged_at, m.created_at) >= now() - interval '7 days'
  )
  SELECT jsonb_build_object(
    'resident_count', (SELECT count(*) FROM residents),
    'open_flags', (
      SELECT count(*) FROM public.resident_flags f
      WHERE f.status <> 'resolved' AND f.resident_id IN (SELECT id FROM residents)
    ),
    'check_ins_7d', (SELECT count(*) FROM recent_logs),
    'active_residents_7d', (SELECT count(DISTINCT user_id) FROM recent_logs),
    'top_emotions', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('emotion', primary_emotion, 'count', n) ORDER BY n DESC)
      FROM (
        SELECT primary_emotion, count(*) AS n
        FROM recent_logs
        GROUP BY primary_emotion
        ORDER BY n DESC
        LIMIT 5
      ) t
    ), '[]'::jsonb),
    'active_groups', (
      SELECT count(*) FROM public.study_groups g
      WHERE g.school_id = v_school AND g.status = 'approved'
    ),
    'pending_group_requests', (
      SELECT count(*) FROM public.study_groups g
      WHERE g.school_id = v_school AND g.status = 'pending'
    ),
    'upcoming_events', (
      SELECT count(*) FROM public.events e
      WHERE e.school_id = v_school AND e.starts_at >= now()
    ),
    'open_maintenance', (
      SELECT count(*) FROM public.maintenance_requests r
      WHERE r.school_id = v_school AND r.status IN ('open', 'in_progress')
    ),
    'announcements_7d', (
      SELECT count(*) FROM public.announcements a
      WHERE a.school_id = v_school AND a.created_at >= now() - interval '7 days'
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_resident_mood_trend(p_days integer DEFAULT 14)
RETURNS TABLE (day date, avg_score integer, entries integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_days integer := LEAST(GREATEST(COALESCE(p_days, 14), 1), 90);
BEGIN
  IF NOT public.is_school_staff() THEN
    RAISE EXCEPTION 'Staff access required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH days AS (
    SELECT generate_series(current_date - (v_days - 1), current_date, interval '1 day')::date AS d
  ),
  logs AS (
    SELECT COALESCE(m.logged_at, m.created_at)::date AS d, m.intensity
    FROM public.mood_logs m
    WHERE m.user_id IN (SELECT id FROM public.staff_resident_ids() AS id)
      AND COALESCE(m.logged_at, m.created_at) >= current_date - (v_days - 1)
  )
  SELECT days.d,
         ROUND(AVG(logs.intensity) * 10)::integer,
         count(logs.intensity)::integer
  FROM days
  LEFT JOIN logs ON logs.d = days.d
  GROUP BY days.d
  ORDER BY days.d;
END;
$$;

-- -----------------------------------------------------------------------------
-- 7. Mood summaries
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.refresh_mood_summaries_for(p_user uuid, p_date date)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF p_user IS NULL OR p_date IS NULL THEN
    RETURN;
  END IF;
  PERFORM public.calculate_daily_mood_summary(p_user, p_date);
  PERFORM public.calculate_weekly_mood_summary(p_user, public.get_week_start(p_date));
  PERFORM public.calculate_monthly_mood_summary(
    p_user, EXTRACT(MONTH FROM p_date)::integer, EXTRACT(YEAR FROM p_date)::integer
  );
  PERFORM public.calculate_yearly_mood_summary(p_user, EXTRACT(YEAR FROM p_date)::integer);
END;
$$;

CREATE OR REPLACE FUNCTION public.refresh_mood_summaries()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    PERFORM public.refresh_mood_summaries_for(OLD.user_id, DATE(COALESCE(OLD.logged_at, OLD.created_at)));
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    PERFORM public.refresh_mood_summaries_for(NEW.user_id, DATE(COALESCE(NEW.logged_at, NEW.created_at)));
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS mood_logs_refresh_summaries ON public.mood_logs;
CREATE TRIGGER mood_logs_refresh_summaries
  AFTER INSERT OR UPDATE OR DELETE ON public.mood_logs
  FOR EACH ROW EXECUTE FUNCTION public.refresh_mood_summaries();

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT DISTINCT user_id, DATE(COALESCE(logged_at, created_at)) AS d
    FROM public.mood_logs
    WHERE user_id IS NOT NULL
    ORDER BY 2
  LOOP
    PERFORM public.refresh_mood_summaries_for(r.user_id, r.d);
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- Privileges
-- -----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.refresh_mood_summaries_for(uuid, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.refresh_mood_summaries() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.add_group_owner() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.staff_resident_ids() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_staff_dashboard_stats() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_resident_mood_trend(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_group_member_counts(uuid[]) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.staff_resident_ids() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_staff_dashboard_stats() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_resident_mood_trend(integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_group_member_counts(uuid[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.refresh_mood_summaries_for(uuid, date) TO service_role;
