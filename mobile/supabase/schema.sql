-- AuraWheel Database Schema
-- Run this in your Supabase SQL editor to set up the database

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum types (idempotent: CREATE TYPE has no IF NOT EXISTS, so guard each one)
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('student', 'admin', 'ra', 'ca', 'cc');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
-- For an EXISTING database that already has user_role without ca/cc, do not edit
-- here; run migrations/0004_add_ca_cc_roles.sql then 0005 instead.

DO $$ BEGIN
  CREATE TYPE campus_type AS ENUM ('Kennesaw', 'Marietta');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE target_audience_type AS ENUM ('all', 'campus', 'residence_hall', 'floor', 'group');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Residence-life pivot enums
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

-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role user_role DEFAULT 'student',
  school TEXT DEFAULT '',
  campus campus_type,
  residence_hall TEXT,
  -- residence-life pivot: first-class hall reference (FK added after
  -- residence_halls is created, near the end of this file)
  residence_hall_id UUID,
  floor INTEGER,
  room_number TEXT,
  -- RA referral linking: a resident's linked RA, and an RA's shareable code
  assigned_ra_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  ra_referral_code TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User preferences table
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  logging_frequency TEXT DEFAULT 'Once a day',
  reminder_time TIME DEFAULT '20:00',
  second_reminder_time TIME,
  gentle_reminders BOOLEAN DEFAULT true,
  ai_insights BOOLEAN DEFAULT true,
  anonymized_analysis BOOLEAN DEFAULT true,
  dark_mode BOOLEAN DEFAULT false,
  goals TEXT[] DEFAULT '{}'
);

-- Class schedules table
CREATE TABLE IF NOT EXISTS public.class_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  days TEXT[] NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  -- place_id links a class to a campus_places row. The foreign key is added
  -- later (see "class_schedules location FK") because campus_places is defined
  -- further down in this file.
  place_id UUID,
  location_text TEXT,
  color TEXT,
  semester TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
-- For an EXISTING database, these columns are added by migrations/0005.

-- Mood logs table
CREATE TABLE IF NOT EXISTS public.mood_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  primary_emotion TEXT NOT NULL,
  secondary_emotion TEXT NOT NULL,
  intensity INTEGER CHECK (intensity >= 1 AND intensity <= 10),
  notes TEXT,
  logged_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Wellness metrics table
CREATE TABLE IF NOT EXISTS public.wellness_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  mood_score INTEGER CHECK (mood_score >= 0 AND mood_score <= 100),
  sleep_score INTEGER CHECK (sleep_score >= 0 AND sleep_score <= 100),
  social_score INTEGER CHECK (social_score >= 0 AND social_score <= 100),
  energy_score INTEGER CHECK (energy_score >= 0 AND energy_score <= 100),
  focus_score INTEGER CHECK (focus_score >= 0 AND focus_score <= 100),
  stress_score INTEGER CHECK (stress_score >= 0 AND stress_score <= 100),
  balance_score INTEGER CHECK (balance_score >= 0 AND balance_score <= 100),
  recorded_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Study groups table
CREATE TABLE IF NOT EXISTS public.study_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  major TEXT,
  description TEXT,
  location TEXT NOT NULL,
  next_meeting_time TIMESTAMPTZ,
  group_type group_type DEFAULT 'study',
  residence_hall_id UUID,
  is_official BOOLEAN DEFAULT false,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group members table
CREATE TABLE IF NOT EXISTS public.group_members (
  group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  role group_member_role DEFAULT 'member',
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);

-- Group chats table
CREATE TABLE IF NOT EXISTS public.group_chats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Announcements table
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  target_audience target_audience_type DEFAULT 'all',
  target_campus campus_type,
  target_residence_hall TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI chat sessions table
CREATE TABLE IF NOT EXISTS public.ai_chat_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  messages JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_mood_logs_user_id ON public.mood_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_mood_logs_logged_at ON public.mood_logs(logged_at);
CREATE INDEX IF NOT EXISTS idx_wellness_metrics_user_id ON public.wellness_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_wellness_metrics_recorded_at ON public.wellness_metrics(recorded_at);
CREATE INDEX IF NOT EXISTS idx_group_chats_group_id ON public.group_chats(group_id);
CREATE INDEX IF NOT EXISTS idx_group_chats_created_at ON public.group_chats(created_at);
CREATE INDEX IF NOT EXISTS idx_announcements_created_at ON public.announcements(created_at);

-- Updated at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_study_groups_updated_at ON public.study_groups;
CREATE TRIGGER update_study_groups_updated_at
  BEFORE UPDATE ON public.study_groups
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_announcements_updated_at ON public.announcements;
CREATE TRIGGER update_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ai_chat_sessions_updated_at ON public.ai_chat_sessions;
CREATE TRIGGER update_ai_chat_sessions_updated_at
  BEFORE UPDATE ON public.ai_chat_sessions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) Policies

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mood_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wellness_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_chat_sessions ENABLE ROW LEVEL SECURITY;

-- Users policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Allow users to insert their own profile (service role or matching auth.uid)
DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Allow service role to insert (for trigger)
DROP POLICY IF EXISTS "Service role can insert users" ON public.users;
CREATE POLICY "Service role can insert users" ON public.users
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can view all users" ON public.users;
CREATE POLICY "Admins can view all users" ON public.users
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

-- Function to handle new user signup (creates profile automatically)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, name, role, school)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    'student',
    ''
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to auto-create user profile on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- User preferences policies
DROP POLICY IF EXISTS "Users can manage own preferences" ON public.user_preferences;
CREATE POLICY "Users can manage own preferences" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id);

-- Class schedules policies
DROP POLICY IF EXISTS "Users can manage own schedules" ON public.class_schedules;
CREATE POLICY "Users can manage own schedules" ON public.class_schedules
  FOR ALL USING (auth.uid() = user_id);

-- Mood logs policies
DROP POLICY IF EXISTS "Users can manage own mood logs" ON public.mood_logs;
CREATE POLICY "Users can manage own mood logs" ON public.mood_logs
  FOR ALL USING (auth.uid() = user_id);

