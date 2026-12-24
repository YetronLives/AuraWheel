-- Student experience: per-school links, hall notes, floor board, quiet-hours
-- notes, study opt-in, shout-out acceptance, and floor targeting.
--
-- Links, phone numbers, and menu pages are stored on the school (and the hall
-- for after-hours). The app hides a row when that school has not filled it in.
-- Dining menus stay a link. Do not call a menu vendor's undocumented API.
-- In-app menus need written permission from that vendor and the school's
-- dining office first.

-- ---------------------------------------------------------------------------
-- Per-school links and quiet hours
-- ---------------------------------------------------------------------------
ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS work_order_url text,
  ADD COLUMN IF NOT EXISTS laundry_url text,
  ADD COLUMN IF NOT EXISTS dining_hours_url text,
  ADD COLUMN IF NOT EXISTS dining_menu_url text,
  ADD COLUMN IF NOT EXISTS shuttle_url text,
  ADD COLUMN IF NOT EXISTS quiet_hours_start time NOT NULL DEFAULT '22:00',
  ADD COLUMN IF NOT EXISTS quiet_hours_end time NOT NULL DEFAULT '08:00';

ALTER TABLE public.schools DROP CONSTRAINT IF EXISTS schools_experience_urls_https;
ALTER TABLE public.schools ADD CONSTRAINT schools_experience_urls_https CHECK (
  (work_order_url IS NULL OR work_order_url ~ '^https://')
  AND (laundry_url IS NULL OR laundry_url ~ '^https://')
  AND (dining_hours_url IS NULL OR dining_hours_url ~ '^https://')
  AND (dining_menu_url IS NULL OR dining_menu_url ~ '^https://')
  AND (shuttle_url IS NULL OR shuttle_url ~ '^https://')
);

ALTER TABLE public.residence_halls
  ADD COLUMN IF NOT EXISTS after_hours_phone text;

-- Pilot data for Kennesaw State only. Other schools stay null until they
-- fill these in, and the app hides the empty rows.
UPDATE public.schools
SET
  work_order_url = 'https://campus.kennesaw.edu/offices-services/housing/life/maintenance.php',
  laundry_url = 'https://campus.kennesaw.edu/offices-services/housing/life/maintenance.php',
  dining_hours_url = 'https://campus.kennesaw.edu/offices-services/dining/hours-locations.php',
  dining_menu_url = 'https://ksu.nutrislice.com/menu',
  shuttle_url = 'https://campus.kennesaw.edu/offices-services/parking/'
WHERE short_name = 'KSU'
  AND work_order_url IS NULL;

UPDATE public.residence_halls h
SET after_hours_phone = v.phone
FROM (VALUES
  ('University Village', '404-969-7819'),
  ('UV Suites', '404-323-6963'),
  ('ARC', '404-969-8856'),
  ('Howell Hall', '404-217-2446'),
  ('Hornet Village', '404-217-2395')
) AS v(name, phone)
WHERE h.name = v.name
  AND h.after_hours_phone IS NULL
  AND h.school_id = (SELECT id FROM public.schools WHERE short_name = 'KSU');

UPDATE public.residence_halls h
SET after_hours_phone = '404-217-2446'
WHERE h.after_hours_phone IS NULL
  AND h.name LIKE 'Commons %'
  AND h.school_id = (SELECT id FROM public.schools WHERE short_name = 'KSU');

UPDATE public.residence_halls h
SET after_hours_phone = '404-217-2446'
WHERE h.after_hours_phone IS NULL
  AND h.name LIKE 'Courtyard %'
  AND h.school_id = (SELECT id FROM public.schools WHERE short_name = 'KSU');

-- ---------------------------------------------------------------------------
-- When someone starts living on campus
-- ---------------------------------------------------------------------------
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS hall_set_at timestamptz;

UPDATE public.users
SET hall_set_at = COALESCE(onboarding_completed_at, created_at, now())
WHERE residence_hall_id IS NOT NULL
  AND hall_set_at IS NULL;

CREATE OR REPLACE FUNCTION public.stamp_hall_set_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.residence_hall_id IS NOT NULL AND NEW.hall_set_at IS NULL THEN
      NEW.hall_set_at := now();
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.residence_hall_id IS DISTINCT FROM OLD.residence_hall_id THEN
    NEW.hall_set_at := CASE WHEN NEW.residence_hall_id IS NULL THEN NULL ELSE now() END;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS stamp_hall_set_at ON public.users;
