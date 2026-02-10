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
import { ArrowLeft, Shield, Brain, BarChart3, Lock } from 'lucide-react-native';

import { GradientBackground, Button, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { supabase } from '../../services/supabase';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  lightTheme, 
  darkTheme,
  colors,
} from '../../constants';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';

type PrivacyScreenNavigationProp = NativeStackNavigationProp<
  OnboardingStackParamList,
  'Privacy'
>;

interface PrivacyScreenProps {
  navigation: PrivacyScreenNavigationProp;
}

export function PrivacyScreen({ navigation }: PrivacyScreenProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [aiInsights, setAiInsights] = useState(true);
  const [anonymizedAnalysis, setAnonymizedAnalysis] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (!user) return;

    setLoading(true);
    try {
      await supabase
        .from('user_preferences')
        .update({ 
          ai_insights: aiInsights, 
          anonymized_analysis: anonymizedAnalysis 
        })
        .eq('user_id', user.id);

      navigation.navigate('ClassScheduleSetup');
    } catch (error) {
      console.error('Error saving privacy settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const privacyOptions = [
    {
      icon: Brain,
      title: 'AI-Powered Insights',
      description: 'Allow our AI to analyze your mood patterns and provide personalized recommendations.',
      value: aiInsights,
      onChange: setAiInsights,
    },
    {
      icon: BarChart3,
      title: 'Anonymized Campus Analysis',
      description: 'Contribute anonymized data to help improve campus mental health resources.',
      value: anonymizedAnalysis,
      onChange: setAnonymizedAnalysis,
    },
  ];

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
            <View style={[styles.iconWrapper, { backgroundColor: theme.background.card }]}>
              <Shield size={32} color={theme.text.accent} />
            </View>
            <Text style={[styles.title, { color: theme.text.primary }]}>
              Privacy & Data Control
            </Text>
            <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
              You're in control. Choose how your data is used to personalize your experience.
            </Text>
          </View>

          {/* Privacy Options */}
          {privacyOptions.map((option, index) => {
            const Icon = option.icon;
            return (
              <Card key={index} variant="default" padding="lg" style={styles.optionCard}>
                <View style={styles.optionHeader}>
                  <View style={[styles.optionIcon, { backgroundColor: theme.background.card }]}>
                    <Icon size={24} color={theme.text.accent} />
                  </View>
                  <Switch
                    value={option.value}
                    onValueChange={option.onChange}
                    trackColor={{ false: theme.border.default, true: colors.purple[400] }}
                    thumbColor={option.value ? colors.purple[500] : colors.gray[300]}
                  />
                </View>
                <Text style={[styles.optionTitle, { color: theme.text.primary }]}>
                  {option.title}
                </Text>
                <Text style={[styles.optionDescription, { color: theme.text.secondary }]}>
                  {option.description}
                </Text>
              </Card>
            );
          })}

          {/* Privacy Notice */}
          <Card variant="default" padding="md" style={styles.noticeCard}>
            <View style={styles.noticeContent}>
              <Lock size={20} color={theme.text.accent} />
              <Text style={[styles.noticeText, { color: theme.text.secondary }]}>
                Your data is encrypted and never shared with third parties. You can change these settings at any time in your profile.
              </Text>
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
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  iconWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: fontSize.base,
    lineHeight: 24,
    textAlign: 'center',
  },
  optionCard: {
    marginBottom: spacing.lg,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  optionDescription: {
    fontSize: fontSize.sm,
    lineHeight: 20,
  },
  noticeCard: {
    marginTop: spacing.md,
  },
  noticeContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  noticeText: {
    flex: 1,
    fontSize: fontSize.sm,
    lineHeight: 20,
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

export default PrivacyScreen;