-- Admins can view anonymized mood data for analytics
DROP POLICY IF EXISTS "Admins can view all mood logs" ON public.mood_logs;
CREATE POLICY "Admins can view all mood logs" ON public.mood_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

-- Wellness metrics policies
DROP POLICY IF EXISTS "Users can manage own wellness metrics" ON public.wellness_metrics;
CREATE POLICY "Users can manage own wellness metrics" ON public.wellness_metrics
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all wellness metrics" ON public.wellness_metrics;
CREATE POLICY "Admins can view all wellness metrics" ON public.wellness_metrics
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

-- Study groups policies
DROP POLICY IF EXISTS "Anyone can view study groups" ON public.study_groups;
CREATE POLICY "Anyone can view study groups" ON public.study_groups
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can create groups" ON public.study_groups;
CREATE POLICY "Authenticated users can create groups" ON public.study_groups
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Group creators and admins can update groups" ON public.study_groups;
CREATE POLICY "Group creators and admins can update groups" ON public.study_groups
  FOR UPDATE USING (
    auth.uid() = created_by OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

DROP POLICY IF EXISTS "Group creators and admins can delete groups" ON public.study_groups;
CREATE POLICY "Group creators and admins can delete groups" ON public.study_groups
  FOR DELETE USING (
    auth.uid() = created_by OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

-- Group members policies
DROP POLICY IF EXISTS "Anyone can view group members" ON public.group_members;
CREATE POLICY "Anyone can view group members" ON public.group_members
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Authenticated users can join groups" ON public.group_members;
CREATE POLICY "Authenticated users can join groups" ON public.group_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can leave groups" ON public.group_members;
CREATE POLICY "Users can leave groups" ON public.group_members
  FOR DELETE USING (auth.uid() = user_id);

-- Group chats policies
DROP POLICY IF EXISTS "Group members can view chats" ON public.group_chats;
CREATE POLICY "Group members can view chats" ON public.group_chats
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.group_members WHERE group_id = group_chats.group_id AND user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Group members can send messages" ON public.group_chats;
CREATE POLICY "Group members can send messages" ON public.group_chats
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (SELECT 1 FROM public.group_members WHERE group_id = group_chats.group_id AND user_id = auth.uid())
  );

-- Announcements policies
DROP POLICY IF EXISTS "Users can view relevant announcements" ON public.announcements;
CREATE POLICY "Users can view relevant announcements" ON public.announcements
  FOR SELECT USING (
    target_audience = 'all' OR
    (target_audience = 'campus' AND target_campus = (SELECT campus FROM public.users WHERE id = auth.uid())) OR
    (target_audience = 'residence_hall' AND target_residence_hall = (SELECT residence_hall FROM public.users WHERE id = auth.uid()))
  );

DROP POLICY IF EXISTS "Admins can manage announcements" ON public.announcements;
CREATE POLICY "Admins can manage announcements" ON public.announcements
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

-- AI chat sessions policies
DROP POLICY IF EXISTS "Users can manage own chat sessions" ON public.ai_chat_sessions;
CREATE POLICY "Users can manage own chat sessions" ON public.ai_chat_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Function to get member count for groups
CREATE OR REPLACE FUNCTION get_group_member_count(group_uuid UUID)
RETURNS INTEGER AS $$
  SELECT COUNT(*)::INTEGER FROM public.group_members WHERE group_id = group_uuid;
$$ LANGUAGE SQL STABLE;

-- Function to check if the current user is any kind of staff member.
-- Staff = admin, RA, CA (Community Assistant), or CC (Community Coordinator).
-- Name kept as is_admin_or_ra() for backward compatibility with existing policies.
CREATE OR REPLACE FUNCTION is_admin_or_ra()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra', 'ca', 'cc')
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- Function to check if the current user is a supervisor (Community Coordinator
-- or admin). Used for future supervisor-scoped policies.
CREATE OR REPLACE FUNCTION is_supervisor()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'cc')
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- =============================================
-- Focus Sort Tasks Table
-- =============================================
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  priority TEXT CHECK (priority IN ('high', 'medium', 'low')) DEFAULT 'medium',
  completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON public.tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_completed ON public.tasks(completed);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own tasks" ON public.tasks;
CREATE POLICY "Users can manage own tasks" ON public.tasks
  FOR ALL USING (auth.uid() = user_id);