CREATE TRIGGER stamp_hall_set_at
  BEFORE INSERT OR UPDATE OF residence_hall_id ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.stamp_hall_set_at();

ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS mute_chat_quiet_hours boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS study_opt_in boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS move_in_dismissed_at timestamptz,
  ADD COLUMN IF NOT EXISTS move_in_checks text[] NOT NULL DEFAULT '{}';

-- ---------------------------------------------------------------------------
-- Edit, cancel, and floor targeting
-- ---------------------------------------------------------------------------
ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,
  ADD COLUMN IF NOT EXISTS target_floor integer;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,
  ADD COLUMN IF NOT EXISTS target_floor integer;

ALTER TABLE public.group_chats
  ADD COLUMN IF NOT EXISTS push_sent_at timestamptz;

ALTER TABLE public.recognitions
  ADD COLUMN IF NOT EXISTS accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS declined_at timestamptz;

CREATE OR REPLACE FUNCTION public.current_floor()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT floor FROM public.users WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.current_floor() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_floor() TO authenticated;

DROP POLICY IF EXISTS "View announcements for my audience" ON public.announcements;
CREATE POLICY "View announcements for my audience" ON public.announcements
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (cancelled_at IS NULL OR created_by = (SELECT auth.uid()) OR (SELECT public.is_school_staff()))
    AND (
      created_by = (SELECT auth.uid())
      OR (SELECT public.is_school_staff())
      OR target_audience = 'all'
      OR (target_audience = 'campus' AND target_campus_id = (SELECT public.current_campus_id()))
      OR (target_audience = 'residence_hall'
          AND target_residence_hall_id = (SELECT public.current_residence_hall_id()))
      OR (target_audience = 'floor'
          AND target_residence_hall_id = (SELECT public.current_residence_hall_id())
          AND (target_floor IS NULL OR target_floor = (SELECT public.current_floor())))
    )
  );

DROP POLICY IF EXISTS "View events for my audience" ON public.events;
CREATE POLICY "View events for my audience" ON public.events
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (cancelled_at IS NULL OR created_by = (SELECT auth.uid()) OR (SELECT public.is_school_staff()))
    AND (
      created_by = (SELECT auth.uid())
      OR (SELECT public.is_school_staff())
      OR target_audience = 'all'
      OR (target_audience = 'campus' AND target_campus_id = (SELECT public.current_campus_id()))
      OR (target_audience = 'residence_hall'
          AND target_residence_hall_id = (SELECT public.current_residence_hall_id()))
      OR (target_audience = 'floor'
          AND target_residence_hall_id = (SELECT public.current_residence_hall_id())
          AND (target_floor IS NULL OR target_floor = (SELECT public.current_floor())))
      OR (target_audience = 'group' AND public.is_group_member(group_id))
    )
  );

-- ---------------------------------------------------------------------------
-- Hall notes (staff). A null hall is school-wide.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.hall_notes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id uuid NOT NULL DEFAULT public.current_school_id() REFERENCES public.schools(id),
  residence_hall_id uuid REFERENCES public.residence_halls(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 280),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hall_notes_school ON public.hall_notes(school_id, created_at DESC);

ALTER TABLE public.hall_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read hall notes for my hall" ON public.hall_notes;
CREATE POLICY "Read hall notes for my hall" ON public.hall_notes
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (
      (SELECT public.is_school_staff())
      OR residence_hall_id IS NULL
      OR residence_hall_id = (SELECT public.current_residence_hall_id())
    )
  );

DROP POLICY IF EXISTS "Staff post hall notes" ON public.hall_notes;
CREATE POLICY "Staff post hall notes" ON public.hall_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    school_id = (SELECT public.current_school_id())
    AND author_id = (SELECT auth.uid())
    AND (SELECT public.is_school_staff())
  );

DROP POLICY IF EXISTS "Authors remove hall notes" ON public.hall_notes;
CREATE POLICY "Authors remove hall notes" ON public.hall_notes
  FOR DELETE TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (author_id = (SELECT auth.uid()) OR (SELECT public.is_school_staff()))
  );

-- ---------------------------------------------------------------------------
-- Floor board, reports, and blocks
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Manage my blocks" ON public.user_blocks;
CREATE POLICY "Manage my blocks" ON public.user_blocks
  FOR ALL TO authenticated
  USING (blocker_id = (SELECT auth.uid()))
  WITH CHECK (blocker_id = (SELECT auth.uid()));

