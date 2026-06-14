-- =============================================================================
-- AuraWheel - Residence Life Pivot (Migration 0002)
-- -----------------------------------------------------------------------------
-- Additive, re-runnable migration that turns AuraWheel into a residence-life
-- platform: first-class residence halls + RA assignments, RA verification
-- codes, generalized groups (residence + interest), events with RSVPs pinned
-- to a campus map, geo-aware campus places/resources, an RA monitor /
-- keep-in-touch layer, and the previously-missing push token table.
--
-- The existing wellness/mood tables, summaries, functions and RLS are kept.
-- Run this in the Supabase SQL editor after schema.sql.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- 1. ENUMS (new + extended)
-- =============================================================================

DO $$ BEGIN
  CREATE TYPE group_type AS ENUM ('residence', 'interest', 'study');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE group_member_role AS ENUM ('owner', 'moderator', 'member');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE rsvp_status AS ENUM ('going', 'maybe', 'declined');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE place_category AS ENUM (
    'dining', 'academic', 'library', 'health', 'safety',
    'recreation', 'residence', 'parking', 'admin', 'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE resource_category AS ENUM (
    'mental_health', 'medical', 'safety', 'academic', 'financial',
    'housing', 'it', 'dining', 'transportation', 'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE flag_source AS ENUM ('low_mood', 'self_report', 'ra_observation');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE flag_status AS ENUM ('open', 'acknowledged', 'resolved');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE flag_severity AS ENUM ('low', 'medium', 'high');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Extend the existing announcement/audience targeting enum.
ALTER TYPE target_audience_type ADD VALUE IF NOT EXISTS 'floor';
ALTER TYPE target_audience_type ADD VALUE IF NOT EXISTS 'group';

-- =============================================================================
-- 2. RESIDENCE STRUCTURE (make halls first-class)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.residence_halls (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school TEXT NOT NULL DEFAULT 'Kennesaw State University',
  campus campus_type NOT NULL,
  name TEXT NOT NULL,
  address TEXT,
  latitude DECIMAL(9,6),
  longitude DECIMAL(9,6),
  total_floors INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school, name)
);

CREATE INDEX IF NOT EXISTS idx_residence_halls_campus ON public.residence_halls(campus);

-- Seed residence halls from the hardcoded RESIDENCE_HALLS constant.
-- Coordinates are approximate campus-level centroids.
INSERT INTO public.residence_halls (school, campus, name, latitude, longitude) VALUES
  ('Kennesaw State University', 'Marietta', 'Commons 100', 33.939000, -84.521500),
  ('Kennesaw State University', 'Marietta', 'Commons 200', 33.939000, -84.521500),
  ('Kennesaw State University', 'Marietta', 'Commons 300', 33.939000, -84.521500),
  ('Kennesaw State University', 'Marietta', 'Commons 400', 33.939000, -84.521500),
  ('Kennesaw State University', 'Marietta', 'Commons 500', 33.939000, -84.521500),
  ('Kennesaw State University', 'Marietta', 'Commons 600', 33.939000, -84.521500),
  ('Kennesaw State University', 'Marietta', 'Hornet Village', 33.939500, -84.522000),
  ('Kennesaw State University', 'Marietta', 'Howell Hall', 33.938500, -84.520800),
  ('Kennesaw State University', 'Marietta', 'Courtyard 1000', 33.940000, -84.520000),
  ('Kennesaw State University', 'Marietta', 'Courtyard 2000', 33.940000, -84.520000),
  ('Kennesaw State University', 'Marietta', 'Courtyard 3000', 33.940000, -84.520000),
  ('Kennesaw State University', 'Kennesaw', 'University Village', 34.039000, -84.581600),
  ('Kennesaw State University', 'Kennesaw', 'UV Suites', 34.039500, -84.582000),
  ('Kennesaw State University', 'Kennesaw', 'KSU Place', 34.038500, -84.580800),
  ('Kennesaw State University', 'Kennesaw', 'The Summit', 34.040000, -84.583000),
  ('Kennesaw State University', 'Kennesaw', 'ARC', 34.037800, -84.580000)