DROP TRIGGER IF EXISTS update_tasks_updated_at ON public.tasks;
CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- Schools Table (for logos and school info)
-- =============================================
CREATE TABLE IF NOT EXISTS public.schools (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  primary_color TEXT,
  secondary_color TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view schools" ON public.schools;
CREATE POLICY "Anyone can view schools" ON public.schools
  FOR SELECT USING (true);

-- Insert default schools
INSERT INTO public.schools (name, logo_url, primary_color, secondary_color) VALUES
  ('Kennesaw State University', 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/Kennesaw_State_Owls_logo.svg/1200px-Kennesaw_State_Owls_logo.svg.png', '#FDBB30', '#000000'),
  ('Georgia State University', 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Georgia_State_Panthers_logo.svg/1200px-Georgia_State_Panthers_logo.svg.png', '#0039A6', '#CC0000'),
  ('University of Georgia', 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/Georgia_Athletics_logo.svg/1200px-Georgia_Athletics_logo.svg.png', '#BA0C2F', '#000000'),
  ('Georgia Tech', 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/Georgia_Tech_Yellow_Jackets_logo.svg/1200px-Georgia_Tech_Yellow_Jackets_logo.svg.png', '#B3A369', '#003057')
ON CONFLICT (name) DO NOTHING;

-- =============================================
-- Daily Mood Summary Table
-- =============================================
CREATE TABLE IF NOT EXISTS public.daily_mood_summary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  summary_date DATE NOT NULL,
  dominant_emotion TEXT,
  avg_intensity DECIMAL(3,1),
  entry_count INTEGER DEFAULT 0,
  mood_score INTEGER CHECK (mood_score >= 0 AND mood_score <= 100),
  emotions_breakdown JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, summary_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_mood_summary_user_id ON public.daily_mood_summary(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_mood_summary_date ON public.daily_mood_summary(summary_date);

ALTER TABLE public.daily_mood_summary ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own daily summary" ON public.daily_mood_summary;
CREATE POLICY "Users can manage own daily summary" ON public.daily_mood_summary
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all daily summaries" ON public.daily_mood_summary;
CREATE POLICY "Admins can view all daily summaries" ON public.daily_mood_summary
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

DROP TRIGGER IF EXISTS update_daily_mood_summary_updated_at ON public.daily_mood_summary;
CREATE TRIGGER update_daily_mood_summary_updated_at
  BEFORE UPDATE ON public.daily_mood_summary
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- Weekly Mood Summary Table (calendar week)
-- =============================================
CREATE TABLE IF NOT EXISTS public.weekly_mood_summary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL, -- Monday of the week
  week_number INTEGER,
  year INTEGER,
  dominant_emotion TEXT,
  avg_intensity DECIMAL(3,1),
  avg_mood_score INTEGER CHECK (avg_mood_score >= 0 AND avg_mood_score <= 100),
  day_count INTEGER DEFAULT 0,
  emotions_breakdown JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, week_start)
);

CREATE INDEX IF NOT EXISTS idx_weekly_mood_summary_user_id ON public.weekly_mood_summary(user_id);
CREATE INDEX IF NOT EXISTS idx_weekly_mood_summary_week_start ON public.weekly_mood_summary(week_start);
CREATE INDEX IF NOT EXISTS idx_weekly_mood_summary_year ON public.weekly_mood_summary(year);

ALTER TABLE public.weekly_mood_summary ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own weekly summary" ON public.weekly_mood_summary;
CREATE POLICY "Users can manage own weekly summary" ON public.weekly_mood_summary
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all weekly summaries" ON public.weekly_mood_summary;
CREATE POLICY "Admins can view all weekly summaries" ON public.weekly_mood_summary
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

DROP TRIGGER IF EXISTS update_weekly_mood_summary_updated_at ON public.weekly_mood_summary;
CREATE TRIGGER update_weekly_mood_summary_updated_at
  BEFORE UPDATE ON public.weekly_mood_summary
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- Monthly Mood Summary Table
-- =============================================
CREATE TABLE IF NOT EXISTS public.monthly_mood_summary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  month INTEGER CHECK (month >= 1 AND month <= 12),
  year INTEGER,
  dominant_emotion TEXT,
  avg_intensity DECIMAL(3,1),
  avg_mood_score INTEGER CHECK (avg_mood_score >= 0 AND avg_mood_score <= 100),
  week_count INTEGER DEFAULT 0,
  emotions_breakdown JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, month, year)
);

CREATE INDEX IF NOT EXISTS idx_monthly_mood_summary_user_id ON public.monthly_mood_summary(user_id);
CREATE INDEX IF NOT EXISTS idx_monthly_mood_summary_year ON public.monthly_mood_summary(year);

ALTER TABLE public.monthly_mood_summary ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own monthly summary" ON public.monthly_mood_summary;
CREATE POLICY "Users can manage own monthly summary" ON public.monthly_mood_summary
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all monthly summaries" ON public.monthly_mood_summary;
CREATE POLICY "Admins can view all monthly summaries" ON public.monthly_mood_summary
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

DROP TRIGGER IF EXISTS update_monthly_mood_summary_updated_at ON public.monthly_mood_summary;
CREATE TRIGGER update_monthly_mood_summary_updated_at
  BEFORE UPDATE ON public.monthly_mood_summary
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- Yearly Mood Summary Table
-- =============================================
CREATE TABLE IF NOT EXISTS public.yearly_mood_summary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  dominant_emotion TEXT,
  avg_intensity DECIMAL(3,1),
  avg_mood_score INTEGER CHECK (avg_mood_score >= 0 AND avg_mood_score <= 100),
  month_count INTEGER DEFAULT 0,
  emotions_breakdown JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, year)
);

CREATE INDEX IF NOT EXISTS idx_yearly_mood_summary_user_id ON public.yearly_mood_summary(user_id);
CREATE INDEX IF NOT EXISTS idx_yearly_mood_summary_year ON public.yearly_mood_summary(year);

ALTER TABLE public.yearly_mood_summary ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own yearly summary" ON public.yearly_mood_summary;
CREATE POLICY "Users can manage own yearly summary" ON public.yearly_mood_summary
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all yearly summaries" ON public.yearly_mood_summary;
CREATE POLICY "Admins can view all yearly summaries" ON public.yearly_mood_summary
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

DROP TRIGGER IF EXISTS update_yearly_mood_summary_updated_at ON public.yearly_mood_summary;
CREATE TRIGGER update_yearly_mood_summary_updated_at
  BEFORE UPDATE ON public.yearly_mood_summary
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- Helper Functions for Mood Averaging
-- =============================================

-- Function to calculate daily mood summary
CREATE OR REPLACE FUNCTION calculate_daily_mood_summary(
  p_user_id UUID,
  p_date DATE
)
RETURNS VOID AS $$
DECLARE
  v_dominant_emotion TEXT;
  v_avg_intensity DECIMAL(3,1);
  v_entry_count INTEGER;
  v_mood_score INTEGER;
  v_emotions_breakdown JSONB;
