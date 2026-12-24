import React, { useEffect } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';

import { useSessionStore } from '../store';
import { useProfile, useRoles, profileKeys, fetchPreferences } from '../api/profile';
import { signOut } from '../api/auth';
import { errorMessage } from '../api/errors';
import { useMySchool } from '../api/tenant';
import { wellnessKeys, fetchRecentMoods } from '../api/wellness';
import { GradientBackground, StateView } from '../components';
import { useNotifications } from '../hooks/useNotifications';
import { useSyncSchoolPalette } from '../hooks/useTheme';
import { setMonitoringUser } from '../lib/monitoring';
import type { RootStackParamList } from './types';

import AuthNavigator from './AuthNavigator';
import OnboardingNavigator from './OnboardingNavigator';
import MainTabNavigator from './MainTabNavigator';
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import PrivacyDataScreen from '../screens/main/PrivacyDataScreen';
import DeleteAccountScreen from '../screens/main/DeleteAccountScreen';
import AIAssistantScreen from '../screens/main/AIAssistantScreen';
import CampusMapScreen from '../screens/main/CampusMapScreen';
import ScheduleScreen from '../screens/main/ScheduleScreen';
import EmotionWheelScreen from '../screens/main/EmotionWheelScreen';
import InsightsScreen from '../screens/main/InsightsScreen';
import UnwindScreen from '../screens/main/UnwindScreen';
import WellbeingSettingsScreen from '../screens/main/WellbeingSettingsScreen';
import BreathingActivityScreen from '../screens/activities/BreathingActivityScreen';
import SoothingColorsScreen from '../screens/activities/SoothingColorsScreen';
import FocusSortScreen from '../screens/activities/FocusSortScreen';
import MindfulTapsScreen from '../screens/activities/MindfulTapsScreen';
import StudyBuddiesScreen from '../screens/social/StudyBuddiesScreen';
import GroupChatScreen from '../screens/social/GroupChatScreen';
import RequestGroupScreen from '../screens/social/RequestGroupScreen';
import EventsScreen from '../screens/social/EventsScreen';
import FloorBoardScreen from '../screens/social/FloorBoardScreen';
import StudyMatchesScreen from '../screens/social/StudyMatchesScreen';
import ShoutOutsScreen from '../screens/main/ShoutOutsScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminGroupsScreen from '../screens/admin/AdminGroupsScreen';
import AdminAnnouncementsScreen from '../screens/admin/AdminAnnouncementsScreen';
import RAMonitorScreen from '../screens/admin/RAMonitorScreen';
import RAStatsScreen from '../screens/admin/RAStatsScreen';
import StaffToolsScreen from '../screens/admin/StaffToolsScreen';
import DutyLogScreen from '../screens/admin/DutyLogScreen';
import IncidentReportScreen from '../screens/admin/IncidentReportScreen';
import MaintenanceScreen from '../screens/admin/MaintenanceScreen';
import RecognitionScreen from '../screens/admin/RecognitionScreen';
import HallNotesScreen from '../screens/admin/HallNotesScreen';
import QuietNotesScreen from '../screens/admin/QuietNotesScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

function MainStack() {
  const { isStaff } = useRoles();
  useNotifications();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="PrivacyData" component={PrivacyDataScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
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
      <Stack.Screen name="FloorBoard" component={FloorBoardScreen} />
      <Stack.Screen name="StudyMatches" component={StudyMatchesScreen} />
      <Stack.Screen name="ShoutOuts" component={ShoutOutsScreen} />
      <Stack.Screen name="EmotionWheel" component={EmotionWheelScreen} />
      <Stack.Screen name="Insights" component={InsightsScreen} />
      <Stack.Screen name="Unwind" component={UnwindScreen} />
      <Stack.Screen name="WellbeingSettings" component={WellbeingSettingsScreen} />

      {isStaff && (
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
          <Stack.Screen name="HallNotes" component={HallNotesScreen} />
          <Stack.Screen name="QuietNotes" component={QuietNotesScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

// Loads what most screens need right after sign-in so they open instantly.
function usePrefetchSession(userId: string | null) {
  const queryClient = useQueryClient();
  useEffect(() => {
    setMonitoringUser(userId);
    if (!userId) return;
    queryClient.prefetchQuery({
      queryKey: profileKeys.preferences(userId),
      queryFn: () => fetchPreferences(userId),
    });
    queryClient.prefetchQuery({
      queryKey: wellnessKeys.moods(userId),
      queryFn: () => fetchRecentMoods(userId),
    });
  }, [queryClient, userId]);
}

export function AppNavigator() {
  const status = useSessionStore((state) => state.status);
  const userId = useSessionStore((state) => state.session?.user.id ?? null);
  const passwordRecovery = useSessionStore((state) => state.passwordRecovery);
  const profile = useProfile();

  usePrefetchSession(userId);
  useSyncSchoolPalette(useMySchool().data);

  if (status === 'loading') {
    return (
      <GradientBackground>
        <StateView loading />
      </GradientBackground>
    );
  }

  if (passwordRecovery) return <ResetPasswordScreen />;
  if (status === 'signedOut') return <AuthNavigator />;

  if (!profile.data) {
    return (
      <GradientBackground>
        {profile.isError ? (
          <StateView
            title="We couldn't load your account"
            message={errorMessage(profile.error)}
            actionLabel="Try again"
            onAction={() => profile.refetch()}
            secondaryLabel="Sign out"
            onSecondary={() => signOut()}
          />
        ) : (
          <StateView loading />
        )}
      </GradientBackground>
    );
  }

  if (!profile.data.onboarding_completed_at) return <OnboardingNavigator />;
  return <MainStack />;
}

export default AppNavigator;
