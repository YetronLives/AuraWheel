// Screen Types
export type Screen =
  | 'signup'
  | 'login'
  | 'welcome'
  | 'school-selection'
  | 'resident-verification'
  | 'mood-preferences'
  | 'goals'
  | 'privacy'
  | 'class-schedule-setup'
  | 'home'
  | 'emotion-wheel'
  | 'ai-chat'
  | 'insights'
  | 'resources'
  | 'campus-map'
  | 'unwind'
  | 'profile'
  | 'breathing-activity'
  | 'soothing-colors'
  | 'study-buddies'
  | 'focus-sort'
  | 'mindful-taps'
  | 'group-chat'
  | 'request-group'
  // Admin screens
  | 'admin-dashboard'
  | 'admin-analytics'
  | 'admin-groups'
  | 'admin-announcements'
  | 'admin-insights';

// User Types
export type UserRole = 'student' | 'admin' | 'ra' | 'ca' | 'cc';

export type Campus = 'Kennesaw' | 'Marietta';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  school: string;
  campus?: Campus;
  residence_hall?: string;
  residence_hall_id?: string;
  floor?: number;
  room_number?: string;
  assigned_ra_id?: string;
  ra_referral_code?: string;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  user_id: string;
  logging_frequency: string;
  reminder_time: string;
  second_reminder_time?: string;
  gentle_reminders: boolean;
  ai_insights: boolean;
  anonymized_analysis: boolean;
  dark_mode: boolean;
  goals: string[];
}

export interface ClassSchedule {
  id: string;
  user_id: string;
  name: string;
  days: string[];
  start_time: string;
  end_time: string;
  place_id?: string;
  location_text?: string;
  color?: string;
  semester?: string;
}

// Task Types (Focus Sort)
export interface Task {
  id: string;
  user_id?: string;
  text: string;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  created_at?: string;
  updated_at?: string;
}

// Mood & Wellness Types
export interface MoodLog {
  id: string;
  user_id: string;
  primary_emotion: string;
  secondary_emotion: string;
  intensity: number;
  notes?: string;
  logged_at: string;
  created_at: string;
}

export interface WellnessMetrics {
  id: string;
  user_id: string;
  mood_score: number;
  sleep_score: number;
  social_score: number;
  energy_score: number;
  focus_score: number;
  stress_score: number;
  balance_score: number;
  recorded_at: string;
  created_at: string;
}

// Mood Summary Types
export interface DailyMoodSummary {
  id: string;
  user_id: string;
  summary_date: string;
  dominant_emotion: string | null;
  avg_intensity: number | null;
  entry_count: number;
  mood_score: number | null;
  emotions_breakdown: Record<string, number>;
  created_at?: string;
  updated_at?: string;
}

export interface WeeklyMoodSummary {
  id: string;
  user_id: string;
  week_start: string;
  week_number: number;
  year: number;
  dominant_emotion: string | null;
  avg_intensity: number | null;
  avg_mood_score: number | null;
  day_count: number;
  emotions_breakdown: Record<string, number>;
  created_at?: string;
  updated_at?: string;
}

export interface MonthlyMoodSummary {
  id: string;
  user_id: string;
  month: number;
  year: number;
  dominant_emotion: string | null;
  avg_intensity: number | null;
  avg_mood_score: number | null;
  week_count: number;
  emotions_breakdown: Record<string, number>;
  created_at?: string;
  updated_at?: string;
}

export interface YearlyMoodSummary {
  id: string;
  user_id: string;
  year: number;
  dominant_emotion: string | null;
  avg_intensity: number | null;
  avg_mood_score: number | null;
  month_count: number;
  emotions_breakdown: Record<string, number>;
  created_at?: string;
  updated_at?: string;
}

// Group Types
export type GroupType = 'residence' | 'interest' | 'study';

export type GroupMemberRole = 'owner' | 'moderator' | 'member';

export interface StudyGroup {
  id: string;
  name: string;
  major?: string;
  description?: string;
  location: string;
  next_meeting_time?: string;
  group_type: GroupType;
  residence_hall_id?: string;
  is_official: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  member_count?: number;
}

export interface GroupMember {
  group_id: string;
  user_id: string;
  role: GroupMemberRole;
  joined_at: string;
  user?: User;
}

export interface GroupChat {
  id: string;
  group_id: string;
  user_id: string;
  message: string;
  created_at: string;
  user?: User;
}

// Residence Life Types
export interface ResidenceHall {
  id: string;
  school: string;
  campus: Campus;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  total_floors?: number;
  created_at?: string;
}

export interface RAAssignment {
  id: string;
  ra_id: string;
  residence_hall_id: string;
  floor?: number;
  assigned_at: string;
}

export interface RAInviteCode {
  id: string;
  code: string;
  residence_hall_id?: string;
  floor?: number;
  role: UserRole;
  created_by?: string;
  used_by?: string;
  expires_at?: string;
  used_at?: string;
  created_at: string;
}

// Campus Places & Resources (map)
export type PlaceCategory =
  | 'dining'
  | 'academic'
  | 'library'
  | 'health'
  | 'safety'
  | 'recreation'
  | 'residence'
  | 'parking'
  | 'admin'
  | 'other';

export type ResourceCategory =
  | 'mental_health'
  | 'medical'
  | 'safety'
  | 'academic'
  | 'financial'
  | 'housing'
  | 'it'
  | 'dining'
  | 'transportation'
  | 'other';

