import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Building, CalendarDays, HeartHandshake } from 'lucide-react-native';

import { Button, Card } from '../../components';
import { useAppStore } from '../../store';
import { APP_NAME, darkTheme, fontSize, fontWeight, lightTheme, spacing, borderRadius } from '../../constants';
import type { AuthScreenProps } from '../../navigation/types';
import { AuthLayout, authStyles } from './AuthLayout';

const FEATURES = [
  {
    icon: Building,
    title: 'Your residence community',
    description: 'Announcements, events and your RA, all in one place',
  },
  {
    icon: CalendarDays,
    title: 'Groups and events',
    description: 'Find study groups and things happening in your hall',
  },
  {
    icon: HeartHandshake,
    title: 'Support when you need it',
    description: 'Quick check-ins, calming activities and campus resources',
  },
];

export function WelcomeScreen({ navigation }: AuthScreenProps<'Welcome'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  return (
    <AuthLayout title={`Welcome to ${APP_NAME}`} subtitle="Residence life for your campus">
      <View style={styles.features}>
        {FEATURES.map(({ icon: Icon, title, description }) => (
          <Card key={title} variant="default" padding="md">
            <View style={styles.feature}>
              <View style={[styles.iconWrap, { backgroundColor: theme.background.card }]}>
                <Icon size={22} color={theme.text.accent} />
              </View>
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: theme.text.primary }]}>{title}</Text>
                <Text style={[styles.featureDescription, { color: theme.text.secondary }]}>{description}</Text>
              </View>
            </View>
          </Card>
        ))}
      </View>

      <Button title="Create an account" onPress={() => navigation.navigate('SignUp')} fullWidth />
      <TouchableOpacity
        onPress={() => navigation.navigate('Login')}
        style={authStyles.link}
        accessibilityRole="button"
      >
        <Text style={[authStyles.linkText, { color: theme.text.secondary }]}>
          Already have an account?{' '}
          <Text style={[authStyles.linkBold, { color: theme.text.accent }]}>Sign in</Text>
        </Text>
      </TouchableOpacity>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  features: { gap: spacing.md, marginBottom: spacing.xxl },
  feature: { flexDirection: 'row', alignItems: 'center' },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.lg,
  },
  featureText: { flex: 1 },
  featureTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: 2 },
  featureDescription: { fontSize: fontSize.sm },
});

export default WelcomeScreen;