BEGIN
  -- Get stats for the day
  SELECT 
    COUNT(*),
    AVG(intensity)::DECIMAL(3,1),
    ROUND(AVG(intensity) * 10)::INTEGER
  INTO v_entry_count, v_avg_intensity, v_mood_score
  FROM public.mood_logs
  WHERE user_id = p_user_id 
    AND DATE(logged_at) = p_date;

  -- Get dominant emotion (most frequent)
  SELECT primary_emotion INTO v_dominant_emotion
  FROM public.mood_logs
  WHERE user_id = p_user_id 
    AND DATE(logged_at) = p_date
  GROUP BY primary_emotion
  ORDER BY COUNT(*) DESC
  LIMIT 1;

  -- Get emotions breakdown
  SELECT jsonb_object_agg(primary_emotion, cnt) INTO v_emotions_breakdown
  FROM (
    SELECT primary_emotion, COUNT(*) as cnt
    FROM public.mood_logs
    WHERE user_id = p_user_id 
      AND DATE(logged_at) = p_date
    GROUP BY primary_emotion
  ) sub;

  -- Upsert daily summary
  INSERT INTO public.daily_mood_summary (
    user_id, summary_date, dominant_emotion, avg_intensity, 
    entry_count, mood_score, emotions_breakdown
  )
  VALUES (
    p_user_id, p_date, v_dominant_emotion, v_avg_intensity,
    v_entry_count, v_mood_score, COALESCE(v_emotions_breakdown, '{}')
  )
  ON CONFLICT (user_id, summary_date) 
  DO UPDATE SET
    dominant_emotion = EXCLUDED.dominant_emotion,
    avg_intensity = EXCLUDED.avg_intensity,
    entry_count = EXCLUDED.entry_count,
    mood_score = EXCLUDED.mood_score,
    emotions_breakdown = EXCLUDED.emotions_breakdown,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate weekly mood summary
CREATE OR REPLACE FUNCTION calculate_weekly_mood_summary(
  p_user_id UUID,
  p_week_start DATE
)
RETURNS VOID AS $$
DECLARE
  v_dominant_emotion TEXT;
  v_avg_intensity DECIMAL(3,1);
  v_avg_mood_score INTEGER;
  v_day_count INTEGER;
  v_week_number INTEGER;
  v_year INTEGER;
  v_emotions_breakdown JSONB;
BEGIN
  v_week_number := EXTRACT(WEEK FROM p_week_start)::INTEGER;
  v_year := EXTRACT(YEAR FROM p_week_start)::INTEGER;

  -- Get stats from daily summaries for the week
  SELECT 
    COUNT(*),
    AVG(avg_intensity)::DECIMAL(3,1),
    ROUND(AVG(mood_score))::INTEGER
  INTO v_day_count, v_avg_intensity, v_avg_mood_score
  FROM public.daily_mood_summary
  WHERE user_id = p_user_id 
    AND summary_date >= p_week_start 
    AND summary_date < p_week_start + INTERVAL '7 days';

  -- Get dominant emotion (aggregate from daily)
  SELECT dominant_emotion INTO v_dominant_emotion
  FROM public.daily_mood_summary
  WHERE user_id = p_user_id 
    AND summary_date >= p_week_start 
    AND summary_date < p_week_start + INTERVAL '7 days'
  GROUP BY dominant_emotion
  ORDER BY COUNT(*) DESC
  LIMIT 1;

  -- Aggregate emotions breakdown
  SELECT jsonb_object_agg(emotion, total) INTO v_emotions_breakdown
  FROM (
    SELECT key as emotion, SUM(value::int) as total
    FROM public.daily_mood_summary,
    jsonb_each_text(emotions_breakdown)
    WHERE user_id = p_user_id 
      AND summary_date >= p_week_start 
      AND summary_date < p_week_start + INTERVAL '7 days'
    GROUP BY key
  ) sub;

  -- Upsert weekly summary
  INSERT INTO public.weekly_mood_summary (
    user_id, week_start, week_number, year, dominant_emotion,
    avg_intensity, avg_mood_score, day_count, emotions_breakdown
  )
  VALUES (
    p_user_id, p_week_start, v_week_number, v_year, v_dominant_emotion,
    v_avg_intensity, v_avg_mood_score, v_day_count, COALESCE(v_emotions_breakdown, '{}')
  )
  ON CONFLICT (user_id, week_start) 
  DO UPDATE SET
    dominant_emotion = EXCLUDED.dominant_emotion,
    avg_intensity = EXCLUDED.avg_intensity,
    avg_mood_score = EXCLUDED.avg_mood_score,
    day_count = EXCLUDED.day_count,
    emotions_breakdown = EXCLUDED.emotions_breakdown,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate monthly mood summary
CREATE OR REPLACE FUNCTION calculate_monthly_mood_summary(
  p_user_id UUID,
  p_month INTEGER,
  p_year INTEGER
)
RETURNS VOID AS $$
DECLARE
  v_dominant_emotion TEXT;
  v_avg_intensity DECIMAL(3,1);
  v_avg_mood_score INTEGER;
  v_week_count INTEGER;
  v_emotions_breakdown JSONB;
  v_month_start DATE;
  v_month_end DATE;
BEGIN
  v_month_start := make_date(p_year, p_month, 1);
  v_month_end := (v_month_start + INTERVAL '1 month')::DATE;

  -- Get stats from weekly summaries for the month
  SELECT 
    COUNT(*),
    AVG(avg_intensity)::DECIMAL(3,1),
    ROUND(AVG(avg_mood_score))::INTEGER
  INTO v_week_count, v_avg_intensity, v_avg_mood_score
  FROM public.weekly_mood_summary
  WHERE user_id = p_user_id 
    AND week_start >= v_month_start 
    AND week_start < v_month_end;

  -- Get dominant emotion
  SELECT dominant_emotion INTO v_dominant_emotion
  FROM public.weekly_mood_summary
  WHERE user_id = p_user_id 
    AND week_start >= v_month_start 
    AND week_start < v_month_end
  GROUP BY dominant_emotion
  ORDER BY COUNT(*) DESC
  LIMIT 1;

  -- Aggregate emotions breakdown
  SELECT jsonb_object_agg(emotion, total) INTO v_emotions_breakdown
  FROM (
    SELECT key as emotion, SUM(value::int) as total
    FROM public.weekly_mood_summary,
    jsonb_each_text(emotions_breakdown)
    WHERE user_id = p_user_id 
      AND week_start >= v_month_start 
      AND week_start < v_month_end
    GROUP BY key
  ) sub;

  -- Upsert monthly summary
  INSERT INTO public.monthly_mood_summary (
    user_id, month, year, dominant_emotion, avg_intensity,
    avg_mood_score, week_count, emotions_breakdown
  )
  VALUES (
    p_user_id, p_month, p_year, v_dominant_emotion, v_avg_intensity,
    v_avg_mood_score, v_week_count, COALESCE(v_emotions_breakdown, '{}')
  )
  ON CONFLICT (user_id, month, year) 
  DO UPDATE SET
    dominant_emotion = EXCLUDED.dominant_emotion,
    avg_intensity = EXCLUDED.avg_intensity,
    avg_mood_score = EXCLUDED.avg_mood_score,
    week_count = EXCLUDED.week_count,
    emotions_breakdown = EXCLUDED.emotions_breakdown,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to calculate yearly mood summary
