import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Home, TrendingUp, Target, BookOpen, Wind } from 'lucide-react-native';
import { useAppStore } from '../store';
import { borderRadius, fontSize, spacing, lightTheme, darkTheme } from '../constants';

type TabName = 'Home' | 'Insights' | 'Wheel' | 'Resources' | 'Unwind';

interface BottomNavProps {
  currentTab: TabName;
  onTabPress: (tab: TabName) => void;
}

const tabs: { name: TabName; icon: typeof Home; label: string }[] = [
  { name: 'Home', icon: Home, label: 'Home' },
  { name: 'Insights', icon: TrendingUp, label: 'Insights' },
  { name: 'Wheel', icon: Target, label: 'Wheel' },
  { name: 'Resources', icon: BookOpen, label: 'Resources' },
  { name: 'Unwind', icon: Wind, label: 'Unwind' },
];

export function BottomNav({ currentTab, onTabPress }: BottomNavProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  return (
    <View style={styles.container}>
      <BlurView
        intensity={90}
        tint={darkMode ? 'dark' : 'light'}
        style={[
          styles.blurContainer,
          {
            backgroundColor: theme.nav.background,
            borderTopColor: theme.border.light,
          },
        ]}
      >
        <View style={styles.tabContainer}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.name;
            
            return (
              <TouchableOpacity
                key={tab.name}
                onPress={() => onTabPress(tab.name)}
                style={styles.tab}
                activeOpacity={0.7}
              >
                <Icon
                  size={24}
                  color={isActive ? theme.nav.active : theme.nav.inactive}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: isActive ? theme.nav.active : theme.nav.inactive,
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  blurContainer: {
    borderTopWidth: 1,
    borderTopLeftRadius: borderRadius.card,
    borderTopRightRadius: borderRadius.card,
    overflow: 'hidden',
  },
  tabContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: spacing.md,
    paddingBottom: spacing.xl, // Extra padding for safe area
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 60,
  },
  tabLabel: {
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
  },
});

export default BottomNav;
