import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NavigatorScreenParams } from '@react-navigation/native';

import { useAuthStore } from '../store';

// Navigators
import AuthNavigator from './AuthNavigator';
import OnboardingNavigator from './OnboardingNavigator';
import MainTabNavigator, { type MainTabParamList } from './MainTabNavigator';

// Additional screens
import ProfileScreen from '../screens/main/ProfileScreen';
import AIAssistantScreen from '../screens/main/AIAssistantScreen';
import CampusMapScreen from '../screens/main/CampusMapScreen';
import ScheduleScreen from '../screens/main/ScheduleScreen';
import BreathingActivityScreen from '../screens/activities/BreathingActivityScreen';
import SoothingColorsScreen from '../screens/activities/SoothingColorsScreen';
import FocusSortScreen from '../screens/activities/FocusSortScreen';
import MindfulTapsScreen from '../screens/activities/MindfulTapsScreen';
import StudyBuddiesScreen from '../screens/social/StudyBuddiesScreen';
import GroupChatScreen from '../screens/social/GroupChatScreen';
import RequestGroupScreen from '../screens/social/RequestGroupScreen';
import EventsScreen from '../screens/social/EventsScreen';

// Wellness sub-feature screens (migrated from tabs to the stack)
import EmotionWheelScreen from '../screens/main/EmotionWheelScreen';
import InsightsScreen from '../screens/main/InsightsScreen';
import UnwindScreen from '../screens/main/UnwindScreen';

// Admin screens
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminAnalyticsScreen from '../screens/admin/AdminAnalyticsScreen';
import AdminGroupsScreen from '../screens/admin/AdminGroupsScreen';
import AdminAnnouncementsScreen from '../screens/admin/AdminAnnouncementsScreen';
import RAMonitorScreen from '../screens/admin/RAMonitorScreen';
import RAStatsScreen from '../screens/admin/RAStatsScreen';
import StaffToolsScreen from '../screens/admin/StaffToolsScreen';
import DutyLogScreen from '../screens/admin/DutyLogScreen';
import IncidentReportScreen from '../screens/admin/IncidentReportScreen';
import MaintenanceScreen from '../screens/admin/MaintenanceScreen';
import RecognitionScreen from '../screens/admin/RecognitionScreen';

export type RootStackParamList = {
  Auth: undefined;
  Onboarding: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Profile: undefined;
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
  // Wellness sub-features (migrated from tabs to stack)
  EmotionWheel: undefined;
  Insights: undefined;
  Unwind: undefined;
  // Admin / RA
  AdminDashboard: undefined;
  AdminAnalytics: undefined;
  AdminGroups: undefined;
  AdminAnnouncements: undefined;
  RAMonitor: undefined;
  RAStats: undefined;
  StaffTools: undefined;
  DutyLog: undefined;
  IncidentReport: undefined;
  Maintenance: undefined;
  Recognition: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const { isAuthenticated, isOnboardingComplete, hasAdminAccess, isAdmin } = useAuthStore();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      {!isAuthenticated ? (
        // Auth Stack
        <Stack.Screen name="Auth" component={AuthNavigator} />
      ) : !isOnboardingComplete ? (
        // Onboarding Stack
        <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
      ) : (
        // Main App Stack
        <>
          <Stack.Screen name="MainTabs" component={MainTabNavigator} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="AIAssistant" component={AIAssistantScreen} />
          <Stack.Screen name="CampusMap" component={CampusMapScreen} />
          <Stack.Screen name="Schedule" component={ScheduleScreen} />
          <Stack.Screen name="BreathingActivity" component={BreathingActivityScreen} />
          <Stack.Screen name="SoothingColors" component={SoothingColorsScreen} />
          <Stack.Screen name="FocusSort" component={FocusSortScreen} />
          <Stack.Screen name="MindfulTaps" component={MindfulTapsScreen} />
          <Stack.Screen name="StudyBuddies" component={StudyBuddiesScreen} />
          <Stack.Screen name="GroupChat" component={GroupChatScreen} />
          <Stack.Screen name="RequestGroup" component={RequestGroupScreen} />
          <Stack.Screen name="Events" component={EventsScreen} />

          {/* Wellness sub-features (reachable from the Wellness tab) */}
          <Stack.Screen name="EmotionWheel" component={EmotionWheelScreen} />
          <Stack.Screen name="Insights" component={InsightsScreen} />
          <Stack.Screen name="Unwind" component={UnwindScreen} />

          {/* Staff screens (RA + admin) */}
          {hasAdminAccess() && (
            <>
              <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
              <Stack.Screen name="AdminGroups" component={AdminGroupsScreen} />
              <Stack.Screen name="AdminAnnouncements" component={AdminAnnouncementsScreen} />
              <Stack.Screen name="RAMonitor" component={RAMonitorScreen} />
              <Stack.Screen name="RAStats" component={RAStatsScreen} />
              <Stack.Screen name="StaffTools" component={StaffToolsScreen} />
              <Stack.Screen name="DutyLog" component={DutyLogScreen} />
              <Stack.Screen name="IncidentReport" component={IncidentReportScreen} />
              <Stack.Screen name="Maintenance" component={MaintenanceScreen} />
              <Stack.Screen name="Recognition" component={RecognitionScreen} />
            </>
          )}

          {/* Campus-wide analytics - admin only */}
          {isAdmin() && (
            <Stack.Screen name="AdminAnalytics" component={AdminAnalyticsScreen} />
          )}
        </>
      )}
    </Stack.Navigator>
  );
}

export default AppNavigator;
