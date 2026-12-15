import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, Heart, LifeBuoy, MessageCircle, Settings, TrendingUp, Wind, type LucideIcon } from 'lucide-react-native';

import { Card, GradientBackground } from '../../components';
import { useAppStore } from '../../store';
import { useCurrentUser } from '../../api/profile';
import { todaysMood, useRecentMoods } from '../../api/wellness';
import { borderRadius, colors, darkTheme, fontSize, fontWeight, gradients, lightTheme, spacing } from '../../constants';

type ToolScreen = 'Insights' | 'Unwind' | 'AIAssistant';

export function WellnessScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const user = useCurrentUser();
  const moods = useRecentMoods();
  const today = todaysMood(moods.data);
  const recent = (moods.data ?? []).slice(0, 5);

  const tools: { title: string; description: string; icon: LucideIcon; screen: ToolScreen; gradient: readonly [string, string, ...string[]] }[] = [
    {
      title: 'Unwind',
      description: 'Breathing, focus and calming activities',
      icon: Wind,
      screen: 'Unwind',
      gradient: darkMode ? gradients.wellness.balance.dark : gradients.wellness.balance.light,
    },
    {
      title: 'Your patterns',
      description: 'See how your check-ins change over time',
      icon: TrendingUp,
      screen: 'Insights',
      gradient: darkMode ? gradients.wellness.focus.dark : gradients.wellness.focus.light,
    },
    {
      title: 'Talk it through',
      description: 'Chat with the Campaura assistant',
      icon: MessageCircle,
      screen: 'AIAssistant',
      gradient: darkMode ? gradients.wellness.social.dark : gradients.wellness.social.light,
    },
  ];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: theme.text.primary }]} accessibilityRole="header">
              Wellbeing
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('WellbeingSettings')}
              accessibilityRole="button"
              accessibilityLabel="Wellbeing settings"
              hitSlop={12}
            >
              <Settings size={22} color={theme.text.secondary} />
            </TouchableOpacity>
          </View>
          <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
            A space to check in with yourself, {user?.name?.split(' ')[0] || 'friend'}.
          </Text>

          <LinearGradient
            colors={darkMode ? gradients.dark.card : gradients.light.card}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ctaCard}
          >
            <View style={styles.ctaRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.ctaTitle, { color: theme.text.purple }]}>
                  {today ? `Today you felt ${today.secondary_emotion?.toLowerCase() ?? today.primary_emotion.toLowerCase()}` : 'How are you feeling?'}
                </Text>
                <Text style={[styles.ctaSubtitle, { color: theme.text.secondary }]}>
                  {today ? 'Feelings change. Check in again any time.' : 'A quick check-in takes about 10 seconds.'}
                </Text>
              </View>
              <Heart size={32} color={colors.pink[400]} />
            </View>
            {recent.length > 0 && (
              <View style={styles.recentRow} accessibilityLabel="Recent check-ins">
                {recent.map((m) => (
                  <View key={m.id} style={[styles.recentChip, { backgroundColor: theme.background.cardSolid }]}>
                    <Text style={[styles.recentText, { color: theme.text.secondary }]}>{m.secondary_emotion ?? m.primary_emotion}</Text>
                  </View>
                ))}
              </View>
            )}
            <TouchableOpacity
              style={[styles.ctaButton, { backgroundColor: theme.background.cardSolid }]}
              onPress={() => navigation.navigate('EmotionWheel')}
              accessibilityRole="button"
            >
              <Text style={[styles.ctaButtonText, { color: theme.text.accent }]}>Check in</Text>
            </TouchableOpacity>
          </LinearGradient>

          {tools.map(({ title, description, icon: Icon, screen, gradient }) => (
            <TouchableOpacity key={title} onPress={() => navigation.navigate(screen)} accessibilityRole="button">
              <Card variant="default" padding="md" style={styles.linkCard}>
                <View style={styles.linkRow}>
                  <LinearGradient colors={gradient} style={styles.linkIcon}>
                    <Icon size={22} color={colors.white} />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.linkTitle, { color: theme.text.primary }]}>{title}</Text>
                    <Text style={[styles.linkDescription, { color: theme.text.secondary }]}>{description}</Text>
                  </View>
                  <ChevronRight size={20} color={theme.text.muted} />
                </View>
              </Card>
            </TouchableOpacity>
          ))}

          <Card variant="default" padding="lg" style={styles.supportCard}>
            <View style={styles.linkRow}>
              <LifeBuoy size={24} color={colors.red[400]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.linkTitle, { color: theme.text.primary }]}>Need support now?</Text>
                <Text style={[styles.linkDescription, { color: theme.text.secondary }]}>
                  Call or text 988 any time, or reach your campus counseling center.
                </Text>
              </View>
            </View>
            <View style={styles.supportActions}>
              <TouchableOpacity
                style={[styles.supportButton, { backgroundColor: colors.red[500] }]}
                onPress={() => Linking.openURL('tel:988')}
                accessibilityRole="button"
                accessibilityLabel="Call 988"
              >
                <Text style={styles.supportButtonText}>Call 988</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.supportButton, { backgroundColor: theme.background.cardSolid }]}
                onPress={() => navigation.navigate('MainTabs', { screen: 'Resources' })}
                accessibilityRole="button"
              >
                <Text style={[styles.supportButtonText, { color: theme.text.accent }]}>Campus resources</Text>
              </TouchableOpacity>
            </View>
          </Card>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.xl, paddingBottom: 100 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold },
  subtitle: { fontSize: fontSize.base, marginTop: spacing.xs, marginBottom: spacing.xl },
  ctaCard: { borderRadius: borderRadius.card, padding: spacing.xl, marginBottom: spacing.xl },
  ctaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  ctaTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  ctaSubtitle: { fontSize: fontSize.base },
  recentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.lg },
  recentChip: { paddingVertical: 4, paddingHorizontal: spacing.sm, borderRadius: borderRadius.pill },
  recentText: { fontSize: fontSize.xs },
  ctaButton: { paddingVertical: spacing.md, borderRadius: borderRadius.button, alignItems: 'center' },
  ctaButtonText: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  linkCard: { marginBottom: spacing.md },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  linkIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  linkTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: 2 },
  linkDescription: { fontSize: fontSize.sm },
  supportCard: { marginTop: spacing.md },
  supportActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  supportButton: { flex: 1, paddingVertical: spacing.md, borderRadius: borderRadius.button, alignItems: 'center' },
  supportButtonText: { color: colors.white, fontSize: fontSize.base, fontWeight: fontWeight.semibold },
});

export default WellnessScreen;
