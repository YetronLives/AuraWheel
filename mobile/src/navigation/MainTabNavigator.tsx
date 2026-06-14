import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, Users, Heart, BookOpen } from 'lucide-react-native';

import { useAppStore } from '../store';
import { lightTheme, darkTheme, borderRadius } from '../constants';

// Import screens
import HomeScreen from '../screens/main/HomeScreen';
import CommunityScreen from '../screens/main/CommunityScreen';
import WellnessScreen from '../screens/main/WellnessScreen';
import ResourcesScreen from '../screens/main/ResourcesScreen';

export type MainTabParamList = {
  Home: undefined;
  Community: undefined;
  Wellness: undefined;
  Resources: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabNavigator() {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: theme.nav.background,
          borderTopColor: theme.border.light,
          borderTopWidth: 1,
          borderTopLeftRadius: borderRadius.card,
          borderTopRightRadius: borderRadius.card,
          height: 80,
          paddingBottom: 20,
          paddingTop: 10,
        },
        tabBarActiveTintColor: theme.nav.active,
        tabBarInactiveTintColor: theme.nav.inactive,
        tabBarLabelStyle: {
          fontSize: 10,
          marginTop: 4,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Community"
        component={CommunityScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Wellness"
        component={WellnessScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Heart size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Resources"
        component={ResourcesScreen}
        options={{
          tabBarIcon: ({ color, size }) => <BookOpen size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default MainTabNavigator;
