import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ArrowLeft, Check, Moon, Zap, Users, Heart, Brain, Target, Sparkles, BookOpen } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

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
  gradients,
  AVAILABLE_GOALS,
} from '../../constants';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';

type GoalsScreenNavigationProp = NativeStackNavigationProp<
  OnboardingStackParamList,
  'Goals'
>;

interface GoalsScreenProps {
  navigation: GoalsScreenNavigationProp;
}

const goalIcons: Record<string, typeof Moon> = {
  'Better Sleep': Moon,
  'Manage Stress': Zap,
  'Stay Focused': Target,
  'Be More Social': Users,
  'Track Emotions': Heart,
  'Build Habits': Sparkles,
  'Mindfulness': Brain,
  'Academic Success': BookOpen,
};

export function GoalsScreen({ navigation }: GoalsScreenProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const toggleGoal = (goal: string) => {
    if (selectedGoals.includes(goal)) {
      setSelectedGoals(selectedGoals.filter((g) => g !== goal));
    } else {
      setSelectedGoals([...selectedGoals, goal]);
    }
  };

  const handleContinue = async () => {
    if (!user || selectedGoals.length === 0) return;

    setLoading(true);
    try {
      await supabase
        .from('user_preferences')
        .update({ goals: selectedGoals })
        .eq('user_id', user.id);

      navigation.navigate('Privacy');
    } catch (error) {
      console.error('Error saving goals:', error);
    } finally {
      setLoading(false);
    }
  };

  const accentGradient = darkMode ? gradients.dark.card : gradients.light.card;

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
              What are your goals?
            </Text>
            <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
              Select all that apply. We'll personalize your experience based on your choices.
            </Text>
          </View>

          {/* Goals Grid */}
          <View style={styles.goalsGrid}>
            {AVAILABLE_GOALS.map((goal) => {
              const Icon = goalIcons[goal] || Sparkles;
              const isSelected = selectedGoals.includes(goal);
              
              return (
                <TouchableOpacity
                  key={goal}
                  onPress={() => toggleGoal(goal)}
                  style={styles.goalWrapper}
                >
                  {isSelected ? (
                    <LinearGradient
                      colors={accentGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.goalCard}
                    >
                      <View style={styles.goalContent}>
                        <View style={styles.checkBadge}>
                          <Check size={12} color={colors.white} />
                        </View>
                        <Icon size={28} color={colors.white} />
                        <Text style={[styles.goalText, { color: colors.white }]}>
                          {goal}
                        </Text>
                      </View>
                    </LinearGradient>
                  ) : (
                    <View style={[styles.goalCard, { backgroundColor: theme.background.card }]}>
                      <View style={styles.goalContent}>
                        <Icon size={28} color={theme.text.accent} />
                        <Text style={[styles.goalText, { color: theme.text.primary }]}>
                          {goal}
                        </Text>
                      </View>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Selection Count */}
          <Text style={[styles.selectionCount, { color: theme.text.secondary }]}>
            {selectedGoals.length} goal{selectedGoals.length !== 1 ? 's' : ''} selected
          </Text>
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <Button
            title="Continue"
            onPress={handleContinue}
            loading={loading}
            disabled={selectedGoals.length === 0}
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
  goalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  goalWrapper: {
    width: '47%',
    marginBottom: spacing.sm,
  },
  goalCard: {
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    aspectRatio: 1,
    justifyContent: 'center',
  },
  goalContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    position: 'absolute',
    top: -spacing.xs,
    right: -spacing.xs,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.green[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  selectionCount: {
    textAlign: 'center',
    marginTop: spacing.xl,
    fontSize: fontSize.base,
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

export default GoalsScreen;
