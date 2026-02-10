import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Environment variables - these should be set in app.config.js or .env
// For development, you can hardcode these values temporarily
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'YOUR_SUPABASE_URL';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY';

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
          role: 'student' | 'admin' | 'ra';
          school: string;
          campus: 'Kennesaw' | 'Marietta' | null;
          residence_hall: string | null;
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
          major: string;
          description: string | null;
          location: string;
          next_meeting_time: string | null;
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
          target_audience: 'all' | 'campus' | 'residence_hall';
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
    };
  };
};

export default supabase;
