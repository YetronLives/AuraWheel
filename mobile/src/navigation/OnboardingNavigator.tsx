import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Import screens
import SchoolSelectionScreen from '../screens/onboarding/SchoolSelectionScreen';
import ResidentVerificationScreen from '../screens/onboarding/ResidentVerificationScreen';
import MoodPreferencesScreen from '../screens/onboarding/MoodPreferencesScreen';
import GoalsScreen from '../screens/onboarding/GoalsScreen';
import PrivacyScreen from '../screens/onboarding/PrivacyScreen';
import ClassScheduleSetupScreen from '../screens/onboarding/ClassScheduleSetupScreen';

export type OnboardingStackParamList = {
  SchoolSelection: undefined;
  ResidentVerification: undefined;
  MoodPreferences: undefined;
  Goals: undefined;
  Privacy: undefined;
  ClassScheduleSetup: undefined;
};

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export function OnboardingNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="SchoolSelection" component={SchoolSelectionScreen} />
      <Stack.Screen name="ResidentVerification" component={ResidentVerificationScreen} />
      <Stack.Screen name="MoodPreferences" component={MoodPreferencesScreen} />
      <Stack.Screen name="Goals" component={GoalsScreen} />
      <Stack.Screen name="Privacy" component={PrivacyScreen} />
      <Stack.Screen name="ClassScheduleSetup" component={ClassScheduleSetupScreen} />
    </Stack.Navigator>
  );
}

export default OnboardingNavigator;