export interface CampusPlace {
  id: string;
  school: string;
  campus?: Campus;
  name: string;
  category: PlaceCategory;
  description?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  hours?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CampusResource {
  id: string;
  school: string;
  campus?: Campus;
  title: string;
  category: ResourceCategory;
  description?: string;
  phone?: string;
  url?: string;
  email?: string;
  is_emergency: boolean;
  place_id?: string;
  created_at?: string;
  updated_at?: string;
}

// Events
export type RsvpStatus = 'going' | 'maybe' | 'declined';

export interface CampusEvent {
  id: string;
  group_id?: string;
  created_by?: string;
  title: string;
  description?: string;
  starts_at: string;
  ends_at?: string;
  place_id?: string;
  location_text?: string;
  latitude?: number;
  longitude?: number;
  capacity?: number;
  target_audience: TargetAudience;
  target_campus?: Campus;
  target_residence_hall_id?: string;
  image_url?: string;
  created_at: string;
  updated_at: string;
  rsvp_count?: number;
}

export interface EventRSVP {
  event_id: string;
  user_id: string;
  status: RsvpStatus;
  created_at: string;
  user?: User;
}

// RA monitor / keep-in-touch
export type FlagSource = 'low_mood' | 'self_report' | 'ra_observation';

export type FlagStatus = 'open' | 'acknowledged' | 'resolved';

export type FlagSeverity = 'low' | 'medium' | 'high';

export interface ResidentFlag {
  id: string;
  resident_id: string;
  ra_id?: string;
  source: FlagSource;
  severity: FlagSeverity;
  status: FlagStatus;
  note?: string;
  created_at: string;
  resolved_at?: string;
  resident?: User;
}

export interface RANote {
  id: string;
  resident_id: string;
  ra_id: string;
  note: string;
  created_at: string;
}

export interface UserPushToken {
  user_id: string;
  push_token: string;
  platform?: string;
  updated_at: string;
}

// Staff field tools (duty / rounds / maintenance / recognition)
export type DutyStatus = 'scheduled' | 'active' | 'completed' | 'missed';

export interface DutyShift {
  id: string;
  staff_id: string;
  residence_hall_id?: string;
  title?: string;
  scheduled_start?: string;
  scheduled_end?: string;
  started_at?: string;
  ended_at?: string;
  status: DutyStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export type RoundsStatus = 'ok' | 'concern';

export interface RoundsEntry {
  id: string;
  duty_shift_id?: string;
  staff_id: string;
  place_id?: string;
  location_text?: string;
  note?: string;
  status: RoundsStatus;
  created_at: string;
}

export type MaintenancePriority = 'low' | 'medium' | 'high' | 'urgent';

export type MaintenanceStatus = 'open' | 'in_progress' | 'resolved' | 'cancelled';

export interface MaintenanceRequest {
  id: string;
  reported_by: string;
  place_id?: string;
  residence_hall_id?: string;
  title: string;
  description?: string;
  location_text?: string;
  category?: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  resolved_at?: string;
  created_at: string;
  updated_at: string;
}

export type RecognitionCategory =
  | 'teamwork'
  | 'kindness'
  | 'leadership'
  | 'improvement'
  | 'shoutout';

export interface Recognition {
  id: string;
  from_user: string;
  to_user?: string;
  to_name?: string;
  message: string;
  category: RecognitionCategory;
  is_public: boolean;
  created_at: string;
  from?: User;
}

// Announcement Types
export type TargetAudience = 'all' | 'campus' | 'residence_hall' | 'floor' | 'group';

export interface Announcement {
  id: string;
  created_by: string;
  title: string;
  content: string;
  target_audience: TargetAudience;
  target_campus?: Campus;
  target_residence_hall?: string;
  created_at: string;
  updated_at: string;
  creator?: User;
}

// AI Chat Types
export interface AIMessage {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  buttons?: { label: string; action: string }[];
  timestamp: string;
}

export interface AIChatSession {
  id: string;
  user_id: string;
  messages: AIMessage[];
  created_at: string;
  updated_at: string;
}

// Emotion Types
export interface Emotion {
  name: string;
  colorLight: string;
  colorDark: string;
  secondary: string[];
}

// Navigation Types
export type RootStackParamList = {
  // Auth Stack
  SignUp: undefined;
  Login: undefined;
  Welcome: undefined;
  
  // Onboarding Stack
  SchoolSelection: { userName: string };
  ResidentVerification: undefined;
  MoodPreferences: undefined;
  Goals: undefined;
  Privacy: undefined;
  ClassScheduleSetup: undefined;
  
  // Main App Stack
  MainTabs: undefined;
  EmotionWheel: undefined;
  AIChat: undefined;
  Profile: undefined;
  CampusMap: undefined;
  BreathingActivity: undefined;
  SoothingColors: undefined;
  FocusSort: undefined;
  MindfulTaps: undefined;
  StudyBuddies: undefined;
  GroupChat: { groupId: string };
  RequestGroup: undefined;
  
  // Admin Stack
  AdminDashboard: undefined;
  AdminAnalytics: undefined;
  AdminGroups: undefined;
  AdminAnnouncements: undefined;
  AdminInsights: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Insights: undefined;
  Wheel: undefined;
  Resources: undefined;
  Unwind: undefined;
};
