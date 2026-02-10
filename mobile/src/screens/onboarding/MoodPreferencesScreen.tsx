import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ArrowLeft, Clock, Bell } from 'lucide-react-native';

import { GradientBackground, Button, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { supabase } from '../../services/supabase';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius, 
  lightTheme, 
  darkTheme,
  colors,
  LOGGING_FREQUENCIES,
  REMINDER_TIMES,
} from '../../constants';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';

type MoodPreferencesScreenNavigationProp = NativeStackNavigationProp<
  OnboardingStackParamList,
  'MoodPreferences'
>;

interface MoodPreferencesScreenProps {
  navigation: MoodPreferencesScreenNavigationProp;
}

export function MoodPreferencesScreen({ navigation }: MoodPreferencesScreenProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [frequency, setFrequency] = useState('Once a day');
  const [reminderTime, setReminderTime] = useState('20:00');
  const [secondReminderTime, setSecondReminderTime] = useState('12:00');
  const [gentleReminders, setGentleReminders] = useState(true);
  const [loading, setLoading] = useState(false);

  const showSecondTime = frequency === 'Twice a day';

  const handleContinue = async () => {
    if (!user) return;

    setLoading(true);
    try {
      await supabase.from('user_preferences').upsert({
        user_id: user.id,
        logging_frequency: frequency,
        reminder_time: reminderTime,
        second_reminder_time: showSecondTime ? secondReminderTime : null,
        gentle_reminders: gentleReminders,
      });

      navigation.navigate('Goals');
    } catch (error) {
      console.error('Error saving preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text.primary }]}>
              Mood Logging Preferences
            </Text>
            <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
              How often would you like to check in with yourself?
            </Text>
          </View>

          {/* Frequency Selection */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Logging Frequency
          </Text>
          <View style={styles.frequencyList}>
            {LOGGING_FREQUENCIES.map((freq) => (
              <TouchableOpacity
                key={freq}
                onPress={() => setFrequency(freq)}
              >
                <Card
                  variant={frequency === freq ? 'gradient' : 'default'}
                  padding="md"
                  style={styles.frequencyCard}
                >
                  <Text style={[
                    styles.frequencyText,
                    { color: frequency === freq ? colors.white : theme.text.primary }
                  ]}>
                    {freq}
                  </Text>
                </Card>
              </TouchableOpacity>
            ))}
          </View>

          {/* Reminder Time */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            <Clock size={16} color={theme.text.purple} /> Reminder Time
          </Text>
          <View style={styles.timeGrid}>
            {REMINDER_TIMES.map((time) => (
              <TouchableOpacity
                key={time.value}
                onPress={() => setReminderTime(time.value)}
                style={[
                  styles.timeButton,
                  { 
                    backgroundColor: reminderTime === time.value 
                      ? theme.text.accent 
                      : theme.background.card 
                  }
                ]}
              >
                <Text style={[
                  styles.timeText,
                  { color: reminderTime === time.value ? colors.white : theme.text.primary }
                ]}>
                  {time.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Second Reminder Time */}
          {showSecondTime && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
                Second Reminder Time
              </Text>
              <View style={styles.timeGrid}>
                {REMINDER_TIMES.map((time) => (
                  <TouchableOpacity
                    key={time.value}
                    onPress={() => setSecondReminderTime(time.value)}
                    style={[
                      styles.timeButton,
                      { 
                        backgroundColor: secondReminderTime === time.value 
                          ? theme.text.accent 
                          : theme.background.card 
                      }
                    ]}
                  >
                    <Text style={[
                      styles.timeText,
                      { color: secondReminderTime === time.value ? colors.white : theme.text.primary }
                    ]}>
                      {time.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {/* Gentle Reminders Toggle */}
          <Card variant="default" padding="md" style={styles.toggleCard}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleInfo}>
                <Bell size={20} color={theme.text.accent} />
                <View style={styles.toggleText}>
                  <Text style={[styles.toggleTitle, { color: theme.text.primary }]}>
                    Gentle Reminders
                  </Text>
                  <Text style={[styles.toggleDescription, { color: theme.text.secondary }]}>
                    Receive soft, encouraging notifications
                  </Text>
                </View>
              </View>
              <Switch
                value={gentleReminders}
                onValueChange={setGentleReminders}
                trackColor={{ false: theme.border.default, true: colors.purple[400] }}
                thumbColor={gentleReminders ? colors.purple[500] : colors.gray[300]}
              />
            </View>
          </Card>
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <Button
            title="Continue"
            onPress={handleContinue}
            loading={loading}
            fullWidth
          />
        </View>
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
    marginBottom: spacing.lg,
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: fontSize.base,
    lineHeight: 24,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.md,
    marginTop: spacing.lg,
  },
  frequencyList: {
    gap: spacing.sm,
  },
  frequencyCard: {
    marginBottom: spacing.xs,
  },
  frequencyText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  timeButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.pill,
  },
  timeText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  toggleCard: {
    marginTop: spacing.xl,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  toggleText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  toggleTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
  },
  toggleDescription: {
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
});

export default MoodPreferencesScreen;
