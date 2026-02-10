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
export type UserRole = 'student' | 'admin' | 'ra';

export type Campus = 'Kennesaw' | 'Marietta';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  school: string;
  campus?: Campus;
  residence_hall?: string;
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
export interface StudyGroup {
  id: string;
  name: string;
  major: string;
  description?: string;
  location: string;
  next_meeting_time?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  member_count?: number;
}

export interface GroupMember {
  group_id: string;
  user_id: string;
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

// Announcement Types
export type TargetAudience = 'all' | 'campus' | 'residence_hall';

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
