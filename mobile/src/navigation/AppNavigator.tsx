import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAuthStore } from '../store';

// Navigators
import AuthNavigator from './AuthNavigator';
import OnboardingNavigator from './OnboardingNavigator';
import MainTabNavigator from './MainTabNavigator';

// Additional screens
import ProfileScreen from '../screens/main/ProfileScreen';
import AIAssistantScreen from '../screens/main/AIAssistantScreen';
import CampusMapScreen from '../screens/main/CampusMapScreen';
import BreathingActivityScreen from '../screens/activities/BreathingActivityScreen';
import SoothingColorsScreen from '../screens/activities/SoothingColorsScreen';
import FocusSortScreen from '../screens/activities/FocusSortScreen';
import MindfulTapsScreen from '../screens/activities/MindfulTapsScreen';
import StudyBuddiesScreen from '../screens/social/StudyBuddiesScreen';
import GroupChatScreen from '../screens/social/GroupChatScreen';
import RequestGroupScreen from '../screens/social/RequestGroupScreen';

// Admin screens
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminAnalyticsScreen from '../screens/admin/AdminAnalyticsScreen';
import AdminGroupsScreen from '../screens/admin/AdminGroupsScreen';
import AdminAnnouncementsScreen from '../screens/admin/AdminAnnouncementsScreen';

export type RootStackParamList = {
  Auth: undefined;
  Onboarding: undefined;
  MainTabs: undefined;
  Profile: undefined;
  AIAssistant: undefined;
  CampusMap: undefined;
  BreathingActivity: undefined;
  SoothingColors: undefined;
  FocusSort: undefined;
  MindfulTaps: undefined;
  StudyBuddies: undefined;
  GroupChat: { groupId: string; groupName: string };
  RequestGroup: undefined;
  // Admin
  AdminDashboard: undefined;
  AdminAnalytics: undefined;
  AdminGroups: undefined;
  AdminAnnouncements: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const { isAuthenticated, isOnboardingComplete, hasAdminAccess } = useAuthStore();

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
          <Stack.Screen name="BreathingActivity" component={BreathingActivityScreen} />
          <Stack.Screen name="SoothingColors" component={SoothingColorsScreen} />
          <Stack.Screen name="FocusSort" component={FocusSortScreen} />
          <Stack.Screen name="MindfulTaps" component={MindfulTapsScreen} />
          <Stack.Screen name="StudyBuddies" component={StudyBuddiesScreen} />
          <Stack.Screen name="GroupChat" component={GroupChatScreen} />
          <Stack.Screen name="RequestGroup" component={RequestGroupScreen} />
          
          {/* Admin Screens */}
          <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
          <Stack.Screen name="AdminAnalytics" component={AdminAnalyticsScreen} />
          <Stack.Screen name="AdminGroups" component={AdminGroupsScreen} />
          <Stack.Screen name="AdminAnnouncements" component={AdminAnnouncementsScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default AppNavigator;
