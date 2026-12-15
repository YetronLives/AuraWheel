import type { Database, Tables } from './database';

export type { Database, Json, Tables, TablesInsert, TablesUpdate } from './database';

type Enums = Database['public']['Enums'];
type Functions = Database['public']['Functions'];

// Users and tenancy
export type UserRole = Enums['user_role'];
export type User = Tables<'users'>;
export type UserPreferences = Tables<'user_preferences'>;
export type School = Tables<'schools'>;
export type Campus = Tables<'campuses'>;
export type ResidenceHall = Tables<'residence_halls'>;
export type PublicProfile = Functions['get_profiles']['Returns'][number];

// Schedule and tasks
export type ClassSchedule = Tables<'class_schedules'>;
export type Task = Tables<'tasks'>;
export type TaskPriority = 'high' | 'medium' | 'low';

// Wellbeing
export type MoodLog = Tables<'mood_logs'>;
export type DailyMoodSummary = Tables<'daily_mood_summary'>;
export type WeeklyMoodSummary = Tables<'weekly_mood_summary'>;
export type MonthlyMoodSummary = Tables<'monthly_mood_summary'>;

// Groups and chat
export type GroupType = Enums['group_type'];
export type GroupMemberRole = Enums['group_member_role'];
export type GroupStatus = 'pending' | 'approved' | 'rejected';
export type StudyGroup = Tables<'study_groups'>;
export type GroupMember = Tables<'group_members'>;
export type GroupChatMessage = Tables<'group_chats'>;

// Campus map and resources
export type PlaceCategory = Enums['place_category'];
export type ResourceCategory = Enums['resource_category'];
export type CampusPlace = Tables<'campus_places'>;
export type CampusResource = Tables<'campus_resources'>;

// Community
export type TargetAudience = Enums['target_audience_type'];
export type Announcement = Tables<'announcements'>;
export type RsvpStatus = Enums['rsvp_status'];
export type CampusEvent = Tables<'events'>;
export type EventRSVP = Tables<'event_rsvps'>;

// Staff tools
export type FlagSource = Enums['flag_source'];
export type FlagStatus = Enums['flag_status'];
export type FlagSeverity = Enums['flag_severity'];
export type ResidentFlag = Tables<'resident_flags'>;
export type RANote = Tables<'ra_notes'>;
export type DutyStatus = Enums['duty_status'];
export type DutyShift = Tables<'duty_shifts'>;
export type RoundsStatus = Enums['rounds_status'];
export type RoundsEntry = Tables<'rounds_log'>;
export type MaintenancePriority = Enums['maintenance_priority'];
export type MaintenanceStatus = Enums['maintenance_status'];
export type MaintenanceRequest = Tables<'maintenance_requests'>;
export type RecognitionCategory = Enums['recognition_category'];
export type Recognition = Tables<'recognitions'>;

// AI assistant
export interface AIMessage {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  buttons?: { label: string; action: string }[];
  timestamp: string;
}

// Emotion wheel
export interface Emotion {
  name: string;
  colorLight: string;
  colorDark: string;
  secondary: string[];
}
