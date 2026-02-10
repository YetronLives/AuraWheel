import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ArrowLeft, Plus, X, Clock, Calendar } from 'lucide-react-native';

import { GradientBackground, Button, Input, Card } from '../../components';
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
  DAYS_OF_WEEK,
} from '../../constants';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { ClassSchedule } from '../../types';

type ClassScheduleSetupScreenNavigationProp = NativeStackNavigationProp<
  OnboardingStackParamList,
  'ClassScheduleSetup'
>;

interface ClassScheduleSetupScreenProps {
  navigation: ClassScheduleSetupScreenNavigationProp;
}

export function ClassScheduleSetupScreen({ navigation }: ClassScheduleSetupScreenProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const { user, setOnboardingComplete } = useAuthStore();
  const { setClassSchedule } = useAppStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [classes, setClasses] = useState<Omit<ClassSchedule, 'user_id'>[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [newClass, setNewClass] = useState({
    name: '',
    days: [] as string[],
    startTime: '09:00',
    endTime: '10:00',
  });
  const [loading, setLoading] = useState(false);

  const toggleDay = (day: string) => {
    if (newClass.days.includes(day)) {
      setNewClass({ ...newClass, days: newClass.days.filter((d) => d !== day) });
    } else {
      setNewClass({ ...newClass, days: [...newClass.days, day] });
    }
  };

  const addClass = () => {
    if (!newClass.name || newClass.days.length === 0) return;

    const classItem: Omit<ClassSchedule, 'user_id'> = {
      id: Date.now().toString(),
      name: newClass.name,
      days: newClass.days,
      start_time: newClass.startTime,
      end_time: newClass.endTime,
    };

    setClasses([...classes, classItem]);
    setNewClass({ name: '', days: [], startTime: '09:00', endTime: '10:00' });
    setShowModal(false);
  };

  const removeClass = (id: string) => {
    setClasses(classes.filter((c) => c.id !== id));
  };

  const handleContinue = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Save classes to database
      if (classes.length > 0) {
        const classesToInsert = classes.map((c) => ({
          ...c,
          user_id: user.id,
        }));
        
        await supabase.from('class_schedules').insert(classesToInsert);
      }

      // Update local state
      setClassSchedule(classes.map((c) => ({ ...c, user_id: user.id })));
      
      // Setting onboarding complete will automatically navigate to MainTabs
      // (handled by AppNavigator's conditional rendering)
      setOnboardingComplete(true);
    } catch (error) {
      console.error('Error saving schedule:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    // Setting onboarding complete will automatically navigate to MainTabs
    setOnboardingComplete(true);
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
              Add Your Class Schedule
            </Text>
            <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
              We'll help you find the best times for wellness activities based on your schedule.
            </Text>
          </View>

          {/* Class List */}
          {classes.length > 0 && (
            <View style={styles.classList}>
              {classes.map((classItem) => (
                <Card key={classItem.id} variant="default" padding="md" style={styles.classCard}>
                  <View style={styles.classHeader}>
                    <Text style={[styles.className, { color: theme.text.primary }]}>
                      {classItem.name}
                    </Text>
                    <TouchableOpacity onPress={() => removeClass(classItem.id)}>
                      <X size={20} color={theme.text.muted} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.classDetails}>
                    <View style={styles.detailRow}>
                      <Calendar size={16} color={theme.text.accent} />
                      <Text style={[styles.detailText, { color: theme.text.secondary }]}>
                        {classItem.days.join(', ')}
                      </Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Clock size={16} color={theme.text.accent} />
                      <Text style={[styles.detailText, { color: theme.text.secondary }]}>
                        {classItem.start_time} - {classItem.end_time}
                      </Text>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          )}

          {/* Add Class Button */}
          <TouchableOpacity 
            onPress={() => setShowModal(true)}
            style={[styles.addButton, { borderColor: theme.text.accent }]}
          >
            <Plus size={24} color={theme.text.accent} />
            <Text style={[styles.addButtonText, { color: theme.text.accent }]}>
              Add a Class
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <Button
            title="Continue"
            onPress={handleContinue}
            loading={loading}
            fullWidth
          />
          <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
            <Text style={[styles.skipText, { color: theme.text.secondary }]}>
              Skip for now
            </Text>
          </TouchableOpacity>
        </View>

        {/* Add Class Modal */}
        <Modal
          visible={showModal}
          animationType="slide"
          transparent
          onRequestClose={() => setShowModal(false)}
        >
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalOverlay}
          >
            <ScrollView 
              contentContainerStyle={styles.modalScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              <View style={[styles.modalContent, { backgroundColor: theme.background.cardSolid }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: theme.text.primary }]}>
                    Add Class
                  </Text>
                  <TouchableOpacity onPress={() => setShowModal(false)}>
                    <X size={24} color={theme.text.primary} />
                  </TouchableOpacity>
                </View>

                <Input
                  value={newClass.name}
                  onChangeText={(text) => setNewClass({ ...newClass, name: text })}
                  placeholder="Class name (e.g., Introduction to Psychology)"
                  label="Class Name"
                />

                <Text style={[styles.label, { color: theme.text.secondary }]}>
                  Days
                </Text>
                <View style={styles.daysGrid}>
                  {DAYS_OF_WEEK.map((day) => (
                    <TouchableOpacity
                      key={day}
                      onPress={() => toggleDay(day)}
                      style={[
                        styles.dayButton,
                        {
                          backgroundColor: newClass.days.includes(day)
                            ? theme.text.accent
                            : theme.background.card,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayButtonText,
                          {
                            color: newClass.days.includes(day)
                              ? colors.white
                              : theme.text.primary,
                          },
                        ]}
                      >
                        {day.substring(0, 3)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.timeRow}>
                  <View style={styles.timeInput}>
                    <Input
                      value={newClass.startTime}
                      onChangeText={(text) => setNewClass({ ...newClass, startTime: text })}
                      placeholder="09:00"
                      label="Start Time"
                    />
                  </View>
                  <View style={styles.timeInput}>
                    <Input
                      value={newClass.endTime}
                      onChangeText={(text) => setNewClass({ ...newClass, endTime: text })}
                      placeholder="10:00"
                      label="End Time"
                    />
                  </View>
                </View>

                <Button
                  title="Add Class"
                  onPress={addClass}
                  disabled={!newClass.name || newClass.days.length === 0}
                  fullWidth
                />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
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
    paddingBottom: 150,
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
  classList: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  classCard: {},
  classHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  className: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  classDetails: {
    gap: spacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailText: {
    fontSize: fontSize.sm,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: borderRadius.xl,
    gap: spacing.sm,
  },
  addButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  skipButton: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  skipText: {
    fontSize: fontSize.base,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  modalTitle: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.sm,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  dayButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
  },
  dayButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  timeRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  timeInput: {
    flex: 1,
  },
});

export default ClassScheduleSetupScreen;