CREATE TABLE IF NOT EXISTS public.floor_posts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id uuid NOT NULL DEFAULT public.current_school_id() REFERENCES public.schools(id),
  residence_hall_id uuid NOT NULL REFERENCES public.residence_halls(id) ON DELETE CASCADE,
  floor integer,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 280),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_floor_posts_hall ON public.floor_posts(residence_hall_id, created_at DESC);

ALTER TABLE public.floor_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read floor posts in my hall" ON public.floor_posts;
CREATE POLICY "Read floor posts in my hall" ON public.floor_posts
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (
      (SELECT public.is_school_staff())
      OR (
        residence_hall_id = (SELECT public.current_residence_hall_id())
        AND (floor IS NULL OR floor = (SELECT public.current_floor()))
      )
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE b.blocker_id = (SELECT auth.uid())
        AND b.blocked_id = floor_posts.author_id
    )
  );

DROP POLICY IF EXISTS "Residents post to their hall" ON public.floor_posts;
CREATE POLICY "Residents post to their hall" ON public.floor_posts
  FOR INSERT TO authenticated
  WITH CHECK (
    school_id = (SELECT public.current_school_id())
    AND author_id = (SELECT auth.uid())
    AND residence_hall_id = (SELECT public.current_residence_hall_id())
    AND residence_hall_id IS NOT NULL
    AND (floor IS NULL OR floor = (SELECT public.current_floor()))
  );

DROP POLICY IF EXISTS "Authors and staff delete floor posts" ON public.floor_posts;
CREATE POLICY "Authors and staff delete floor posts" ON public.floor_posts
  FOR DELETE TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (author_id = (SELECT auth.uid()) OR (SELECT public.is_school_staff()))
  );

CREATE TABLE IF NOT EXISTS public.floor_post_reports (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id uuid NOT NULL REFERENCES public.floor_posts(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 280),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, reporter_id)
);

ALTER TABLE public.floor_post_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Report a floor post" ON public.floor_post_reports;
CREATE POLICY "Report a floor post" ON public.floor_post_reports
  FOR INSERT TO authenticated
  WITH CHECK (reporter_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Staff read floor post reports" ON public.floor_post_reports;
CREATE POLICY "Staff read floor post reports" ON public.floor_post_reports
  FOR SELECT TO authenticated
  USING ((SELECT public.is_school_staff()) OR reporter_id = (SELECT auth.uid()));

-- ---------------------------------------------------------------------------
-- Quiet-hours note to the RA. Other residents cannot read these.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.within_quiet_hours()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.schools s
    WHERE s.id = public.current_school_id()
      AND (
        CASE
          WHEN s.quiet_hours_start <= s.quiet_hours_end THEN
            (now() AT TIME ZONE s.timezone)::time >= s.quiet_hours_start
            AND (now() AT TIME ZONE s.timezone)::time < s.quiet_hours_end
          ELSE
            (now() AT TIME ZONE s.timezone)::time >= s.quiet_hours_start
            OR (now() AT TIME ZONE s.timezone)::time < s.quiet_hours_end
        END
      )
  );
$$;

REVOKE ALL ON FUNCTION public.within_quiet_hours() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.within_quiet_hours() TO authenticated;

CREATE TABLE IF NOT EXISTS public.quiet_notes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id uuid NOT NULL DEFAULT public.current_school_id() REFERENCES public.schools(id),
  residence_hall_id uuid NOT NULL REFERENCES public.residence_halls(id) ON DELETE CASCADE,
  floor integer,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.users(id) ON DELETE CASCADE,
  note text CHECK (note IS NULL OR char_length(note) <= 280),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiet_notes_hall ON public.quiet_notes(residence_hall_id, created_at DESC);

ALTER TABLE public.quiet_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff and author read quiet notes" ON public.quiet_notes;
CREATE POLICY "Staff and author read quiet notes" ON public.quiet_notes
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (author_id = (SELECT auth.uid()) OR (SELECT public.is_school_staff()))
  );

DROP POLICY IF EXISTS "Residents send a quiet note" ON public.quiet_notes;
CREATE POLICY "Residents send a quiet note" ON public.quiet_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    school_id = (SELECT public.current_school_id())
    AND author_id = (SELECT auth.uid())
    AND residence_hall_id = (SELECT public.current_residence_hall_id())
    AND residence_hall_id IS NOT NULL
    AND (SELECT public.within_quiet_hours())
  );

