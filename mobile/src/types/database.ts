export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_chat_sessions: {
        Row: {
          created_at: string | null
          id: string
          messages: Json | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          messages?: Json | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          messages?: Json | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_chat_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          message_count: number
          usage_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          message_count?: number
          usage_date?: string
          user_id: string
        }
        Update: {
          message_count?: number
          usage_date?: string
          user_id?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          content: string
          created_at: string | null
          created_by: string | null
          id: string
          push_sent_at: string | null
          school_id: string
          target_audience:
            | Database["public"]["Enums"]["target_audience_type"]
            | null
          target_campus: Database["public"]["Enums"]["campus_type"] | null
          target_campus_id: string | null
          target_residence_hall: string | null
          target_residence_hall_id: string | null
          title: string
          updated_at: string | null
          cancelled_at: string | null
          target_floor: number | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          push_sent_at?: string | null
          school_id?: string
          target_audience?:
            | Database["public"]["Enums"]["target_audience_type"]
            | null
          target_campus?: Database["public"]["Enums"]["campus_type"] | null
          target_campus_id?: string | null
          target_residence_hall?: string | null
          target_residence_hall_id?: string | null
          title: string
          updated_at?: string | null
          cancelled_at?: string | null
          target_floor?: number | null
        }
        Update: {
          content?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          push_sent_at?: string | null
          school_id?: string
          target_audience?:
            | Database["public"]["Enums"]["target_audience_type"]
            | null
          target_campus?: Database["public"]["Enums"]["campus_type"] | null
          target_campus_id?: string | null
          target_residence_hall?: string | null
          target_residence_hall_id?: string | null
          title?: string
          updated_at?: string | null
          cancelled_at?: string | null
          target_floor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_target_campus_id_fkey"
            columns: ["target_campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_target_residence_hall_id_fkey"
            columns: ["target_residence_hall_id"]
            isOneToOne: false
            referencedRelation: "residence_halls"
            referencedColumns: ["id"]
          },
        ]
      }
      campus_places: {
        Row: {
          address: string | null
          campus: Database["public"]["Enums"]["campus_type"] | null
          campus_id: string | null
          category: Database["public"]["Enums"]["place_category"]
          created_at: string | null
          created_by: string | null
          description: string | null
          hours: string | null
          id: string
          is_active: boolean | null
          latitude: number | null
          longitude: number | null
          name: string
          phone: string | null
          school: string | null
          school_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          campus?: Database["public"]["Enums"]["campus_type"] | null
          campus_id?: string | null
          category?: Database["public"]["Enums"]["place_category"]
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          hours?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name: string
          phone?: string | null
          school?: string | null
          school_id?: string
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          campus?: Database["public"]["Enums"]["campus_type"] | null
          campus_id?: string | null
          category?: Database["public"]["Enums"]["place_category"]
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          hours?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          phone?: string | null
          school?: string | null
          school_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campus_places_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campus_places_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campus_places_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      campus_resources: {
        Row: {
          campus: Database["public"]["Enums"]["campus_type"] | null
          campus_id: string | null
          category: Database["public"]["Enums"]["resource_category"]
          created_at: string | null
          description: string | null
          email: string | null
          id: string
          is_emergency: boolean | null
          phone: string | null
          place_id: string | null
          school: string | null
          school_id: string
          title: string
          updated_at: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          campus?: Database["public"]["Enums"]["campus_type"] | null
          campus_id?: string | null
          category?: Database["public"]["Enums"]["resource_category"]
          created_at?: string | null
          description?: string | null
          email?: string | null
          id?: string
          is_emergency?: boolean | null
          phone?: string | null
          place_id?: string | null
          school?: string | null
          school_id?: string
          title: string
          updated_at?: string | null
          url?: string | null
        }
        Update: {
          campus?: Database["public"]["Enums"]["campus_type"] | null
          campus_id?: string | null
          category?: Database["public"]["Enums"]["resource_category"]
          created_at?: string | null
          description?: string | null
          email?: string | null
          id?: string
          is_emergency?: boolean | null
          phone?: string | null
          place_id?: string | null
          school?: string | null
          school_id?: string
          title?: string
          updated_at?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campus_resources_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campus_resources_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "campus_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campus_resources_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      campuses: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean
          latitude: number | null
          latitude_delta: number
          longitude: number | null
          longitude_delta: number
          name: string
          school_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean
          latitude?: number | null
          latitude_delta?: number
          longitude?: number | null
          longitude_delta?: number
          name: string
          school_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean
          latitude?: number | null
          latitude_delta?: number
          longitude?: number | null
          longitude_delta?: number
          name?: string
          school_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campuses_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      class_schedules: {
        Row: {
          color: string | null
          created_at: string | null
          days: string[]
          end_time: string
          id: string
          location_text: string | null
          name: string
          place_id: string | null
          semester: string | null
          start_time: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string | null
          days: string[]
          end_time: string
          id?: string
          location_text?: string | null
          name: string
          place_id?: string | null
          semester?: string | null
          start_time: string
          user_id?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string | null
          days?: string[]
          end_time?: string
          id?: string
          location_text?: string | null
          name?: string
          place_id?: string | null
          semester?: string | null
          start_time?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_schedules_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "campus_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_schedules_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      code_redemption_attempts: {
        Row: {
          attempted_at: string
          id: number
          kind: string
          succeeded: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          id?: never
          kind: string
          succeeded?: boolean
          user_id: string
        }
        Update: {
          attempted_at?: string
          id?: never
          kind?: string
          succeeded?: boolean
          user_id?: string
        }
        Relationships: []
      }
      daily_mood_summary: {
        Row: {
          avg_intensity: number | null
          created_at: string | null
          dominant_emotion: string | null
          emotions_breakdown: Json | null
          entry_count: number | null
          id: string
          mood_score: number | null
          summary_date: string
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avg_intensity?: number | null
          created_at?: string | null
          dominant_emotion?: string | null
          emotions_breakdown?: Json | null
          entry_count?: number | null
          id?: string
          mood_score?: number | null
          summary_date: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          avg_intensity?: number | null
          created_at?: string | null
          dominant_emotion?: string | null
          emotions_breakdown?: Json | null
          entry_count?: number | null
          id?: string
          mood_score?: number | null
          summary_date?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_mood_summary_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      duty_shifts: {
        Row: {
          created_at: string | null
          ended_at: string | null
          id: string
          notes: string | null
          residence_hall_id: string | null
          scheduled_end: string | null
          scheduled_start: string | null
          school_id: string
          staff_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["duty_status"]
          title: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          ended_at?: string | null
          id?: string
          notes?: string | null
          residence_hall_id?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          school_id?: string
          staff_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["duty_status"]
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          ended_at?: string | null
          id?: string
          notes?: string | null
          residence_hall_id?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          school_id?: string
          staff_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["duty_status"]
          title?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "duty_shifts_residence_hall_id_fkey"
            columns: ["residence_hall_id"]
            isOneToOne: false
            referencedRelation: "residence_halls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "duty_shifts_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "duty_shifts_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      event_rsvps: {
        Row: {
          created_at: string | null
          event_id: string
          status: Database["public"]["Enums"]["rsvp_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          event_id: string
          status?: Database["public"]["Enums"]["rsvp_status"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          event_id?: string
          status?: Database["public"]["Enums"]["rsvp_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_rsvps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          capacity: number | null
          created_at: string | null
          created_by: string | null
          description: string | null
          ends_at: string | null
          group_id: string | null
          id: string
          image_url: string | null
          latitude: number | null
          location_text: string | null
          longitude: number | null
          place_id: string | null
          push_sent_at: string | null
          school_id: string
          starts_at: string
          target_audience:
            | Database["public"]["Enums"]["target_audience_type"]
            | null
          target_campus: Database["public"]["Enums"]["campus_type"] | null
          target_campus_id: string | null
          target_residence_hall_id: string | null
          title: string
          updated_at: string | null
          cancelled_at: string | null
          target_floor: number | null
        }
        ComputedFields: never
        Insert: {
          capacity?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          group_id?: string | null
          id?: string
          image_url?: string | null
          latitude?: number | null
          location_text?: string | null
          longitude?: number | null
          place_id?: string | null
          push_sent_at?: string | null
          school_id?: string
          starts_at: string
          target_audience?:
            | Database["public"]["Enums"]["target_audience_type"]
            | null
          target_campus?: Database["public"]["Enums"]["campus_type"] | null
          target_campus_id?: string | null
          target_residence_hall_id?: string | null
          title: string
          updated_at?: string | null
          cancelled_at?: string | null
          target_floor?: number | null
        }
        Update: {
          capacity?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          group_id?: string | null
          id?: string
          image_url?: string | null
          latitude?: number | null
          location_text?: string | null
          longitude?: number | null
          place_id?: string | null
          push_sent_at?: string | null
          school_id?: string
          starts_at?: string
          target_audience?:
            | Database["public"]["Enums"]["target_audience_type"]
            | null
          target_campus?: Database["public"]["Enums"]["campus_type"] | null
          target_campus_id?: string | null
          target_residence_hall_id?: string | null
          title?: string
          updated_at?: string | null
          cancelled_at?: string | null
          target_floor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "study_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "campus_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_target_campus_id_fkey"
            columns: ["target_campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_target_residence_hall_id_fkey"
            columns: ["target_residence_hall_id"]
            isOneToOne: false
            referencedRelation: "residence_halls"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chats: {
        Row: {
          created_at: string | null
          group_id: string | null
          id: string
          message: string
          user_id: string | null
          push_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          group_id?: string | null
          id?: string
          message: string
          user_id?: string | null
          push_sent_at?: string | null
        }
        Update: {
          created_at?: string | null
          group_id?: string | null
          id?: string
          message?: string
          user_id?: string | null
          push_sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_chats_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "study_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_chats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          joined_at: string | null
          role: Database["public"]["Enums"]["group_member_role"] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          joined_at?: string | null
          role?: Database["public"]["Enums"]["group_member_role"] | null
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string | null
          role?: Database["public"]["Enums"]["group_member_role"] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "study_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      maintenance_requests: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          id: string
          location_text: string | null
          place_id: string | null
          priority: Database["public"]["Enums"]["maintenance_priority"]
          reported_by: string
          residence_hall_id: string | null
          resolved_at: string | null
          school_id: string
          status: Database["public"]["Enums"]["maintenance_status"]
          title: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          location_text?: string | null
          place_id?: string | null
          priority?: Database["public"]["Enums"]["maintenance_priority"]
          reported_by: string
          residence_hall_id?: string | null
          resolved_at?: string | null
          school_id?: string
          status?: Database["public"]["Enums"]["maintenance_status"]
          title: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          location_text?: string | null
          place_id?: string | null
          priority?: Database["public"]["Enums"]["maintenance_priority"]
          reported_by?: string
          residence_hall_id?: string | null
          resolved_at?: string | null
          school_id?: string
          status?: Database["public"]["Enums"]["maintenance_status"]
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_requests_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "campus_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_requests_reported_by_fkey"
            columns: ["reported_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_requests_residence_hall_id_fkey"
            columns: ["residence_hall_id"]
            isOneToOne: false
            referencedRelation: "residence_halls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenance_requests_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_mood_summary: {
        Row: {
          avg_intensity: number | null
          avg_mood_score: number | null
          created_at: string | null
          dominant_emotion: string | null
          emotions_breakdown: Json | null
          id: string
          month: number | null
          updated_at: string | null
          user_id: string | null
          week_count: number | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          avg_intensity?: number | null
          avg_mood_score?: number | null
          created_at?: string | null
          dominant_emotion?: string | null
          emotions_breakdown?: Json | null
          id?: string
          month?: number | null
          updated_at?: string | null
          user_id?: string | null
          week_count?: number | null
          year?: number | null
        }
        Update: {
          avg_intensity?: number | null
          avg_mood_score?: number | null
          created_at?: string | null
          dominant_emotion?: string | null
          emotions_breakdown?: Json | null
          id?: string
          month?: number | null
          updated_at?: string | null
          user_id?: string | null
          week_count?: number | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "monthly_mood_summary_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      mood_logs: {
        Row: {
          created_at: string | null
          id: string
          intensity: number | null
          logged_at: string | null
          notes: string | null
          primary_emotion: string
          secondary_emotion: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          intensity?: number | null
          logged_at?: string | null
          notes?: string | null
          primary_emotion: string
          secondary_emotion: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          intensity?: number | null
          logged_at?: string | null
          notes?: string | null
          primary_emotion?: string
          secondary_emotion?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mood_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      ra_assignments: {
        Row: {
          assigned_at: string | null
          floor: number | null
          id: string
          ra_id: string
          residence_hall_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          floor?: number | null
          id?: string
          ra_id: string
          residence_hall_id: string
        }
        Update: {
          assigned_at?: string | null
          floor?: number | null
          id?: string
          ra_id?: string
          residence_hall_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ra_assignments_ra_id_fkey"
            columns: ["ra_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ra_assignments_residence_hall_id_fkey"
            columns: ["residence_hall_id"]
            isOneToOne: false
            referencedRelation: "residence_halls"
            referencedColumns: ["id"]
          },
        ]
      }
      ra_invite_codes: {
        Row: {
          code: string
          created_at: string | null
          created_by: string | null
          expires_at: string | null
          floor: number | null
          id: string
          residence_hall_id: string | null
          role: Database["public"]["Enums"]["user_role"]
          school_id: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          floor?: number | null
          id?: string
          residence_hall_id?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          school_id?: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          floor?: number | null
          id?: string
          residence_hall_id?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          school_id?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ra_invite_codes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ra_invite_codes_residence_hall_id_fkey"
            columns: ["residence_hall_id"]
            isOneToOne: false
            referencedRelation: "residence_halls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ra_invite_codes_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ra_invite_codes_used_by_fkey"
            columns: ["used_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      ra_notes: {
        Row: {
          created_at: string | null
          id: string
          note: string
          ra_id: string
          resident_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          note: string
          ra_id: string
          resident_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          note?: string
          ra_id?: string
          resident_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ra_notes_ra_id_fkey"
            columns: ["ra_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ra_notes_resident_id_fkey"
            columns: ["resident_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      recognitions: {
        Row: {
          category: Database["public"]["Enums"]["recognition_category"]
          created_at: string | null
          from_user: string
          id: string
          is_public: boolean
          message: string
          school_id: string
          to_name: string | null
          to_user: string | null
          accepted_at: string | null
          declined_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["recognition_category"]
          created_at?: string | null
          from_user: string
          id?: string
          is_public?: boolean
          message: string
          school_id?: string
          to_name?: string | null
          to_user?: string | null
          accepted_at?: string | null
          declined_at?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["recognition_category"]
          created_at?: string | null
          from_user?: string
          id?: string
          is_public?: boolean
          message?: string
          school_id?: string
          to_name?: string | null
          to_user?: string | null
          accepted_at?: string | null
          declined_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recognitions_from_user_fkey"
            columns: ["from_user"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recognitions_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recognitions_to_user_fkey"
            columns: ["to_user"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      residence_halls: {
        Row: {
          address: string | null
          campus: Database["public"]["Enums"]["campus_type"] | null
          campus_id: string | null
          created_at: string | null
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          school: string | null
          school_id: string
          total_floors: number | null
          after_hours_phone: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          campus?: Database["public"]["Enums"]["campus_type"] | null
          campus_id?: string | null
          created_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          school?: string | null
          school_id?: string
          total_floors?: number | null
          after_hours_phone?: string | null
        }
        Update: {
          address?: string | null
          campus?: Database["public"]["Enums"]["campus_type"] | null
          campus_id?: string | null
          created_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          school?: string | null
          school_id?: string
          total_floors?: number | null
          after_hours_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "residence_halls_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "residence_halls_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      resident_flags: {
        Row: {
          created_at: string | null
          id: string
          note: string | null
          ra_id: string | null
          resident_id: string
          resolved_at: string | null
          severity: Database["public"]["Enums"]["flag_severity"]
          source: Database["public"]["Enums"]["flag_source"]
          status: Database["public"]["Enums"]["flag_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          note?: string | null
          ra_id?: string | null
          resident_id: string
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["flag_severity"]
          source?: Database["public"]["Enums"]["flag_source"]
          status?: Database["public"]["Enums"]["flag_status"]
        }
        Update: {
          created_at?: string | null
          id?: string
          note?: string | null
          ra_id?: string | null
          resident_id?: string
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["flag_severity"]
          source?: Database["public"]["Enums"]["flag_source"]
          status?: Database["public"]["Enums"]["flag_status"]
        }
        Relationships: [
          {
            foreignKeyName: "resident_flags_ra_id_fkey"
            columns: ["ra_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resident_flags_resident_id_fkey"
            columns: ["resident_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      rounds_log: {
        Row: {
          created_at: string | null
          duty_shift_id: string | null
          id: string
          location_text: string | null
          note: string | null
          place_id: string | null
          school_id: string
          staff_id: string
          status: Database["public"]["Enums"]["rounds_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          duty_shift_id?: string | null
          id?: string
          location_text?: string | null
          note?: string | null
          place_id?: string | null
          school_id?: string
          staff_id: string
          status?: Database["public"]["Enums"]["rounds_status"]
        }
        Update: {
          created_at?: string | null
          duty_shift_id?: string | null
          id?: string
          location_text?: string | null
          note?: string | null
          place_id?: string | null
          school_id?: string
          staff_id?: string
          status?: Database["public"]["Enums"]["rounds_status"]
        }
        Relationships: [
          {
            foreignKeyName: "rounds_log_duty_shift_id_fkey"
            columns: ["duty_shift_id"]
            isOneToOne: false
            referencedRelation: "duty_shifts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rounds_log_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "campus_places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rounds_log_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rounds_log_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          created_at: string | null
          email_domains: string[]
          id: string
          is_active: boolean
          logo_url: string | null
          name: string
          primary_color: string | null
          secondary_color: string | null
          short_name: string | null
          slug: string
          timezone: string
          updated_at: string | null
          website_url: string | null
          work_order_url: string | null
          laundry_url: string | null
          dining_hours_url: string | null
          dining_menu_url: string | null
          shuttle_url: string | null
          quiet_hours_start: string
          quiet_hours_end: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email_domains?: string[]
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name: string
          primary_color?: string | null
          secondary_color?: string | null
          short_name?: string | null
          slug: string
          timezone?: string
          updated_at?: string | null
          website_url?: string | null
          work_order_url?: string | null
          laundry_url?: string | null
          dining_hours_url?: string | null
          dining_menu_url?: string | null
          shuttle_url?: string | null
          quiet_hours_start?: string
          quiet_hours_end?: string
        }
        Update: {
          created_at?: string | null
          email_domains?: string[]
          id?: string
          is_active?: boolean
          logo_url?: string | null
          name?: string
          primary_color?: string | null
          secondary_color?: string | null
          short_name?: string | null
          slug?: string
          timezone?: string
          updated_at?: string | null
          website_url?: string | null
          work_order_url?: string | null
          laundry_url?: string | null
          dining_hours_url?: string | null
          dining_menu_url?: string | null
          shuttle_url?: string | null
          quiet_hours_start?: string
          quiet_hours_end?: string
        }
        Relationships: []
      }
      study_groups: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          group_type: Database["public"]["Enums"]["group_type"] | null
          id: string
          is_official: boolean | null
          location: string
          major: string | null
          name: string
          next_meeting_time: string | null
          residence_hall_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          school_id: string
          status: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          group_type?: Database["public"]["Enums"]["group_type"] | null
          id?: string
          is_official?: boolean | null
          location: string
          major?: string | null
          name: string
          next_meeting_time?: string | null
          residence_hall_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          school_id?: string
          status?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          group_type?: Database["public"]["Enums"]["group_type"] | null
          id?: string
          is_official?: boolean | null
          location?: string
          major?: string | null
          name?: string
          next_meeting_time?: string | null
          residence_hall_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          school_id?: string
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "study_groups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "study_groups_residence_hall_id_fkey"
            columns: ["residence_hall_id"]
            isOneToOne: false
            referencedRelation: "residence_halls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "study_groups_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "study_groups_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          completed: boolean | null
          created_at: string | null
          id: string
          priority: string | null
          text: string
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed?: boolean | null
          created_at?: string | null
          id?: string
          priority?: string | null
          text: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          completed?: boolean | null
          created_at?: string | null
          id?: string
          priority?: string | null
          text?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          ai_insights: boolean | null
          anonymized_analysis: boolean | null
          dark_mode: boolean | null
          gentle_reminders: boolean | null
          goals: string[] | null
          logging_frequency: string | null
          notify_announcements: boolean
          notify_events: boolean
          notify_group_messages: boolean
          mute_chat_quiet_hours: boolean
          study_opt_in: boolean
          move_in_dismissed_at: string | null
          move_in_checks: string[]
          reminder_time: string | null
          second_reminder_time: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_insights?: boolean | null
          anonymized_analysis?: boolean | null
          dark_mode?: boolean | null
          gentle_reminders?: boolean | null
          goals?: string[] | null
          logging_frequency?: string | null
          notify_announcements?: boolean
          notify_events?: boolean
          notify_group_messages?: boolean
          mute_chat_quiet_hours?: boolean
          study_opt_in?: boolean
          move_in_dismissed_at?: string | null
          move_in_checks?: string[]
          reminder_time?: string | null
          second_reminder_time?: string | null
          user_id: string
        }
        Update: {
          ai_insights?: boolean | null
          anonymized_analysis?: boolean | null
          dark_mode?: boolean | null
          gentle_reminders?: boolean | null
          goals?: string[] | null
          logging_frequency?: string | null
          notify_announcements?: boolean
          notify_events?: boolean
          notify_group_messages?: boolean
          mute_chat_quiet_hours?: boolean
          study_opt_in?: boolean
          move_in_dismissed_at?: string | null
          move_in_checks?: string[]
          reminder_time?: string | null
          second_reminder_time?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_push_tokens: {
        Row: {
          platform: string | null
          push_token: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          platform?: string | null
          push_token: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          platform?: string | null
          push_token?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          assigned_ra_id: string | null
          campus: Database["public"]["Enums"]["campus_type"] | null
          campus_id: string | null
          created_at: string | null
          email: string
          floor: number | null
          hall_set_at: string | null
          id: string
          name: string
          onboarding_completed_at: string | null
          ra_referral_code: string | null
          residence_hall: string | null
          residence_hall_id: string | null
          role: Database["public"]["Enums"]["user_role"] | null
          room_number: string | null
          school: string | null
          school_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_ra_id?: string | null
          campus?: Database["public"]["Enums"]["campus_type"] | null
          campus_id?: string | null
          created_at?: string | null
          email: string
          floor?: number | null
          hall_set_at?: string | null
          id: string
          name: string
          onboarding_completed_at?: string | null
          ra_referral_code?: string | null
          residence_hall?: string | null
          residence_hall_id?: string | null
          role?: Database["public"]["Enums"]["user_role"] | null
          room_number?: string | null
          school?: string | null
          school_id?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_ra_id?: string | null
          campus?: Database["public"]["Enums"]["campus_type"] | null
          campus_id?: string | null
          created_at?: string | null
          email?: string
          floor?: number | null
          hall_set_at?: string | null
          id?: string
          name?: string
          onboarding_completed_at?: string | null
          ra_referral_code?: string | null
          residence_hall?: string | null
          residence_hall_id?: string | null
          role?: Database["public"]["Enums"]["user_role"] | null
          room_number?: string | null
          school?: string | null
          school_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_assigned_ra_id_fkey"
            columns: ["assigned_ra_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_residence_hall_id_fkey"
            columns: ["residence_hall_id"]
            isOneToOne: false
            referencedRelation: "residence_halls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      hall_notes: {
        Row: {
          id: string
          school_id: string
          residence_hall_id: string | null
          author_id: string | null
          body: string
          created_at: string
        }
        Insert: {
          id?: string
          school_id?: string
          residence_hall_id?: string | null
          author_id?: string | null
          body: string
          created_at?: string
        }
        Update: {
          id?: string
          school_id?: string
          residence_hall_id?: string | null
          author_id?: string | null
          body?: string
          created_at?: string
        }
        Relationships: []
      }
      floor_posts: {
        Row: {
          id: string
          school_id: string
          residence_hall_id: string
          floor: number | null
          author_id: string
          body: string
          created_at: string
        }
        Insert: {
          id?: string
          school_id?: string
          residence_hall_id: string
          floor?: number | null
          author_id?: string
          body: string
          created_at?: string
        }
        Update: {
          id?: string
          body?: string
        }
        Relationships: []
      }
      floor_post_reports: {
        Row: {
          id: string
          post_id: string
          reporter_id: string
          reason: string
          created_at: string
        }
        Insert: {
          id?: string
          post_id: string
          reporter_id?: string
          reason: string
          created_at?: string
        }
        Update: {
          reason?: string
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocker_id: string
          blocked_id: string
          created_at: string
        }
        Insert: {
          blocker_id?: string
          blocked_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
        }
        Relationships: []
      }
      quiet_notes: {
        Row: {
          id: string
          school_id: string
          residence_hall_id: string
          floor: number | null
          author_id: string
          note: string | null
          created_at: string
        }
        Insert: {
          id?: string
          school_id?: string
          residence_hall_id: string
          floor?: number | null
          author_id?: string
          note?: string | null
          created_at?: string
        }
        Update: {
          note?: string | null
        }
        Relationships: []
      }
      weekly_mood_summary: {
        Row: {
          avg_intensity: number | null
          avg_mood_score: number | null
          created_at: string | null
          day_count: number | null
          dominant_emotion: string | null
          emotions_breakdown: Json | null
          id: string
          updated_at: string | null
          user_id: string | null
          week_number: number | null
          week_start: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          avg_intensity?: number | null
          avg_mood_score?: number | null
          created_at?: string | null
          day_count?: number | null
          dominant_emotion?: string | null
          emotions_breakdown?: Json | null
          id?: string
          updated_at?: string | null
          user_id?: string | null
          week_number?: number | null
          week_start: string
          year?: number | null
        }
        Update: {
          avg_intensity?: number | null
          avg_mood_score?: number | null
          created_at?: string | null
          day_count?: number | null
          dominant_emotion?: string | null
          emotions_breakdown?: Json | null
          id?: string
          updated_at?: string | null
          user_id?: string | null
          week_number?: number | null
          week_start?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "weekly_mood_summary_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_metrics: {
        Row: {
          balance_score: number | null
          created_at: string | null
          energy_score: number | null
          focus_score: number | null
          id: string
          mood_score: number | null
          recorded_at: string | null
          sleep_score: number | null
          social_score: number | null
          stress_score: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          balance_score?: number | null
          created_at?: string | null
          energy_score?: number | null
          focus_score?: number | null
          id?: string
          mood_score?: number | null
          recorded_at?: string | null
          sleep_score?: number | null
          social_score?: number | null
          stress_score?: number | null
          user_id?: string | null
        }
        Update: {
          balance_score?: number | null
          created_at?: string | null
          energy_score?: number | null
          focus_score?: number | null
          id?: string
          mood_score?: number | null
          recorded_at?: string | null
          sleep_score?: number | null
          social_score?: number | null
          stress_score?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wellness_metrics_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      yearly_mood_summary: {
        Row: {
          avg_intensity: number | null
          avg_mood_score: number | null
          created_at: string | null
          dominant_emotion: string | null
          emotions_breakdown: Json | null
          id: string
          month_count: number | null
          updated_at: string | null
          user_id: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          avg_intensity?: number | null
          avg_mood_score?: number | null
          created_at?: string | null
          dominant_emotion?: string | null
          emotions_breakdown?: Json | null
          id?: string
          month_count?: number | null
          updated_at?: string | null
          user_id?: string | null
          year: number
        }
        Update: {
          avg_intensity?: number | null
          avg_mood_score?: number | null
          created_at?: string | null
          dominant_emotion?: string | null
          emotions_breakdown?: Json | null
          id?: string
          month_count?: number | null
          updated_at?: string | null
          user_id?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "yearly_mood_summary_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_daily_mood_summary: {
        Args: { p_date: string; p_user_id: string }
        Returns: undefined
      }
      calculate_monthly_mood_summary: {
        Args: { p_month: number; p_user_id: string; p_year: number }
        Returns: undefined
      }
      calculate_weekly_mood_summary: {
        Args: { p_user_id: string; p_week_start: string }
        Returns: undefined
      }
      calculate_yearly_mood_summary: {
        Args: { p_user_id: string; p_year: number }
        Returns: undefined
      }
      consume_ai_quota: { Args: { p_daily_limit: number }; Returns: number }
      current_campus_id: { Args: Record<PropertyKey, never>; Returns: string }
      current_residence_hall_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      current_school_id: { Args: Record<PropertyKey, never>; Returns: string }
      current_floor: { Args: Record<PropertyKey, never>; Returns: number }
      within_quiet_hours: { Args: Record<PropertyKey, never>; Returns: boolean }
      on_duty_for_my_hall: { Args: Record<PropertyKey, never>; Returns: { staff_name: string }[] }
      study_matches: {
        Args: { p_hall_only?: boolean }
        Returns: { user_id: string; name: string; class_name: string; same_hall: boolean }[]
      }
      pending_shoutouts: { Args: Record<PropertyKey, never>; Returns: { id: string; created_at: string }[] }
      accept_shoutout: { Args: { p_id: string }; Returns: undefined }
      decline_shoutout: { Args: { p_id: string }; Returns: undefined }
      create_shoutout: {
        Args: { p_email: string; p_name: string; p_message: string; p_category: Database["public"]["Enums"]["recognition_category"] }
        Returns: string
      }
      generate_ra_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_group_member_counts: {
        Args: { p_group_ids: string[] }
        Returns: {
          group_id: string
          member_count: number
        }[]
      }
      get_profiles: {
        Args: { p_ids: string[] }
        Returns: {
          id: string
          name: string
          residence_hall: string
          role: Database["public"]["Enums"]["user_role"]
        }[]
      }
      get_resident_mood_trend: {
        Args: { p_days?: number }
        Returns: {
          avg_score: number
          day: string
          entries: number
        }[]
      }
      get_staff_dashboard_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_week_start: { Args: { p_date: string }; Returns: string }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_or_ra: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_group_manager: { Args: { p_group: string }; Returns: boolean }
      is_group_member: { Args: { p_group: string }; Returns: boolean }
      is_ra_for_resident: { Args: { p_resident: string }; Returns: boolean }
      is_school_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_school_admin_for: { Args: { p_user: string }; Returns: boolean }
      is_school_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_school_supervisor: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_supervisor: { Args: Record<PropertyKey, never>; Returns: boolean }
      redeem_ra_code: { Args: { p_code: string }; Returns: Json }
      redeem_resident_referral: { Args: { p_code: string }; Returns: Json }
      redemption_attempts_exceeded: {
        Args: { p_user: string }
        Returns: boolean
      }
      refresh_mood_summaries_for: {
        Args: { p_date: string; p_user: string }
        Returns: undefined
      }
      set_my_school: {
        Args: { p_school_id: string }
        Returns: {
          assigned_ra_id: string | null
          campus: Database["public"]["Enums"]["campus_type"] | null
          campus_id: string | null
          created_at: string | null
          email: string
          floor: number | null
          id: string
          name: string
          onboarding_completed_at: string | null
          ra_referral_code: string | null
          residence_hall: string | null
          residence_hall_id: string | null
          role: Database["public"]["Enums"]["user_role"] | null
          room_number: string | null
          school: string | null
          school_id: string | null
          updated_at: string | null
        }
        SetofOptions: {
          from: "*"
          to: "users"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      staff_resident_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
    }
    Enums: {
      campus_type: "Kennesaw" | "Marietta"
      duty_status: "scheduled" | "active" | "completed" | "missed"
      flag_severity: "low" | "medium" | "high"
      flag_source: "low_mood" | "self_report" | "ra_observation"
      flag_status: "open" | "acknowledged" | "resolved"
      group_member_role: "owner" | "moderator" | "member"
      group_type: "residence" | "interest" | "study"
      maintenance_priority: "low" | "medium" | "high" | "urgent"
      maintenance_status: "open" | "in_progress" | "resolved" | "cancelled"
      place_category:
        | "dining"
        | "academic"
        | "library"
        | "health"
        | "safety"
        | "recreation"
        | "residence"
        | "parking"
        | "admin"
        | "other"
      recognition_category:
        | "teamwork"
        | "kindness"
        | "leadership"
        | "improvement"
        | "shoutout"
      resource_category:
        | "mental_health"
        | "medical"
        | "safety"
        | "academic"
        | "financial"
        | "housing"
        | "it"
        | "dining"
        | "transportation"
        | "other"
      rounds_status: "ok" | "concern"
      rsvp_status: "going" | "maybe" | "declined"
      target_audience_type:
        | "all"
        | "campus"
        | "residence_hall"
        | "floor"
        | "group"
      user_role: "student" | "admin" | "ra" | "ca" | "cc"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      campus_type: ["Kennesaw", "Marietta"],
      duty_status: ["scheduled", "active", "completed", "missed"],
      flag_severity: ["low", "medium", "high"],
      flag_source: ["low_mood", "self_report", "ra_observation"],
      flag_status: ["open", "acknowledged", "resolved"],
      group_member_role: ["owner", "moderator", "member"],
      group_type: ["residence", "interest", "study"],
      maintenance_priority: ["low", "medium", "high", "urgent"],
      maintenance_status: ["open", "in_progress", "resolved", "cancelled"],
      place_category: [
        "dining",
        "academic",
        "library",
        "health",
        "safety",
        "recreation",
        "residence",
        "parking",
        "admin",
        "other",
      ],
      recognition_category: [
        "teamwork",
        "kindness",
        "leadership",
        "improvement",
        "shoutout",
      ],
      resource_category: [
        "mental_health",
        "medical",
        "safety",
        "academic",
        "financial",
        "housing",
        "it",
        "dining",
        "transportation",
        "other",
      ],
      rounds_status: ["ok", "concern"],
      rsvp_status: ["going", "maybe", "declined"],
      target_audience_type: [
        "all",
        "campus",
        "residence_hall",
        "floor",
        "group",
      ],
      user_role: ["student", "admin", "ra", "ca", "cc"],
    },
  },
} as const
