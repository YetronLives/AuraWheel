import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles, type LucideIcon } from 'lucide-react-native';

import { GradientBackground } from '../../components';
import { useAppStore } from '../../store';
import {
  borderRadius,
  colors,
  darkTheme,
  fontSize,
  fontWeight,
  gradients,
  lightTheme,
  spacing,
} from '../../constants';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
}

export function AuthLayout({ title, subtitle, icon: Icon = Sparkles, children }: AuthLayoutProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.header}>
              <LinearGradient
                colors={accentGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logo}
              >
                <Icon size={44} color={colors.white} />
              </LinearGradient>
              <Text style={[styles.title, { color: theme.text.accent }]} accessibilityRole="header">
                {title}
              </Text>
              {!!subtitle && <Text style={[styles.subtitle, { color: theme.text.secondary }]}>{subtitle}</Text>}
            </View>
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GradientBackground>
  );
}

export const authStyles = StyleSheet.create({
  error: { color: colors.red[500], fontSize: fontSize.sm, textAlign: 'center', marginBottom: spacing.md },
  primaryButton: { marginTop: spacing.md },
  link: { marginTop: spacing.xl, alignItems: 'center', paddingVertical: spacing.sm },
  linkText: { fontSize: fontSize.base, textAlign: 'center' },
  linkBold: { fontWeight: fontWeight.semibold },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl },
  header: { alignItems: 'center', marginBottom: spacing.xxxl },
  logo: {
    width: 88,
    height: 88,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, marginBottom: spacing.sm, textAlign: 'center' },
  subtitle: { fontSize: fontSize.base, textAlign: 'center', lineHeight: 22 },
});

export default AuthLayout;