CREATE OR REPLACE FUNCTION calculate_yearly_mood_summary(
  p_user_id UUID,
  p_year INTEGER
)
RETURNS VOID AS $$
DECLARE
  v_dominant_emotion TEXT;
  v_avg_intensity DECIMAL(3,1);
  v_avg_mood_score INTEGER;
  v_month_count INTEGER;
  v_emotions_breakdown JSONB;
BEGIN
  -- Get stats from monthly summaries for the year
  SELECT 
    COUNT(*),
    AVG(avg_intensity)::DECIMAL(3,1),
    ROUND(AVG(avg_mood_score))::INTEGER
  INTO v_month_count, v_avg_intensity, v_avg_mood_score
  FROM public.monthly_mood_summary
  WHERE user_id = p_user_id 
    AND year = p_year;

  -- Get dominant emotion
  SELECT dominant_emotion INTO v_dominant_emotion
  FROM public.monthly_mood_summary
  WHERE user_id = p_user_id 
    AND year = p_year
  GROUP BY dominant_emotion
  ORDER BY COUNT(*) DESC
  LIMIT 1;

  -- Aggregate emotions breakdown
  SELECT jsonb_object_agg(emotion, total) INTO v_emotions_breakdown
  FROM (
    SELECT key as emotion, SUM(value::int) as total
    FROM public.monthly_mood_summary,
    jsonb_each_text(emotions_breakdown)
    WHERE user_id = p_user_id 
      AND year = p_year
    GROUP BY key
  ) sub;

  -- Upsert yearly summary
  INSERT INTO public.yearly_mood_summary (
    user_id, year, dominant_emotion, avg_intensity,
    avg_mood_score, month_count, emotions_breakdown
  )
  VALUES (
    p_user_id, p_year, v_dominant_emotion, v_avg_intensity,
    v_avg_mood_score, v_month_count, COALESCE(v_emotions_breakdown, '{}')
  )
  ON CONFLICT (user_id, year) 
  DO UPDATE SET
    dominant_emotion = EXCLUDED.dominant_emotion,
    avg_intensity = EXCLUDED.avg_intensity,
    avg_mood_score = EXCLUDED.avg_mood_score,
    month_count = EXCLUDED.month_count,
    emotions_breakdown = EXCLUDED.emotions_breakdown,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get Monday of a given week
CREATE OR REPLACE FUNCTION get_week_start(p_date DATE)
RETURNS DATE AS $$
BEGIN
  RETURN p_date - EXTRACT(DOW FROM p_date)::INTEGER + 1;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Sample data for study groups (optional, for demo purposes)
-- Uncomment to insert sample data
/*
INSERT INTO public.study_groups (name, major, description, location, next_meeting_time)
VALUES 
  ('IT Study Group', 'Information Technology', 'Weekly study sessions for IT majors', 'Library, Room 204', NOW() + INTERVAL '2 days'),
  ('Nursing Study Group', 'Nursing', 'Study group for nursing students', 'Health Sciences Building', NOW() + INTERVAL '3 days'),
  ('Criminal Justice Study Group', 'Criminal Justice', 'CJ majors study together', 'Student Center, Room 301', NOW() + INTERVAL '1 day'),
  ('Business Admin Study Group', 'Business Administration', 'Business students unite!', 'Coles College Building', NOW() + INTERVAL '4 days'),
  ('Psychology Study Group', 'Psychology', 'Psych majors study sessions', 'Social Sciences Building', NOW() + INTERVAL '5 days');
*/

-- =============================================================================
-- RESIDENCE LIFE PIVOT
-- Mirrors migrations/0002_residence_pivot.sql for fresh installs. Enums and the
-- residence-life columns on users/study_groups/group_members are defined above;
-- this section adds the new tables, relationships, functions and RLS.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Residence halls (first-class)
-- ---------------------------------------------------------------------------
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

