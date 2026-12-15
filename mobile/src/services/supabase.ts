import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Expo inlines EXPO_PUBLIC_* at build time, so these must be referenced literally.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    'Missing Supabase configuration. Copy mobile/.env.example to mobile/.env, fill in ' +
      'EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then restart Expo with -c.'
  );
}

export const SUPABASE_URL: string = url;
export const SUPABASE_ANON_KEY: string = anonKey;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Database types for Supabase
export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          name: string;
          role: 'student' | 'admin' | 'ra' | 'ca' | 'cc';
          school: string;
          campus: 'Kennesaw' | 'Marietta' | null;
          residence_hall: string | null;
          residence_hall_id: string | null;
          floor: number | null;
          room_number: string | null;
          assigned_ra_id: string | null;
          ra_referral_code: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['users']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      user_preferences: {
        Row: {
          user_id: string;
          logging_frequency: string;
          reminder_time: string;
          second_reminder_time: string | null;
          gentle_reminders: boolean;
          ai_insights: boolean;
          anonymized_analysis: boolean;
          dark_mode: boolean;
          goals: string[];
        };
        Insert: Database['public']['Tables']['user_preferences']['Row'];
        Update: Partial<Database['public']['Tables']['user_preferences']['Insert']>;
      };
      class_schedules: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          days: string[];
          start_time: string;
          end_time: string;
          place_id: string | null;
          location_text: string | null;
          color: string | null;
          semester: string | null;
        };
        Insert: Omit<Database['public']['Tables']['class_schedules']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['class_schedules']['Insert']>;
      };
      mood_logs: {
        Row: {
          id: string;
          user_id: string;
          primary_emotion: string;
          secondary_emotion: string;
          intensity: number;
          notes: string | null;
          logged_at: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['mood_logs']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['mood_logs']['Insert']>;
      };
      wellness_metrics: {
        Row: {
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
        };
        Insert: Omit<Database['public']['Tables']['wellness_metrics']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['wellness_metrics']['Insert']>;
      };
      study_groups: {
        Row: {
          id: string;
          name: string;
          major: string | null;
          description: string | null;
          location: string;
          next_meeting_time: string | null;
          group_type: 'residence' | 'interest' | 'study';
          residence_hall_id: string | null;
          is_official: boolean;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['study_groups']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['study_groups']['Insert']>;
      };
      group_members: {
        Row: {
          group_id: string;
          user_id: string;
          role: 'owner' | 'moderator' | 'member';
          joined_at: string;
        };
        Insert: Omit<Database['public']['Tables']['group_members']['Row'], 'joined_at'>;
        Update: Partial<Database['public']['Tables']['group_members']['Insert']>;
      };
      group_chats: {
        Row: {
          id: string;
          group_id: string;
          user_id: string;
          message: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['group_chats']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['group_chats']['Insert']>;
      };
      announcements: {
        Row: {
          id: string;
          created_by: string;
          title: string;
          content: string;
          target_audience: 'all' | 'campus' | 'residence_hall' | 'floor' | 'group';
          target_campus: string | null;
          target_residence_hall: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['announcements']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['announcements']['Insert']>;
      };
      ai_chat_sessions: {
        Row: {
          id: string;
          user_id: string;
          messages: any[];
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['ai_chat_sessions']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['ai_chat_sessions']['Insert']>;
      };
      residence_halls: {
        Row: {
          id: string;
          school: string;
          campus: 'Kennesaw' | 'Marietta';
          name: string;
          address: string | null;
          latitude: number | null;
          longitude: number | null;
          total_floors: number | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['residence_halls']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['residence_halls']['Insert']>;
      };
      ra_assignments: {
        Row: {
          id: string;
          ra_id: string;
          residence_hall_id: string;
          floor: number | null;
          assigned_at: string;
        };
        Insert: Omit<Database['public']['Tables']['ra_assignments']['Row'], 'id' | 'assigned_at'>;
        Update: Partial<Database['public']['Tables']['ra_assignments']['Insert']>;
      };
      ra_invite_codes: {
        Row: {
          id: string;
          code: string;
          residence_hall_id: string | null;
          floor: number | null;
          role: 'student' | 'admin' | 'ra' | 'ca' | 'cc';
          created_by: string | null;
          used_by: string | null;
          expires_at: string | null;
          used_at: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['ra_invite_codes']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['ra_invite_codes']['Insert']>;
      };
      campus_places: {
        Row: {
          id: string;
          school: string;
          campus: 'Kennesaw' | 'Marietta' | null;
          name: string;
          category: 'dining' | 'academic' | 'library' | 'health' | 'safety' | 'recreation' | 'residence' | 'parking' | 'admin' | 'other';
          description: string | null;
          address: string | null;
          latitude: number | null;
          longitude: number | null;
          phone: string | null;
          hours: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['campus_places']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['campus_places']['Insert']>;
      };
      campus_resources: {
        Row: {
          id: string;
          school: string;
          campus: 'Kennesaw' | 'Marietta' | null;
          title: string;
          category: 'mental_health' | 'medical' | 'safety' | 'academic' | 'financial' | 'housing' | 'it' | 'dining' | 'transportation' | 'other';
          description: string | null;
          phone: string | null;
          url: string | null;
          email: string | null;
          is_emergency: boolean;
          place_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['campus_resources']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['campus_resources']['Insert']>;
      };
      events: {
        Row: {
          id: string;
          group_id: string | null;
          created_by: string | null;
          title: string;
          description: string | null;
          starts_at: string;
          ends_at: string | null;
          place_id: string | null;
          location_text: string | null;
          latitude: number | null;
          longitude: number | null;
          capacity: number | null;
          target_audience: 'all' | 'campus' | 'residence_hall' | 'floor' | 'group';
          target_campus: 'Kennesaw' | 'Marietta' | null;
          target_residence_hall_id: string | null;
          image_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['events']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['events']['Insert']>;
      };
      event_rsvps: {
        Row: {
          event_id: string;
          user_id: string;
          status: 'going' | 'maybe' | 'declined';
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['event_rsvps']['Row'], 'created_at'>;
        Update: Partial<Database['public']['Tables']['event_rsvps']['Insert']>;
      };
      resident_flags: {
        Row: {
          id: string;
          resident_id: string;
          ra_id: string | null;
          source: 'low_mood' | 'self_report' | 'ra_observation';
          severity: 'low' | 'medium' | 'high';
          status: 'open' | 'acknowledged' | 'resolved';
          note: string | null;
          created_at: string;
          resolved_at: string | null;
        };
        Insert: Omit<Database['public']['Tables']['resident_flags']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['resident_flags']['Insert']>;
      };
      ra_notes: {
        Row: {
          id: string;
          resident_id: string;
          ra_id: string;
          note: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['ra_notes']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['ra_notes']['Insert']>;
      };
      user_push_tokens: {
        Row: {
          user_id: string;
          push_token: string;
          platform: string | null;
          updated_at: string;
        };
        Insert: Database['public']['Tables']['user_push_tokens']['Row'];
        Update: Partial<Database['public']['Tables']['user_push_tokens']['Insert']>;
      };
      duty_shifts: {
        Row: {
          id: string;
          staff_id: string;
          residence_hall_id: string | null;
          title: string | null;
          scheduled_start: string | null;
          scheduled_end: string | null;
          started_at: string | null;
          ended_at: string | null;
          status: 'scheduled' | 'active' | 'completed' | 'missed';
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['duty_shifts']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['duty_shifts']['Insert']>;
      };
      rounds_log: {
        Row: {
          id: string;
          duty_shift_id: string | null;
          staff_id: string;
          place_id: string | null;
          location_text: string | null;
          note: string | null;
          status: 'ok' | 'concern';
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['rounds_log']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['rounds_log']['Insert']>;
      };
      maintenance_requests: {
        Row: {
          id: string;
          reported_by: string;
          place_id: string | null;
          residence_hall_id: string | null;
          title: string;
          description: string | null;
          location_text: string | null;
          category: string | null;
          priority: 'low' | 'medium' | 'high' | 'urgent';
          status: 'open' | 'in_progress' | 'resolved' | 'cancelled';
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['maintenance_requests']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['maintenance_requests']['Insert']>;
      };
      recognitions: {
        Row: {
          id: string;
          from_user: string;
          to_user: string | null;
          to_name: string | null;
          message: string;
          category: 'teamwork' | 'kindness' | 'leadership' | 'improvement' | 'shoutout';
          is_public: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['recognitions']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['recognitions']['Insert']>;
      };
    };
  };
};

export default supabase;
