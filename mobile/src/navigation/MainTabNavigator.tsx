import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Home, TrendingUp, Target, BookOpen, Wind } from 'lucide-react-native';

import { useAppStore } from '../store';
import { lightTheme, darkTheme, borderRadius } from '../constants';

// Import screens
import HomeScreen from '../screens/main/HomeScreen';
import InsightsScreen from '../screens/main/InsightsScreen';
import EmotionWheelScreen from '../screens/main/EmotionWheelScreen';
import ResourcesScreen from '../screens/main/ResourcesScreen';
import UnwindScreen from '../screens/main/UnwindScreen';

export type MainTabParamList = {
  Home: undefined;
  Insights: undefined;
  Wheel: undefined;
  Resources: undefined;
  Unwind: undefined;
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
        name="Insights"
        component={InsightsScreen}
        options={{
          tabBarIcon: ({ color, size }) => <TrendingUp size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Wheel"
        component={EmotionWheelScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Target size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Resources"
        component={ResourcesScreen}
        options={{
          tabBarIcon: ({ color, size }) => <BookOpen size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Unwind"
        component={UnwindScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Wind size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({});

export default MainTabNavigator;
