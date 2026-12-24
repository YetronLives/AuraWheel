import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';

export type AuthStackParamList = {
  Welcome: undefined;
  SignUp: undefined;
  Login: undefined;
  ForgotPassword: { email?: string } | undefined;
  CheckEmail: { email: string; reason: 'confirm' | 'reset' };
};

export type OnboardingStackParamList = {
  SchoolSelection: undefined;
  ResidentVerification: undefined;
  NotificationPermission: undefined;
  ClassScheduleSetup: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Community: undefined;
  Wellbeing: undefined;
  Resources: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Profile: undefined;
  PrivacyData: undefined;
  DeleteAccount: undefined;
  AIAssistant: undefined;
  CampusMap: undefined;
  Schedule: undefined;
  BreathingActivity: undefined;
  SoothingColors: undefined;
  FocusSort: undefined;
  MindfulTaps: undefined;
  StudyBuddies: undefined;
  GroupChat: { groupId: string; groupName: string };
  RequestGroup: undefined;
  Events: undefined;
  FloorBoard: undefined;
  StudyMatches: undefined;
  ShoutOuts: undefined;
  EmotionWheel: undefined;
  Insights: undefined;
  Unwind: undefined;
  WellbeingSettings: undefined;
  // Staff
  AdminDashboard: undefined;
  AdminGroups: undefined;
  AdminAnnouncements: undefined;
  RAMonitor: undefined;
  RAStats: undefined;
  StaffTools: undefined;
  DutyLog: undefined;
  IncidentReport: undefined;
  Maintenance: undefined;
  Recognition: undefined;
  HallNotes: undefined;
  QuietNotes: undefined;
};

export type RootNavigation = NativeStackNavigationProp<RootStackParamList>;
export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, T>;
export type AuthScreenProps<T extends keyof AuthStackParamList> = NativeStackScreenProps<AuthStackParamList, T>;
export type OnboardingScreenProps<T extends keyof OnboardingStackParamList> = NativeStackScreenProps<
  OnboardingStackParamList,
  T
>;

declare global {
  // Types useNavigation() without generics in every screen.
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
