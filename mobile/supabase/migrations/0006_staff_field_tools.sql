-- =============================================================================
-- AuraWheel - Staff field tools (Migration 0006)
-- -----------------------------------------------------------------------------
-- Mobile-side tools that front-line staff (RA/CA/CC) use on their phones:
--   - duty_shifts        : scheduled + actual duty shifts (clock in/out)
--   - rounds_log         : rounds entries logged during a duty shift
--   - maintenance_requests : facility work orders, optionally tied to a place
--   - recognitions       : peer/resident shout-outs
--
-- Run AFTER 0004/0005 (needs the ca/cc roles and is_admin_or_ra/is_supervisor
-- helpers). Idempotent: safe to re-run.
--
-- NOTE: the concern/incident quick-report reuses the existing resident_flags
-- table (source = 'ra_observation') and needs no new schema.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Enums (idempotent)
-- ---------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE duty_status AS ENUM ('scheduled', 'active', 'completed', 'missed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE rounds_status AS ENUM ('ok', 'concern');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE maintenance_priority AS ENUM ('low', 'medium', 'high', 'urgent');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE maintenance_status AS ENUM ('open', 'in_progress', 'resolved', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE recognition_category AS ENUM ('teamwork', 'kindness', 'leadership', 'improvement', 'shoutout');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------------
-- duty_shifts
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.duty_shifts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  staff_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  residence_hall_id UUID REFERENCES public.residence_halls(id) ON DELETE SET NULL,
  title TEXT,
  scheduled_start TIMESTAMPTZ,
  scheduled_end TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  status duty_status NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_duty_shifts_staff ON public.duty_shifts(staff_id);
CREATE INDEX IF NOT EXISTS idx_duty_shifts_status ON public.duty_shifts(status);

-- ---------------------------------------------------------------------------
-- rounds_log
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rounds_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  duty_shift_id UUID REFERENCES public.duty_shifts(id) ON DELETE SET NULL,
  staff_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  place_id UUID REFERENCES public.campus_places(id) ON DELETE SET NULL,
  location_text TEXT,
  note TEXT,
  status rounds_status NOT NULL DEFAULT 'ok',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rounds_log_shift ON public.rounds_log(duty_shift_id);
CREATE INDEX IF NOT EXISTS idx_rounds_log_staff ON public.rounds_log(staff_id);

-- ---------------------------------------------------------------------------
-- maintenance_requests
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.maintenance_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reported_by UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  place_id UUID REFERENCES public.campus_places(id) ON DELETE SET NULL,
  residence_hall_id UUID REFERENCES public.residence_halls(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  location_text TEXT,
  category TEXT,
  priority maintenance_priority NOT NULL DEFAULT 'medium',
  status maintenance_status NOT NULL DEFAULT 'open',
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_maintenance_status ON public.maintenance_requests(status);
CREATE INDEX IF NOT EXISTS idx_maintenance_reporter ON public.maintenance_requests(reported_by);

-- ---------------------------------------------------------------------------
-- recognitions (shout-outs)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.recognitions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_user UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  to_user UUID REFERENCES public.users(id) ON DELETE SET NULL,
  to_name TEXT,
  message TEXT NOT NULL,
  category recognition_category NOT NULL DEFAULT 'shoutout',
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recognitions_to ON public.recognitions(to_user);
CREATE INDEX IF NOT EXISTS idx_recognitions_from ON public.recognitions(from_user);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS update_duty_shifts_updated_at ON public.duty_shifts;
CREATE TRIGGER update_duty_shifts_updated_at
  BEFORE UPDATE ON public.duty_shifts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_maintenance_requests_updated_at ON public.maintenance_requests;
CREATE TRIGGER update_maintenance_requests_updated_at
  BEFORE UPDATE ON public.maintenance_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.duty_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rounds_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recognitions ENABLE ROW LEVEL SECURITY;

-- duty_shifts: a staff member manages their own shifts; supervisors/admins can view all.
DROP POLICY IF EXISTS "Staff manage own duty shifts" ON public.duty_shifts;
CREATE POLICY "Staff manage own duty shifts" ON public.duty_shifts
  FOR ALL USING (auth.uid() = staff_id) WITH CHECK (auth.uid() = staff_id AND is_admin_or_ra());

DROP POLICY IF EXISTS "Supervisors view duty shifts" ON public.duty_shifts;
CREATE POLICY "Supervisors view duty shifts" ON public.duty_shifts
  FOR SELECT USING (auth.uid() = staff_id OR is_supervisor());

-- rounds_log: staff manage their own entries; supervisors/admins can view.
DROP POLICY IF EXISTS "Staff manage own rounds" ON public.rounds_log;
CREATE POLICY "Staff manage own rounds" ON public.rounds_log
  FOR ALL USING (auth.uid() = staff_id) WITH CHECK (auth.uid() = staff_id AND is_admin_or_ra());

DROP POLICY IF EXISTS "Supervisors view rounds" ON public.rounds_log;
CREATE POLICY "Supervisors view rounds" ON public.rounds_log
  FOR SELECT USING (auth.uid() = staff_id OR is_supervisor());

-- maintenance_requests: any staff can create/read/update (community ops); reporter always sees own.
DROP POLICY IF EXISTS "Staff view maintenance" ON public.maintenance_requests;
CREATE POLICY "Staff view maintenance" ON public.maintenance_requests
  FOR SELECT USING (auth.uid() = reported_by OR is_admin_or_ra());

DROP POLICY IF EXISTS "Staff create maintenance" ON public.maintenance_requests;
CREATE POLICY "Staff create maintenance" ON public.maintenance_requests
  FOR INSERT WITH CHECK (auth.uid() = reported_by AND is_admin_or_ra());

DROP POLICY IF EXISTS "Staff update maintenance" ON public.maintenance_requests;
CREATE POLICY "Staff update maintenance" ON public.maintenance_requests
  FOR UPDATE USING (is_admin_or_ra());

-- recognitions: any staff can create; recipient + author + staff can read public ones.
DROP POLICY IF EXISTS "View recognitions" ON public.recognitions;
CREATE POLICY "View recognitions" ON public.recognitions
  FOR SELECT USING (
    is_public OR auth.uid() = from_user OR auth.uid() = to_user OR is_admin_or_ra()
  );

DROP POLICY IF EXISTS "Staff create recognitions" ON public.recognitions;
CREATE POLICY "Staff create recognitions" ON public.recognitions
  FOR INSERT WITH CHECK (auth.uid() = from_user AND is_admin_or_ra());

DROP POLICY IF EXISTS "Authors manage recognitions" ON public.recognitions;
CREATE POLICY "Authors manage recognitions" ON public.recognitions
  FOR DELETE USING (auth.uid() = from_user OR is_admin());
