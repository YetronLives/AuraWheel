-- =============================================================================
-- Campaura - Baseline schema (Migration 0001)
-- -----------------------------------------------------------------------------
-- The original schema the project started from, before the residence-life
-- pivot. Fresh databases apply 0001 onward in order; existing databases that
-- were set up by hand have 0001-0006 recorded via `supabase migration repair`.
-- Do not edit: add a new migration instead.
-- =============================================================================


-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enum types
CREATE TYPE user_role AS ENUM ('student', 'admin', 'ra');
CREATE TYPE campus_type AS ENUM ('Kennesaw', 'Marietta');
CREATE TYPE target_audience_type AS ENUM ('all', 'campus', 'residence_hall');

-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role user_role DEFAULT 'student',
  school TEXT DEFAULT '',
  campus campus_type,
  residence_hall TEXT,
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
  created_at TIMESTAMPTZ DEFAULT NOW()
);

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
  major TEXT NOT NULL,
  description TEXT,
  location TEXT NOT NULL,
  next_meeting_time TIMESTAMPTZ,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group members table
CREATE TABLE IF NOT EXISTS public.group_members (
  group_id UUID REFERENCES public.study_groups(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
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
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_study_groups_updated_at
  BEFORE UPDATE ON public.study_groups
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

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
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);

-- Allow users to insert their own profile (service role or matching auth.uid)
CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Allow service role to insert (for trigger)
CREATE POLICY "Service role can insert users" ON public.users
  FOR INSERT WITH CHECK (true);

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
CREATE POLICY "Users can manage own preferences" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id);

-- Class schedules policies
CREATE POLICY "Users can manage own schedules" ON public.class_schedules
  FOR ALL USING (auth.uid() = user_id);

-- Mood logs policies
CREATE POLICY "Users can manage own mood logs" ON public.mood_logs
  FOR ALL USING (auth.uid() = user_id);

-- Admins can view anonymized mood data for analytics
CREATE POLICY "Admins can view all mood logs" ON public.mood_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

-- Wellness metrics policies
CREATE POLICY "Users can manage own wellness metrics" ON public.wellness_metrics
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all wellness metrics" ON public.wellness_metrics
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

-- Study groups policies
CREATE POLICY "Anyone can view study groups" ON public.study_groups
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create groups" ON public.study_groups
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Group creators and admins can update groups" ON public.study_groups
  FOR UPDATE USING (
    auth.uid() = created_by OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

CREATE POLICY "Group creators and admins can delete groups" ON public.study_groups
  FOR DELETE USING (
    auth.uid() = created_by OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

-- Group members policies
CREATE POLICY "Anyone can view group members" ON public.group_members
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can join groups" ON public.group_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave groups" ON public.group_members
  FOR DELETE USING (auth.uid() = user_id);

-- Group chats policies
CREATE POLICY "Group members can view chats" ON public.group_chats
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.group_members WHERE group_id = group_chats.group_id AND user_id = auth.uid())
  );

CREATE POLICY "Group members can send messages" ON public.group_chats
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (SELECT 1 FROM public.group_members WHERE group_id = group_chats.group_id AND user_id = auth.uid())
  );

-- Announcements policies
CREATE POLICY "Users can view relevant announcements" ON public.announcements
  FOR SELECT USING (
    target_audience = 'all' OR
    (target_audience = 'campus' AND target_campus = (SELECT campus FROM public.users WHERE id = auth.uid())) OR
    (target_audience = 'residence_hall' AND target_residence_hall = (SELECT residence_hall FROM public.users WHERE id = auth.uid()))
  );

CREATE POLICY "Admins can manage announcements" ON public.announcements
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

-- AI chat sessions policies
CREATE POLICY "Users can manage own chat sessions" ON public.ai_chat_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Function to get member count for groups
CREATE OR REPLACE FUNCTION get_group_member_count(group_uuid UUID)
RETURNS INTEGER AS $$
  SELECT COUNT(*)::INTEGER FROM public.group_members WHERE group_id = group_uuid;
$$ LANGUAGE SQL STABLE;

-- Function to check if user is admin or RA
CREATE OR REPLACE FUNCTION is_admin_or_ra()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra')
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

CREATE POLICY "Users can manage own tasks" ON public.tasks
  FOR ALL USING (auth.uid() = user_id);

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

CREATE POLICY "Users can manage own daily summary" ON public.daily_mood_summary
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all daily summaries" ON public.daily_mood_summary
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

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

CREATE POLICY "Users can manage own weekly summary" ON public.weekly_mood_summary
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all weekly summaries" ON public.weekly_mood_summary
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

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

CREATE POLICY "Users can manage own monthly summary" ON public.monthly_mood_summary
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all monthly summaries" ON public.monthly_mood_summary
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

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

CREATE POLICY "Users can manage own yearly summary" ON public.yearly_mood_summary
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all yearly summaries" ON public.yearly_mood_summary
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('admin', 'ra'))
  );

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