-- Wire up the FK constraints for columns declared on users/study_groups above.
DO $$ BEGIN
  ALTER TABLE public.users
    ADD CONSTRAINT users_residence_hall_id_fkey
    FOREIGN KEY (residence_hall_id) REFERENCES public.residence_halls(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.study_groups
    ADD CONSTRAINT study_groups_residence_hall_id_fkey
    FOREIGN KEY (residence_hall_id) REFERENCES public.residence_halls(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_users_residence_hall_id ON public.users(residence_hall_id);
CREATE INDEX IF NOT EXISTS idx_study_groups_type ON public.study_groups(group_type);
CREATE INDEX IF NOT EXISTS idx_study_groups_residence_hall ON public.study_groups(residence_hall_id);

-- ---------------------------------------------------------------------------
-- RA assignments & invite codes
-- ---------------------------------------------------------------------------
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

  SELECT * INTO v_invite FROM public.ra_invite_codes WHERE code = p_code FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;
  IF v_invite.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'Invite code already used';
  END IF;
  IF v_invite.expires_at IS NOT NULL AND v_invite.expires_at < NOW() THEN
    RAISE EXCEPTION 'Invite code expired';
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

  RETURN v_user;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- RA referral codes: generation + resident linking
-- ---------------------------------------------------------------------------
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

-- Residents enter an RA's referral code to link to that specific RA.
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
-- Campus places & resources
-- ---------------------------------------------------------------------------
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

-- class_schedules location FK: added here (after campus_places exists) so a
-- class can optionally link to a campus place. Idempotent.
DO $$ BEGIN
  ALTER TABLE public.class_schedules
    ADD CONSTRAINT class_schedules_place_id_fkey
    FOREIGN KEY (place_id) REFERENCES public.campus_places(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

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

INSERT INTO public.campus_places (school, campus, name, category, description, address, latitude, longitude, phone, hours) VALUES
  ('Kennesaw State University', 'Kennesaw', 'Counseling Center', 'health', 'Free and confidential counseling services for all students.', 'Student Center, Room 201', 34.038200, -84.581400, '(470) 578-6600', 'Mon-Fri: 8am - 5pm'),
  ('Kennesaw State University', 'Kennesaw', 'Health Services', 'health', 'Primary care, immunizations, and health education.', 'Health Building, 1st Floor', 34.037900, -84.580900, '(470) 578-6644', 'Mon-Fri: 9am - 6pm'),
  ('Kennesaw State University', 'Kennesaw', 'Recreation Center', 'recreation', 'Fitness facilities, group classes, and wellness programs.', 'Sports Complex', 34.036500, -84.583500, '(470) 578-6225', '6am - 10pm Daily'),
  ('Kennesaw State University', 'Kennesaw', 'Meditation Room', 'recreation', 'A quiet space for meditation and reflection.', 'Library, Floor 3', 34.038700, -84.581900, NULL, 'Open 24/7'),
  ('Kennesaw State University', 'Kennesaw', 'Campus Police (Non-Emergency)', 'safety', 'For non-emergency assistance and escort services.', 'Public Safety Building', 34.039200, -84.579500, '(470) 578-6206', '24/7')
ON CONFLICT DO NOTHING;

-- Additional Kennesaw campus places (chosen from the official KSU campus map).
-- NOTE: latitude/longitude are best-effort approximations and should be
-- fine-tuned (in-app via the RA/admin pin editor or by editing these values).
INSERT INTO public.campus_places (school, campus, name, category, description, address, latitude, longitude, phone, hours) VALUES
  ('Kennesaw State University', 'Kennesaw', 'Sturgis Library', 'library', 'Main campus library with study spaces and research support.', 'Sturgis Library', 34.038700, -84.582800, '(470) 578-6202', 'Mon-Thu: 7:30am - 1am'),
  ('Kennesaw State University', 'Kennesaw', 'Carmichael Student Center', 'other', 'Student hub with dining, lounges, and student services.', 'Carmichael Student Center', 34.038300, -84.583600, NULL, 'Mon-Fri: 7am - 11pm'),
  ('Kennesaw State University', 'Kennesaw', 'The Commons', 'dining', 'All-you-care-to-eat dining hall.', 'The Commons', 34.035700, -84.580600, NULL, '7am - 9pm Daily'),
  ('Kennesaw State University', 'Kennesaw', 'University Village', 'residence', 'On-campus residence community.', 'University Village', 34.035000, -84.584000, NULL, NULL)
ON CONFLICT DO NOTHING;

-- Marietta campus places (chosen from the official KSU Marietta campus map).
-- NOTE: latitude/longitude are best-effort approximations and should be
-- fine-tuned (in-app via the RA/admin pin editor or by editing these values).
INSERT INTO public.campus_places (school, campus, name, category, description, address, latitude, longitude, phone, hours) VALUES
  ('Kennesaw State University', 'Marietta', 'Counseling Center (Marietta)', 'health', 'Free and confidential counseling services for Marietta students.', 'Joe Mack Wilson Student Center', 33.940150, -84.522150, '(470) 578-6600', 'Mon-Fri: 8am - 5pm'),
  ('Kennesaw State University', 'Marietta', 'Health Clinic (Marietta)', 'health', 'Primary care and health services on the Marietta campus.', 'Health Clinic, Marietta', 33.937600, -84.520600, '(470) 578-6644', 'Mon-Fri: 9am - 5pm'),
  ('Kennesaw State University', 'Marietta', 'Recreation and Wellness Center', 'recreation', 'Fitness facilities, group classes, and wellness programs.', 'Recreation and Wellness Center', 33.937200, -84.523800, '(470) 578-6225', '6am - 11pm'),
  ('Kennesaw State University', 'Marietta', 'Lawrence V. Johnson Library', 'library', 'Marietta campus library with study and research spaces.', 'Lawrence V. Johnson Library', 33.938950, -84.521000, '(470) 578-6202', 'Mon-Thu: 7:30am - 1am'),
  ('Kennesaw State University', 'Marietta', 'Joe Mack Wilson Student Center', 'other', 'Student hub with services, lounges, and meeting spaces.', 'Joe Mack Wilson Student Center', 33.940150, -84.522150, NULL, 'Mon-Fri: 7am - 11pm'),
  ('Kennesaw State University', 'Marietta', 'Stingers Dining Hall', 'dining', 'Campus dining hall on the Marietta campus.', 'Stingers Dining Hall', 33.940100, -84.520800, NULL, '7am - 9pm Daily'),
  ('Kennesaw State University', 'Marietta', 'Campus Police (Marietta)', 'safety', 'Non-emergency assistance and escort services.', 'Public Safety, Marietta', 33.938200, -84.519500, '(470) 578-6206', '24/7'),
  ('Kennesaw State University', 'Marietta', 'Engineering Technology Center', 'academic', 'Engineering and technology classrooms and labs.', 'Engineering Technology Center (Q)', 33.938600, -84.522500, NULL, NULL),
  ('Kennesaw State University', 'Marietta', 'Hornet Village', 'residence', 'On-campus residence community.', 'Hornet Village', 33.937000, -84.520500, NULL, NULL)
ON CONFLICT DO NOTHING;

INSERT INTO public.campus_resources (school, campus, title, category, description, phone, is_emergency) VALUES
  ('Kennesaw State University', 'Kennesaw', 'Counseling Center', 'mental_health', 'Free and confidential counseling services for all students.', '(470) 578-6600', false),
  ('Kennesaw State University', 'Kennesaw', 'Health Services', 'medical', 'Primary care, immunizations, and health education.', '(470) 578-6644', false),
  ('Kennesaw State University', 'Kennesaw', 'Campus Police (Emergency)', 'safety', 'Emergency assistance on campus.', '(470) 578-6666', true),
  ('Kennesaw State University', 'Kennesaw', 'Campus Police (Non-Emergency)', 'safety', 'Non-emergency assistance and escort services.', '(470) 578-6206', false),
  ('Kennesaw State University', 'Kennesaw', 'Emergency Services', 'safety', 'Call 911 for any life-threatening emergency.', '911', true)
ON CONFLICT DO NOTHING;

-- Marietta campus support resources (mirror of the Kennesaw resource set).
INSERT INTO public.campus_resources (school, campus, title, category, description, phone, is_emergency) VALUES
  ('Kennesaw State University', 'Marietta', 'Counseling Center (Marietta)', 'mental_health', 'Free and confidential counseling services for Marietta students.', '(470) 578-6600', false),
  ('Kennesaw State University', 'Marietta', 'Health Clinic (Marietta)', 'medical', 'Primary care and health services on the Marietta campus.', '(470) 578-6644', false),
  ('Kennesaw State University', 'Marietta', 'Campus Police (Emergency)', 'safety', 'Emergency assistance on the Marietta campus.', '(470) 578-6666', true),
  ('Kennesaw State University', 'Marietta', 'Campus Police (Non-Emergency)', 'safety', 'Non-emergency assistance and escort services.', '(470) 578-6206', false),
  ('Kennesaw State University', 'Marietta', 'Emergency Services', 'safety', 'Call 911 for any life-threatening emergency.', '911', true)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- Events & RSVPs (map-pinned)
-- ---------------------------------------------------------------------------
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

-- Reconcile columns on pre-existing events tables (CREATE TABLE IF NOT EXISTS
-- above is skipped when the table already exists, so new columns must be added
-- explicitly here to keep older databases in sync).
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS image_url TEXT;

CREATE INDEX IF NOT EXISTS idx_events_starts_at ON public.events(starts_at);
CREATE INDEX IF NOT EXISTS idx_events_group_id ON public.events(group_id);
CREATE INDEX IF NOT EXISTS idx_events_target_hall ON public.events(target_residence_hall_id);

-- Storage bucket for event poster images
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

-- ---------------------------------------------------------------------------
-- Monitor / keep-in-touch (RA layer)
-- ---------------------------------------------------------------------------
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
    NEW.user_id, v_ra_id, 'low_mood', v_severity,
    'Auto-flagged: low mood intensity (' || NEW.intensity || ') for ' || NEW.primary_emotion
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_mood_log_low_mood ON public.mood_logs;
CREATE TRIGGER on_mood_log_low_mood
  AFTER INSERT ON public.mood_logs
  FOR EACH ROW EXECUTE FUNCTION public.handle_low_mood_flag();

-- ---------------------------------------------------------------------------
-- Push tokens (referenced by services/notifications.ts)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_push_tokens (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  push_token TEXT NOT NULL,
  platform TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- updated_at triggers for new mutable tables
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- RLS helpers
-- ---------------------------------------------------------------------------
-- Link-based: an RA sees a resident only when that resident linked to them via
-- the RA's referral code (assigned_ra_id). Admins are covered by is_admin().
CREATE OR REPLACE FUNCTION public.is_ra_for_resident(p_resident UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users res
    WHERE res.id = p_resident
      AND res.assigned_ra_id = auth.uid()
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER;

-- ---------------------------------------------------------------------------
-- RLS for new tables + tightened RA scoping
-- ---------------------------------------------------------------------------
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

DROP POLICY IF EXISTS "Anyone can view residence halls" ON public.residence_halls;
CREATE POLICY "Anyone can view residence halls" ON public.residence_halls
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins and RAs manage residence halls" ON public.residence_halls;
CREATE POLICY "Admins and RAs manage residence halls" ON public.residence_halls
  FOR ALL USING (is_admin_or_ra());

DROP POLICY IF EXISTS "RA can view own assignments" ON public.ra_assignments;
CREATE POLICY "RA can view own assignments" ON public.ra_assignments
  FOR SELECT USING (auth.uid() = ra_id OR is_admin());

DROP POLICY IF EXISTS "Admins manage assignments" ON public.ra_assignments;
CREATE POLICY "Admins manage assignments" ON public.ra_assignments
  FOR ALL USING (is_admin());

DROP POLICY IF EXISTS "Admins manage invite codes" ON public.ra_invite_codes;
CREATE POLICY "Admins manage invite codes" ON public.ra_invite_codes
  FOR ALL USING (is_admin());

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

DROP POLICY IF EXISTS "Users can view relevant events" ON public.events;
CREATE POLICY "Users can view relevant events" ON public.events
  FOR SELECT USING (
    target_audience = 'all'
    OR created_by = auth.uid()
    OR (target_audience = 'campus' AND target_campus = (SELECT campus FROM public.users WHERE id = auth.uid()))
    OR (target_audience = 'residence_hall' AND target_residence_hall_id = (SELECT residence_hall_id FROM public.users WHERE id = auth.uid()))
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

DROP POLICY IF EXISTS "Anyone can view event rsvps" ON public.event_rsvps;
CREATE POLICY "Anyone can view event rsvps" ON public.event_rsvps
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users manage own rsvps" ON public.event_rsvps;
CREATE POLICY "Users manage own rsvps" ON public.event_rsvps
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Residents view own flags" ON public.resident_flags;
CREATE POLICY "Residents view own flags" ON public.resident_flags
  FOR SELECT USING (auth.uid() = resident_id OR is_admin() OR is_ra_for_resident(resident_id));

DROP POLICY IF EXISTS "Staff create flags" ON public.resident_flags;
CREATE POLICY "Staff create flags" ON public.resident_flags
  FOR INSERT WITH CHECK (auth.uid() = resident_id OR is_admin() OR is_ra_for_resident(resident_id));

DROP POLICY IF EXISTS "Staff update flags" ON public.resident_flags;
CREATE POLICY "Staff update flags" ON public.resident_flags
  FOR UPDATE USING (is_admin() OR is_ra_for_resident(resident_id));

DROP POLICY IF EXISTS "RAs view notes for their residents" ON public.ra_notes;
CREATE POLICY "RAs view notes for their residents" ON public.ra_notes
  FOR SELECT USING (auth.uid() = ra_id OR is_admin());

DROP POLICY IF EXISTS "RAs create notes for their residents" ON public.ra_notes;
CREATE POLICY "RAs create notes for their residents" ON public.ra_notes
  FOR INSERT WITH CHECK (auth.uid() = ra_id AND (is_admin() OR is_ra_for_resident(resident_id)));

DROP POLICY IF EXISTS "RAs manage own notes" ON public.ra_notes;
CREATE POLICY "RAs manage own notes" ON public.ra_notes
  FOR UPDATE USING (auth.uid() = ra_id);

DROP POLICY IF EXISTS "RAs delete own notes" ON public.ra_notes;
CREATE POLICY "RAs delete own notes" ON public.ra_notes
  FOR DELETE USING (auth.uid() = ra_id OR is_admin());

DROP POLICY IF EXISTS "Users manage own push tokens" ON public.user_push_tokens;
CREATE POLICY "Users manage own push tokens" ON public.user_push_tokens
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Tighten existing RA visibility so RAs only see their residents (admins keep all).
DROP POLICY IF EXISTS "Admins can view all users" ON public.users;
DROP POLICY IF EXISTS "Admins and RAs can view residents" ON public.users;
CREATE POLICY "Admins and RAs can view residents" ON public.users
  FOR SELECT USING (is_admin() OR is_ra_for_resident(id));

DROP POLICY IF EXISTS "Admins can view all mood logs" ON public.mood_logs;
DROP POLICY IF EXISTS "Admins and RAs can view residents mood logs" ON public.mood_logs;
CREATE POLICY "Admins and RAs can view residents mood logs" ON public.mood_logs
  FOR SELECT USING (is_admin() OR is_ra_for_resident(user_id));

DROP POLICY IF EXISTS "Admins can view all wellness metrics" ON public.wellness_metrics;
DROP POLICY IF EXISTS "Admins and RAs can view residents wellness metrics" ON public.wellness_metrics;
CREATE POLICY "Admins and RAs can view residents wellness metrics" ON public.wellness_metrics
  FOR SELECT USING (is_admin() OR is_ra_for_resident(user_id));

DROP POLICY IF EXISTS "Admins can view all daily summaries" ON public.daily_mood_summary;
DROP POLICY IF EXISTS "Admins and RAs can view residents daily summaries" ON public.daily_mood_summary;
CREATE POLICY "Admins and RAs can view residents daily summaries" ON public.daily_mood_summary
  FOR SELECT USING (is_admin() OR is_ra_for_resident(user_id));

DROP POLICY IF EXISTS "Admins can view all weekly summaries" ON public.weekly_mood_summary;
DROP POLICY IF EXISTS "Admins and RAs can view residents weekly summaries" ON public.weekly_mood_summary;
CREATE POLICY "Admins and RAs can view residents weekly summaries" ON public.weekly_mood_summary
  FOR SELECT USING (is_admin() OR is_ra_for_resident(user_id));

DROP POLICY IF EXISTS "Admins can view all monthly summaries" ON public.monthly_mood_summary;
DROP POLICY IF EXISTS "Admins and RAs can view residents monthly summaries" ON public.monthly_mood_summary;
CREATE POLICY "Admins and RAs can view residents monthly summaries" ON public.monthly_mood_summary
  FOR SELECT USING (is_admin() OR is_ra_for_resident(user_id));

DROP POLICY IF EXISTS "Admins can view all yearly summaries" ON public.yearly_mood_summary;
DROP POLICY IF EXISTS "Admins and RAs can view residents yearly summaries" ON public.yearly_mood_summary;
CREATE POLICY "Admins and RAs can view residents yearly summaries" ON public.yearly_mood_summary
  FOR SELECT USING (is_admin() OR is_ra_for_resident(user_id));

-- =============================================================================
-- Staff field tools (duty/rounds/maintenance/recognition) -- see migration 0006
-- =============================================================================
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

DROP TRIGGER IF EXISTS update_duty_shifts_updated_at ON public.duty_shifts;
CREATE TRIGGER update_duty_shifts_updated_at
  BEFORE UPDATE ON public.duty_shifts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_maintenance_requests_updated_at ON public.maintenance_requests;
CREATE TRIGGER update_maintenance_requests_updated_at
  BEFORE UPDATE ON public.maintenance_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE public.duty_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rounds_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recognitions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manage own duty shifts" ON public.duty_shifts;
CREATE POLICY "Staff manage own duty shifts" ON public.duty_shifts
  FOR ALL USING (auth.uid() = staff_id) WITH CHECK (auth.uid() = staff_id AND is_admin_or_ra());
DROP POLICY IF EXISTS "Supervisors view duty shifts" ON public.duty_shifts;
CREATE POLICY "Supervisors view duty shifts" ON public.duty_shifts
  FOR SELECT USING (auth.uid() = staff_id OR is_supervisor());

DROP POLICY IF EXISTS "Staff manage own rounds" ON public.rounds_log;
CREATE POLICY "Staff manage own rounds" ON public.rounds_log
  FOR ALL USING (auth.uid() = staff_id) WITH CHECK (auth.uid() = staff_id AND is_admin_or_ra());
DROP POLICY IF EXISTS "Supervisors view rounds" ON public.rounds_log;
CREATE POLICY "Supervisors view rounds" ON public.rounds_log
  FOR SELECT USING (auth.uid() = staff_id OR is_supervisor());

DROP POLICY IF EXISTS "Staff view maintenance" ON public.maintenance_requests;
CREATE POLICY "Staff view maintenance" ON public.maintenance_requests
  FOR SELECT USING (auth.uid() = reported_by OR is_admin_or_ra());
DROP POLICY IF EXISTS "Staff create maintenance" ON public.maintenance_requests;
CREATE POLICY "Staff create maintenance" ON public.maintenance_requests
  FOR INSERT WITH CHECK (auth.uid() = reported_by AND is_admin_or_ra());
DROP POLICY IF EXISTS "Staff update maintenance" ON public.maintenance_requests;
CREATE POLICY "Staff update maintenance" ON public.maintenance_requests
  FOR UPDATE USING (is_admin_or_ra());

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
