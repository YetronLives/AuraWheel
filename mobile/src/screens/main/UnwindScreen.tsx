import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Wind, Palette, Sprout, Target, ArrowLeft } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Card } from '../../components';
import { useAppStore } from '../../store';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius,
  lightTheme, 
  darkTheme,
  colors,
  gradients,
} from '../../constants';
import type { RootStackParamList } from '../../navigation/types';

interface Activity {
  id: string;
  title: string;
  description: string;
  duration: string;
  icon: typeof Wind;
  gradient: readonly [string, string];
  screen: keyof RootStackParamList;
}

export function UnwindScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  const activities: Activity[] = [
    {
      id: 'breathing',
      title: 'Breathing Rhythm Activity',
      description: 'Calm your mind with guided breathing exercises',
      duration: '5-10 min',
      icon: Wind,
      gradient: darkMode ? gradients.wellness.mood.dark : gradients.wellness.mood.light,
      screen: 'BreathingActivity',
    },
    {
      id: 'colors',
      title: 'Soothing Colors',
      description: 'Relax with calming color meditation',
      duration: '3-5 min',
      icon: Palette,
      gradient: darkMode ? gradients.wellness.sleep.dark : gradients.wellness.sleep.light,
      screen: 'SoothingColors',
    },
    {
      id: 'focus',
      title: 'Focus Sort',
      description: 'Prioritize your tasks and clear your mind',
      duration: '5 min',
      icon: Target,
      gradient: darkMode ? gradients.wellness.focus.dark : gradients.wellness.focus.light,
      screen: 'FocusSort',
    },
    {
      id: 'mindful',
      title: 'Mindful Taps',
      description: 'A simple tapping exercise to ground yourself',
      duration: '2-3 min',
      icon: Sprout,
      gradient: darkMode ? gradients.wellness.energy.dark : gradients.wellness.energy.light,
      screen: 'MindfulTaps',
    },
  ];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text.primary }]}>
            Time to Unwind
          </Text>
          <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
            Choose an activity to help you relax and recharge
          </Text>

          <View style={styles.activitiesGrid}>
            {activities.map((activity) => {
              const Icon = activity.icon;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={activity.id}
                  onPress={() => navigation.navigate(activity.screen as any)}
                  style={styles.activityWrapper}
                >
                  <LinearGradient
                    colors={activity.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.activityCard}
                  >
                    <View style={styles.iconWrapper}>
                      <Icon size={32} color={colors.white} />
                    </View>
                    <Text style={styles.activityTitle}>{activity.title}</Text>
                    <Text style={styles.activityDescription}>
                      {activity.description}
                    </Text>
                    <View style={styles.durationBadge}>
                      <Text style={styles.durationText}>{activity.duration}</Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Quick Tips */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Quick Tips
          </Text>
          <Card variant="default" padding="lg">
            <Text style={[styles.tipText, { color: theme.text.primary }]}>
              💡 Taking even 2 minutes for yourself can make a big difference in your day.
            </Text>
          </Card>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: 120,
  },
  backButton: {
    marginBottom: spacing.md,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: fontSize.base,
    marginBottom: spacing.xl,
  },
  activitiesGrid: {
    gap: spacing.lg,
  },
  activityWrapper: {
    width: '100%',
  },
  activityCard: {
    padding: spacing.xl,
    borderRadius: borderRadius.card,
  },
  iconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  activityTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    color: colors.white,
    marginBottom: spacing.xs,
  },
  activityDescription: {
    fontSize: fontSize.sm,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: spacing.md,
  },
  durationBadge: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: borderRadius.pill,
  },
  durationText: {
    fontSize: fontSize.sm,
    color: colors.white,
    fontWeight: fontWeight.medium,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  tipText: {
    fontSize: fontSize.base,
    lineHeight: 24,
  },
});

export default UnwindScreen;