ON CONFLICT (school, name) DO NOTHING;

-- Extend users with first-class residence references (keep residence_hall TEXT
-- for backward compatibility).
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS residence_hall_id UUID REFERENCES public.residence_halls(id) ON DELETE SET NULL;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS floor INTEGER;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS room_number TEXT;

CREATE INDEX IF NOT EXISTS idx_users_residence_hall_id ON public.users(residence_hall_id);

-- Backfill residence_hall_id from the existing residence_hall text value.
UPDATE public.users u
SET residence_hall_id = rh.id
FROM public.residence_halls rh
WHERE u.residence_hall = rh.name
  AND u.residence_hall_id IS NULL;

-- =============================================================================
-- 3. RA ASSIGNMENT & VERIFICATION
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.ra_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ra_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  residence_hall_id UUID NOT NULL REFERENCES public.residence_halls(id) ON DELETE CASCADE,
  floor INTEGER,
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (ra_id, residence_hall_id, floor)
);

CREATE INDEX IF NOT EXISTS idx_ra_assignments_ra_id ON public.ra_assignments(ra_id);
CREATE INDEX IF NOT EXISTS idx_ra_assignments_hall ON public.ra_assignments(residence_hall_id);

CREATE TABLE IF NOT EXISTS public.ra_invite_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL UNIQUE,
  residence_hall_id UUID REFERENCES public.residence_halls(id) ON DELETE CASCADE,
  floor INTEGER,
  role user_role NOT NULL DEFAULT 'ra',
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  used_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ra_invite_codes_code ON public.ra_invite_codes(code);

-- RPC: redeem an RA invite code. Promotes the caller to the granted role,
-- assigns their residence hall, and records an ra_assignments row atomically.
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

-- =============================================================================
-- 4. GROUPS (generalize the existing study_groups)
-- =============================================================================

ALTER TABLE public.study_groups ADD COLUMN IF NOT EXISTS group_type group_type DEFAULT 'study';
ALTER TABLE public.study_groups ADD COLUMN IF NOT EXISTS residence_hall_id UUID REFERENCES public.residence_halls(id) ON DELETE SET NULL;
ALTER TABLE public.study_groups ADD COLUMN IF NOT EXISTS is_official BOOLEAN DEFAULT false;

-- "major" was required for study groups; make it optional for residence/interest groups.
ALTER TABLE public.study_groups ALTER COLUMN major DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_study_groups_type ON public.study_groups(group_type);
CREATE INDEX IF NOT EXISTS idx_study_groups_residence_hall ON public.study_groups(residence_hall_id);

ALTER TABLE public.group_members ADD COLUMN IF NOT EXISTS role group_member_role DEFAULT 'member';