-- Who is on duty in my hall. Residents do not see the duty log itself.
CREATE OR REPLACE FUNCTION public.on_duty_for_my_hall()
RETURNS TABLE (staff_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.name
  FROM public.duty_shifts d
  JOIN public.users u ON u.id = d.staff_id
  WHERE d.status = 'active'
    AND d.school_id = public.current_school_id()
    AND d.residence_hall_id = public.current_residence_hall_id()
    AND public.current_residence_hall_id() IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.on_duty_for_my_hall() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.on_duty_for_my_hall() TO authenticated;

-- Opted-in classmates who share a course name. No photos.
CREATE OR REPLACE FUNCTION public.study_matches(p_hall_only boolean DEFAULT false)
RETURNS TABLE (user_id uuid, name text, class_name text, same_hall boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH mine AS (
    SELECT DISTINCT lower(trim(cs.name)) AS class_key
    FROM public.class_schedules cs
    WHERE cs.user_id = auth.uid()
      AND length(trim(cs.name)) > 0
  )
  SELECT DISTINCT u.id, u.name, cs.name,
    (u.residence_hall_id IS NOT NULL AND u.residence_hall_id = public.current_residence_hall_id())
  FROM public.class_schedules cs
  JOIN public.users u ON u.id = cs.user_id
  JOIN public.user_preferences pref ON pref.user_id = u.id AND pref.study_opt_in
  JOIN mine m ON lower(trim(cs.name)) = m.class_key
  WHERE u.school_id = public.current_school_id()
    AND u.id <> auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.user_preferences me
      WHERE me.user_id = auth.uid() AND me.study_opt_in
    )
    AND (NOT p_hall_only OR u.residence_hall_id = public.current_residence_hall_id())
    AND NOT EXISTS (
      SELECT 1 FROM public.user_blocks b
      WHERE (b.blocker_id = auth.uid() AND b.blocked_id = u.id)
         OR (b.blocker_id = u.id AND b.blocked_id = auth.uid())
    );
$$;

REVOKE ALL ON FUNCTION public.study_matches(boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.study_matches(boolean) TO authenticated;

-- Shout-outs. The named student cannot read the message until they accept.
CREATE OR REPLACE FUNCTION public.pending_shoutouts()
RETURNS TABLE (id uuid, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.id, r.created_at
  FROM public.recognitions r
  WHERE r.to_user = auth.uid()
    AND r.accepted_at IS NULL
    AND r.declined_at IS NULL
  ORDER BY r.created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.accept_shoutout(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.recognitions
  SET accepted_at = now()
  WHERE id = p_id
    AND to_user = auth.uid()
    AND declined_at IS NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.decline_shoutout(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.recognitions
  SET declined_at = now()
  WHERE id = p_id
    AND to_user = auth.uid()
    AND accepted_at IS NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_shoutout(
  p_email text,
  p_name text,
  p_message text,
  p_category public.recognition_category
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_name text;
  v_row uuid;
BEGIN
  IF NOT public.is_school_staff() THEN
    RAISE EXCEPTION 'Only staff can write a shout-out';
  END IF;
  IF p_message IS NULL OR length(trim(p_message)) = 0 THEN
    RAISE EXCEPTION 'Write a short note';
  END IF;
  SELECT u.id, u.name INTO v_id, v_name
  FROM public.users u
  WHERE u.school_id = public.current_school_id()
    AND lower(u.email) = lower(trim(p_email))
  LIMIT 1;
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'No student at your school uses that email';
  END IF;
  INSERT INTO public.recognitions (from_user, to_user, to_name, message, category, is_public, school_id)
  VALUES (
    auth.uid(),
    v_id,
    COALESCE(NULLIF(trim(p_name), ''), v_name),
    trim(p_message),
    COALESCE(p_category, 'shoutout'),
    false,
    public.current_school_id()
  )
  RETURNING id INTO v_row;
  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.pending_shoutouts() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accept_shoutout(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.decline_shoutout(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_shoutout(text, text, text, public.recognition_category) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pending_shoutouts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_shoutout(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.decline_shoutout(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_shoutout(text, text, text, public.recognition_category) TO authenticated;

DROP POLICY IF EXISTS "View recognitions" ON public.recognitions;
CREATE POLICY "View recognitions" ON public.recognitions
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT public.current_school_id())
    AND (
      (SELECT public.is_school_staff())
      OR from_user = (SELECT auth.uid())
      OR (to_user = (SELECT auth.uid()) AND accepted_at IS NOT NULL)
    )
  );
