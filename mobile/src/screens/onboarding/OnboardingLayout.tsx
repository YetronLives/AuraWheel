import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';

import { Button, GradientBackground } from '../../components';
import { useAppStore } from '../../store';
import { darkTheme, fontSize, fontWeight, lightTheme, spacing } from '../../constants';

const TOTAL_STEPS = 4;

interface OnboardingLayoutProps {
  step: number;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  primaryLabel: string;
  onPrimary: () => void;
  primaryDisabled?: boolean;
  primaryLoading?: boolean;
  skipLabel?: string;
  onSkip?: () => void;
  error?: string | null;
  children?: React.ReactNode;
}

export function OnboardingLayout({
  step,
  title,
  subtitle,
  onBack,
  primaryLabel,
  onPrimary,
  primaryDisabled,
  primaryLoading,
  skipLabel = 'Skip for now',
  onSkip,
  error,
  children,
}: OnboardingLayoutProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.topRow}>
            {onBack ? (
              <TouchableOpacity onPress={onBack} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
                <ArrowLeft size={24} color={theme.text.primary} />
              </TouchableOpacity>
            ) : (
              <View style={{ width: 24 }} />
            )}
            <Text style={[styles.step, { color: theme.text.muted }]}>
              Step {step} of {TOTAL_STEPS}
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: theme.background.card }]}>
            <View
              style={[styles.progressFill, { width: `${(step / TOTAL_STEPS) * 100}%`, backgroundColor: theme.text.accent }]}
            />
          </View>

          <Text style={[styles.title, { color: theme.text.primary }]} accessibilityRole="header">
            {title}
          </Text>
          {!!subtitle && <Text style={[styles.subtitle, { color: theme.text.secondary }]}>{subtitle}</Text>}

          {children}
        </ScrollView>

        <View style={styles.footer}>
          {!!error && (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          )}
          <Button title={primaryLabel} onPress={onPrimary} disabled={primaryDisabled} loading={primaryLoading} fullWidth />
          {onSkip && (
            <TouchableOpacity onPress={onSkip} style={styles.skip} accessibilityRole="button">
              <Text style={[styles.skipText, { color: theme.text.secondary }]}>{skipLabel}</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.xl, paddingBottom: 180 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  step: { fontSize: fontSize.sm },
  progressTrack: { height: 4, borderRadius: 2, marginBottom: spacing.xl, overflow: 'hidden' },
  progressFill: { height: 4, borderRadius: 2 },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, marginBottom: spacing.sm },
  subtitle: { fontSize: fontSize.base, lineHeight: 22, marginBottom: spacing.xl },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: spacing.xl, paddingBottom: spacing.xxxl },
  error: { color: '#ef4444', fontSize: fontSize.sm, textAlign: 'center', marginBottom: spacing.md },
  skip: { alignItems: 'center', marginTop: spacing.md, paddingVertical: spacing.xs },
  skipText: { fontSize: fontSize.base },
});

export default OnboardingLayout;
