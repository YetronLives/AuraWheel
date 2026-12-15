import {
  Utensils,
  GraduationCap,
  BookOpen,
  HeartPulse,
  ShieldAlert,
  Dumbbell,
  Home,
  ParkingSquare,
  Building2,
  MapPin,
  LucideIcon,
} from 'lucide-react-native';
import { colors } from './colors';
import type { Campus, PlaceCategory } from '../types';

export * from './colors';
export * from './theme';

// App Constants
export const APP_NAME = 'AuraWheel';
export const APP_VERSION = '1.0.0';

// ---------------------------------------------------------------------------
// Campus map configuration
// ---------------------------------------------------------------------------
// Default map viewport per campus. Long term these should come from a
// per-school/campus config table so the map is adaptive for any housing org;
// for now they are constants seeded from known KSU coordinates.
export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export const CAMPUS_REGIONS: Record<Campus, MapRegion> = {
  Marietta: {
    latitude: 33.9388,
    longitude: -84.5214,
    latitudeDelta: 0.013,
    longitudeDelta: 0.013,
  },
  Kennesaw: {
    latitude: 34.0383,
    longitude: -84.5814,
    latitudeDelta: 0.016,
    longitudeDelta: 0.016,
  },
};

// Visual metadata for each campus place category (marker color + icon + label).
export interface PlaceCategoryMeta {
  label: string;
  color: string;
  icon: LucideIcon;
}

export const PLACE_CATEGORY_META: Record<PlaceCategory, PlaceCategoryMeta> = {
  dining: { label: 'Dining', color: colors.orange[400], icon: Utensils },
  academic: { label: 'Academic', color: colors.blue[500], icon: GraduationCap },
  library: { label: 'Library', color: colors.indigo[500], icon: BookOpen },
  health: { label: 'Health', color: colors.pink[500], icon: HeartPulse },
  safety: { label: 'Safety', color: colors.red[500], icon: ShieldAlert },
  recreation: { label: 'Recreation', color: colors.green[500], icon: Dumbbell },
  residence: { label: 'Residence', color: colors.purple[500], icon: Home },
  parking: { label: 'Parking', color: colors.gray[600], icon: ParkingSquare },
  admin: { label: 'Admin', color: colors.slate[700], icon: Building2 },
  other: { label: 'Other', color: colors.purple[400], icon: MapPin },
};

export const PLACE_CATEGORIES = Object.keys(PLACE_CATEGORY_META) as PlaceCategory[];

// Schools
export const SCHOOLS = [
  { name: 'Kennesaw State University', shortName: 'KSU' },
  { name: 'University of Georgia', shortName: 'UGA' },
  { name: 'Georgia Tech', shortName: 'GT' },
  { name: 'Georgia State University', shortName: 'GSU' },
  { name: 'Emory University', shortName: 'Emory' },
];

// Residence Halls
export const RESIDENCE_HALLS = {
  Marietta: [
    'Commons 100',
    'Commons 200',
    'Commons 300',
    'Commons 400',
    'Commons 500',
    'Commons 600',
    'Hornet Village',
    'Howell Hall',
    'Courtyard 1000',
    'Courtyard 2000',
    'Courtyard 3000',
  ],
  Kennesaw: [
    'University Village',
    'UV Suites',
    'KSU Place',
    'The Summit',
    'ARC',
  ],
};

// Mood Logging
export const LOGGING_FREQUENCIES = [
  'Once a day',
  'Twice a day',
  'Only on tough days',
];

export const REMINDER_TIMES = [
  { value: '07:00', label: '7:00 AM' },
  { value: '08:00', label: '8:00 AM' },
  { value: '09:00', label: '9:00 AM' },
  { value: '12:00', label: '12:00 PM' },
  { value: '15:00', label: '3:00 PM' },
  { value: '18:00', label: '6:00 PM' },
  { value: '20:00', label: '8:00 PM' },
  { value: '21:00', label: '9:00 PM' },
  { value: '22:00', label: '10:00 PM' },
];

// Goals
export const AVAILABLE_GOALS = [
  'Better Sleep',
  'Manage Stress',
  'Stay Focused',
  'Be More Social',
  'Track Emotions',
  'Build Habits',
  'Mindfulness',
  'Academic Success',
];

// Primary Emotions with secondary emotions
export const PRIMARY_EMOTIONS = [
  {
    name: 'Joy',
    colorLight: ['#fef08a', '#fde047'],
    colorDark: ['rgba(250, 204, 21, 0.6)', 'rgba(234, 179, 8, 0.6)'],
    secondary: ['Happy', 'Excited', 'Proud', 'Content'],
  },
  {
    name: 'Love',
    colorLight: ['#fbcfe8', '#f9a8d4'],
    colorDark: ['rgba(244, 114, 182, 0.6)', 'rgba(236, 72, 153, 0.6)'],
    secondary: ['Affectionate', 'Grateful', 'Peaceful', 'Trusting'],
  },
  {
    name: 'Surprise',
    colorLight: ['#e9d5ff', '#d8b4fe'],
    colorDark: ['rgba(192, 132, 252, 0.6)', 'rgba(168, 85, 247, 0.6)'],
    secondary: ['Amazed', 'Confused', 'Startled', 'Curious'],
  },
  {
    name: 'Sadness',
    colorLight: ['#bfdbfe', '#93c5fd'],
    colorDark: ['rgba(96, 165, 250, 0.6)', 'rgba(59, 130, 246, 0.6)'],
    secondary: ['Lonely', 'Disappointed', 'Hurt', 'Vulnerable'],
  },
  {
    name: 'Fear',
    colorLight: ['#c7d2fe', '#a5b4fc'],
    colorDark: ['rgba(129, 140, 248, 0.6)', 'rgba(99, 102, 241, 0.6)'],
    secondary: ['Anxious', 'Worried', 'Insecure', 'Scared'],
  },
  {
    name: 'Anger',
    colorLight: ['#fecaca', '#fca5a5'],
    colorDark: ['rgba(248, 113, 113, 0.6)', 'rgba(239, 68, 68, 0.6)'],
    secondary: ['Frustrated', 'Annoyed', 'Bitter', 'Mad'],
  },
];

// Wellness Areas
export const WELLNESS_AREAS = [
  { name: 'Mood', key: 'mood_score' },
  { name: 'Sleep', key: 'sleep_score' },
  { name: 'Social', key: 'social_score' },
  { name: 'Energy', key: 'energy_score' },
  { name: 'Focus', key: 'focus_score' },
  { name: 'Stress', key: 'stress_score' },
  { name: 'Balance', key: 'balance_score' },
];

// Days of the week
export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

// API Configuration
export const API_CONFIG = {
  timeout: 10000,
  retryAttempts: 3,
};

// Storage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  USER_DATA: 'user_data',
  PREFERENCES: 'preferences',
  DARK_MODE: 'dark_mode',
  ONBOARDING_COMPLETE: 'onboarding_complete',
};