-- =============================================================================
-- 5. CAMPUS PLACES & RESOURCES (map + important resources)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.campus_places (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school TEXT NOT NULL DEFAULT 'Kennesaw State University',
  campus campus_type,
  name TEXT NOT NULL,
  category place_category NOT NULL DEFAULT 'other',
  description TEXT,
  address TEXT,
  latitude DECIMAL(9,6),
  longitude DECIMAL(9,6),
  phone TEXT,
  hours TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campus_places_campus ON public.campus_places(campus);
CREATE INDEX IF NOT EXISTS idx_campus_places_category ON public.campus_places(category);

CREATE TABLE IF NOT EXISTS public.campus_resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school TEXT NOT NULL DEFAULT 'Kennesaw State University',
  campus campus_type,
  title TEXT NOT NULL,
  category resource_category NOT NULL DEFAULT 'other',
  description TEXT,
  phone TEXT,
  url TEXT,
  email TEXT,
  is_emergency BOOLEAN DEFAULT false,
  place_id UUID REFERENCES public.campus_places(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campus_resources_category ON public.campus_resources(category);

-- Seed campus places from the hardcoded CampusMapScreen list (coords approximate).
INSERT INTO public.campus_places (school, campus, name, category, description, address, latitude, longitude, phone, hours) VALUES
  ('Kennesaw State University', 'Kennesaw', 'Counseling Center', 'health', 'Free and confidential counseling services for all students.', 'Student Center, Room 201', 34.038200, -84.581400, '(470) 578-6600', 'Mon-Fri: 8am - 5pm'),
  ('Kennesaw State University', 'Kennesaw', 'Health Services', 'health', 'Primary care, immunizations, and health education.', 'Health Building, 1st Floor', 34.037900, -84.580900, '(470) 578-6644', 'Mon-Fri: 9am - 6pm'),
  ('Kennesaw State University', 'Kennesaw', 'Recreation Center', 'recreation', 'Fitness facilities, group classes, and wellness programs.', 'Sports Complex', 34.036500, -84.583500, '(470) 578-6225', '6am - 10pm Daily'),
  ('Kennesaw State University', 'Kennesaw', 'Meditation Room', 'recreation', 'A quiet space for meditation and reflection.', 'Library, Floor 3', 34.038700, -84.581900, NULL, 'Open 24/7'),
  ('Kennesaw State University', 'Kennesaw', 'Campus Police (Non-Emergency)', 'safety', 'For non-emergency assistance and escort services.', 'Public Safety Building', 34.039200, -84.579500, '(470) 578-6206', '24/7')
ON CONFLICT DO NOTHING;

-- Seed important campus resources (contacts/links).
INSERT INTO public.campus_resources (school, campus, title, category, description, phone, is_emergency) VALUES
  ('Kennesaw State University', 'Kennesaw', 'Counseling Center', 'mental_health', 'Free and confidential counseling services for all students.', '(470) 578-6600', false),
  ('Kennesaw State University', 'Kennesaw', 'Health Services', 'medical', 'Primary care, immunizations, and health education.', '(470) 578-6644', false),
  ('Kennesaw State University', 'Kennesaw', 'Campus Police (Emergency)', 'safety', 'Emergency assistance on campus.', '(470) 578-6666', true),
  ('Kennesaw State University', 'Kennesaw', 'Campus Police (Non-Emergency)', 'safety', 'Non-emergency assistance and escort services.', '(470) 578-6206', false),
  ('Kennesaw State University', 'Kennesaw', 'Emergency Services', 'safety', 'Call 911 for any life-threatening emergency.', '911', true)
ON CONFLICT DO NOTHING;

-- =============================================================================
-- 6. EVENTS & RSVPS (map-pinned)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  place_id UUID REFERENCES public.campus_places(id) ON DELETE SET NULL,
  location_text TEXT,
  latitude DECIMAL(9,6),
  longitude DECIMAL(9,6),
  capacity INTEGER,
  target_audience target_audience_type DEFAULT 'all',
  target_campus campus_type,
  target_residence_hall_id UUID REFERENCES public.residence_halls(id) ON DELETE SET NULL,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Poster image for the event (idempotent for existing installs).
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS image_url TEXT;

CREATE INDEX IF NOT EXISTS idx_events_starts_at ON public.events(starts_at);
CREATE INDEX IF NOT EXISTS idx_events_group_id ON public.events(group_id);
CREATE INDEX IF NOT EXISTS idx_events_target_hall ON public.events(target_residence_hall_id);

-- ---------------------------------------------------------------------------
-- Storage bucket for event poster images
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('event-posters', 'event-posters', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read event posters" ON storage.objects;
CREATE POLICY "Public read event posters" ON storage.objects
  FOR SELECT USING (bucket_id = 'event-posters');

DROP POLICY IF EXISTS "Staff upload event posters" ON storage.objects;
CREATE POLICY "Staff upload event posters" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'event-posters' AND is_admin_or_ra());

DROP POLICY IF EXISTS "Staff update event posters" ON storage.objects;
CREATE POLICY "Staff update event posters" ON storage.objects
  FOR UPDATE USING (bucket_id = 'event-posters' AND is_admin_or_ra());

DROP POLICY IF EXISTS "Staff delete event posters" ON storage.objects;
CREATE POLICY "Staff delete event posters" ON storage.objects
  FOR DELETE USING (bucket_id = 'event-posters' AND is_admin_or_ra());

CREATE TABLE IF NOT EXISTS public.event_rsvps (
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  status rsvp_status NOT NULL DEFAULT 'going',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_event_rsvps_user_id ON public.event_rsvps(user_id);

-- =============================================================================
-- 7. MONITOR / KEEP-IN-TOUCH (RA layer)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.resident_flags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resident_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  ra_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  source flag_source NOT NULL DEFAULT 'ra_observation',
  severity flag_severity NOT NULL DEFAULT 'low',
  status flag_status NOT NULL DEFAULT 'open',
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_resident_flags_resident ON public.resident_flags(resident_id);
CREATE INDEX IF NOT EXISTS idx_resident_flags_status ON public.resident_flags(status);

CREATE TABLE IF NOT EXISTS public.ra_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resident_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  ra_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ra_notes_resident ON public.ra_notes(resident_id);

-- Auto-create a low_mood flag when a resident logs a very low intensity mood,
-- giving RAs a monitoring signal. De-duplicates against open flags in the last 24h.
CREATE OR REPLACE FUNCTION public.handle_low_mood_flag()
RETURNS TRIGGER AS $$
DECLARE
  v_threshold INTEGER := 3; -- configurable: intensities <= this raise a flag
  v_severity flag_severity;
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

  INSERT INTO public.resident_flags (resident_id, source, severity, note)
  VALUES (
    NEW.user_id,
    'low_mood',
    v_severity,
    'Auto-flagged: low mood intensity (' || NEW.intensity || ') for ' || NEW.primary_emotion
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_mood_log_low_mood ON public.mood_logs;
CREATE TRIGGER on_mood_log_low_mood
  AFTER INSERT ON public.mood_logs
  FOR EACH ROW EXECUTE FUNCTION public.handle_low_mood_flag();

-- =============================================================================
-- 8. PUSH TOKENS (referenced by services/notifications.ts)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.user_push_tokens (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  push_token TEXT NOT NULL,
  platform TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- 9. UPDATED_AT TRIGGERS for new mutable tables
-- =============================================================================

DROP TRIGGER IF EXISTS update_campus_places_updated_at ON public.campus_places;
CREATE TRIGGER update_campus_places_updated_at
  BEFORE UPDATE ON public.campus_places
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_campus_resources_updated_at ON public.campus_resources;
CREATE TRIGGER update_campus_resources_updated_at
  BEFORE UPDATE ON public.campus_resources
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_events_updated_at ON public.events;
CREATE TRIGGER update_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- 10. RLS HELPER
-- =============================================================================

-- True when the caller is an RA assigned to the given resident's hall (and
-- floor, if the assignment is floor-scoped).
CREATE OR REPLACE FUNCTION public.is_ra_for_resident(p_resident UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.ra_assignments ra
    JOIN public.users res ON res.id = p_resident
    WHERE ra.ra_id = auth.uid()
      AND ra.residence_hall_id = res.residence_hall_id
      AND (ra.floor IS NULL OR ra.floor = res.floor)
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- =============================================================================
-- 11. RLS POLICIES (new tables) + tightened RA scoping
-- =============================================================================

ALTER TABLE public.residence_halls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ra_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ra_invite_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campus_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campus_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resident_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ra_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_push_tokens ENABLE ROW LEVEL SECURITY;

-- Residence halls: public read, admin/RA write.
DROP POLICY IF EXISTS "Anyone can view residence halls" ON public.residence_halls;
CREATE POLICY "Anyone can view residence halls" ON public.residence_halls
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins and RAs manage residence halls" ON public.residence_halls;
CREATE POLICY "Admins and RAs manage residence halls" ON public.residence_halls
  FOR ALL USING (is_admin_or_ra());

-- RA assignments: RA sees own; admins see/manage all.
DROP POLICY IF EXISTS "RA can view own assignments" ON public.ra_assignments;
CREATE POLICY "RA can view own assignments" ON public.ra_assignments
  FOR SELECT USING (auth.uid() = ra_id OR is_admin());

DROP POLICY IF EXISTS "Admins manage assignments" ON public.ra_assignments;
CREATE POLICY "Admins manage assignments" ON public.ra_assignments
  FOR ALL USING (is_admin());

-- RA invite codes: no public read; admins manage. Redemption is via the
-- SECURITY DEFINER redeem_ra_code() RPC, which bypasses RLS.
DROP POLICY IF EXISTS "Admins manage invite codes" ON public.ra_invite_codes;
CREATE POLICY "Admins manage invite codes" ON public.ra_invite_codes
  FOR ALL USING (is_admin());

-- Campus places & resources: public read, admin/RA write.
DROP POLICY IF EXISTS "Anyone can view campus places" ON public.campus_places;
CREATE POLICY "Anyone can view campus places" ON public.campus_places
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins and RAs manage campus places" ON public.campus_places;
CREATE POLICY "Admins and RAs manage campus places" ON public.campus_places
  FOR ALL USING (is_admin_or_ra());

DROP POLICY IF EXISTS "Anyone can view campus resources" ON public.campus_resources;
CREATE POLICY "Anyone can view campus resources" ON public.campus_resources
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins and RAs manage campus resources" ON public.campus_resources;
CREATE POLICY "Admins and RAs manage campus resources" ON public.campus_resources
  FOR ALL USING (is_admin_or_ra());

-- Events: visible per audience targeting; writable by organizer, group owners/
-- moderators, and admins/RAs.
DROP POLICY IF EXISTS "Users can view relevant events" ON public.events;
CREATE POLICY "Users can view relevant events" ON public.events
  FOR SELECT USING (
    target_audience = 'all'
    OR created_by = auth.uid()
    OR (target_audience = 'campus' AND target_campus = (SELECT campus FROM public.users WHERE id = auth.uid()))
    OR (target_audience = 'residence_hall' AND target_residence_hall_id = (SELECT residence_hall_id FROM public.users WHERE id = auth.uid()))
    -- Cast to text so the newly-added 'group' enum label is safe to reference
    -- even when this migration runs inside a single transaction.
    OR (target_audience::text = 'group' AND EXISTS (
          SELECT 1 FROM public.group_members gm
          WHERE gm.group_id = events.group_id AND gm.user_id = auth.uid()))
  );

DROP POLICY IF EXISTS "Organizers and staff can create events" ON public.events;
CREATE POLICY "Organizers and staff can create events" ON public.events
  FOR INSERT WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Organizers and staff can update events" ON public.events;
CREATE POLICY "Organizers and staff can update events" ON public.events
  FOR UPDATE USING (
    auth.uid() = created_by
    OR is_admin_or_ra()
    OR EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = events.group_id
        AND gm.user_id = auth.uid()
        AND gm.role IN ('owner', 'moderator'))
  );

DROP POLICY IF EXISTS "Organizers and staff can delete events" ON public.events;
CREATE POLICY "Organizers and staff can delete events" ON public.events
  FOR DELETE USING (
    auth.uid() = created_by
    OR is_admin_or_ra()
    OR EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = events.group_id
        AND gm.user_id = auth.uid()
        AND gm.role IN ('owner', 'moderator'))
  );

-- Event RSVPs: users manage their own; anyone who can see the event can read RSVPs.
DROP POLICY IF EXISTS "Anyone can view event rsvps" ON public.event_rsvps;
CREATE POLICY "Anyone can view event rsvps" ON public.event_rsvps
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users manage own rsvps" ON public.event_rsvps;
CREATE POLICY "Users manage own rsvps" ON public.event_rsvps
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Resident flags: residents see their own; RAs see flags for their residents;
-- admins see all. RAs/admins can update (acknowledge/resolve).
DROP POLICY IF EXISTS "Residents view own flags" ON public.resident_flags;
CREATE POLICY "Residents view own flags" ON public.resident_flags
  FOR SELECT USING (
    auth.uid() = resident_id
    OR is_admin()
    OR is_ra_for_resident(resident_id)
  );

DROP POLICY IF EXISTS "Staff create flags" ON public.resident_flags;
CREATE POLICY "Staff create flags" ON public.resident_flags
  FOR INSERT WITH CHECK (
    auth.uid() = resident_id
    OR is_admin()
    OR is_ra_for_resident(resident_id)
  );

DROP POLICY IF EXISTS "Staff update flags" ON public.resident_flags;
CREATE POLICY "Staff update flags" ON public.resident_flags
  FOR UPDATE USING (
    is_admin()
    OR is_ra_for_resident(resident_id)
  );

-- RA notes: visible/writable only by the authoring RA (for their residents) and admins.
DROP POLICY IF EXISTS "RAs view notes for their residents" ON public.ra_notes;
CREATE POLICY "RAs view notes for their residents" ON public.ra_notes
  FOR SELECT USING (
    auth.uid() = ra_id
    OR is_admin()
  );

DROP POLICY IF EXISTS "RAs create notes for their residents" ON public.ra_notes;
CREATE POLICY "RAs create notes for their residents" ON public.ra_notes
  FOR INSERT WITH CHECK (
    auth.uid() = ra_id
    AND (is_admin() OR is_ra_for_resident(resident_id))
  );

DROP POLICY IF EXISTS "RAs manage own notes" ON public.ra_notes;
CREATE POLICY "RAs manage own notes" ON public.ra_notes
  FOR UPDATE USING (auth.uid() = ra_id);

DROP POLICY IF EXISTS "RAs delete own notes" ON public.ra_notes;
CREATE POLICY "RAs delete own notes" ON public.ra_notes
  FOR DELETE USING (auth.uid() = ra_id OR is_admin());

-- Push tokens: owner only.
DROP POLICY IF EXISTS "Users manage own push tokens" ON public.user_push_tokens;
CREATE POLICY "Users manage own push tokens" ON public.user_push_tokens
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Tighten existing RA visibility so RAs only see *their* residents' wellness
-- data (admins still see everything). Replaces the broad admin/RA SELECT
-- policies from schema.sql.
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Admins can view all users" ON public.users;
CREATE POLICY "Admins and RAs can view residents" ON public.users
  FOR SELECT USING (
    is_admin()
    OR is_ra_for_resident(id)
  );

DROP POLICY IF EXISTS "Admins can view all mood logs" ON public.mood_logs;
CREATE POLICY "Admins and RAs can view residents mood logs" ON public.mood_logs
  FOR SELECT USING (
    is_admin()
    OR is_ra_for_resident(user_id)
  );

DROP POLICY IF EXISTS "Admins can view all wellness metrics" ON public.wellness_metrics;
CREATE POLICY "Admins and RAs can view residents wellness metrics" ON public.wellness_metrics
  FOR SELECT USING (
    is_admin()
    OR is_ra_for_resident(user_id)
  );

DROP POLICY IF EXISTS "Admins can view all daily summaries" ON public.daily_mood_summary;
CREATE POLICY "Admins and RAs can view residents daily summaries" ON public.daily_mood_summary
  FOR SELECT USING (is_admin() OR is_ra_for_resident(user_id));

DROP POLICY IF EXISTS "Admins can view all weekly summaries" ON public.weekly_mood_summary;
CREATE POLICY "Admins and RAs can view residents weekly summaries" ON public.weekly_mood_summary
  FOR SELECT USING (is_admin() OR is_ra_for_resident(user_id));

DROP POLICY IF EXISTS "Admins can view all monthly summaries" ON public.monthly_mood_summary;
CREATE POLICY "Admins and RAs can view residents monthly summaries" ON public.monthly_mood_summary
  FOR SELECT USING (is_admin() OR is_ra_for_resident(user_id));

DROP POLICY IF EXISTS "Admins can view all yearly summaries" ON public.yearly_mood_summary;
CREATE POLICY "Admins and RAs can view residents yearly summaries" ON public.yearly_mood_summary
  FOR SELECT USING (is_admin() OR is_ra_for_resident(user_id));
