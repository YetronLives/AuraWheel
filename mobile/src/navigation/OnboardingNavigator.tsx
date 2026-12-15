import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import SchoolSelectionScreen from '../screens/onboarding/SchoolSelectionScreen';
import ResidentVerificationScreen from '../screens/onboarding/ResidentVerificationScreen';
import NotificationPermissionScreen from '../screens/onboarding/NotificationPermissionScreen';
import ClassScheduleSetupScreen from '../screens/onboarding/ClassScheduleSetupScreen';
import { useCurrentUser } from '../api/profile';
import type { OnboardingStackParamList } from './types';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

// Residence-first: school, then hall and RA, then notifications, then classes.
export function OnboardingNavigator() {
  const user = useCurrentUser();
  // People placed in a school by email domain start at their residence.
  const initialRouteName = user?.school_id ? 'ResidentVerification' : 'SchoolSelection';

  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="SchoolSelection" component={SchoolSelectionScreen} />
      <Stack.Screen name="ResidentVerification" component={ResidentVerificationScreen} />
      <Stack.Screen name="NotificationPermission" component={NotificationPermissionScreen} />
      <Stack.Screen name="ClassScheduleSetup" component={ClassScheduleSetupScreen} />
    </Stack.Navigator>
  );
}

export default OnboardingNavigator;
