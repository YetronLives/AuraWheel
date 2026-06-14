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
import { Heart, Target, TrendingUp, Wind, ChevronRight, MessageCircle } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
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
import { RootStackParamList } from '../../navigation/AppNavigator';

export function WellnessScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const { currentWellness, moodLogs } = useAppStore();
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const hasLoggedMood = moodLogs && moodLogs.length > 0;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;
  const cardGradient = darkMode ? gradients.dark.card : gradients.light.card;

  const wellnessAreas = [
    { name: 'Mood', value: hasLoggedMood ? currentWellness?.mood_score ?? 0 : 0, gradient: darkMode ? gradients.wellness.mood.dark : gradients.wellness.mood.light },
    { name: 'Sleep', value: hasLoggedMood ? currentWellness?.sleep_score ?? 0 : 0, gradient: darkMode ? gradients.wellness.sleep.dark : gradients.wellness.sleep.light },
    { name: 'Social', value: hasLoggedMood ? currentWellness?.social_score ?? 0 : 0, gradient: darkMode ? gradients.wellness.social.dark : gradients.wellness.social.light },
    { name: 'Energy', value: hasLoggedMood ? currentWellness?.energy_score ?? 0 : 0, gradient: darkMode ? gradients.wellness.energy.dark : gradients.wellness.energy.light },
    { name: 'Focus', value: hasLoggedMood ? currentWellness?.focus_score ?? 0 : 0, gradient: darkMode ? gradients.wellness.focus.dark : gradients.wellness.focus.light },
    { name: 'Stress', value: hasLoggedMood ? currentWellness?.stress_score ?? 0 : 0, gradient: darkMode ? gradients.wellness.stress.dark : gradients.wellness.stress.light },
    { name: 'Balance', value: hasLoggedMood ? currentWellness?.balance_score ?? 0 : 0, gradient: darkMode ? gradients.wellness.balance.dark : gradients.wellness.balance.light },
  ];

  const links = [
    {
      title: 'Daily Check-in',
      description: 'Log how you feel on the emotion wheel',
      icon: Target,
      screen: 'EmotionWheel' as const,
      gradient: darkMode ? gradients.wellness.mood.dark : gradients.wellness.mood.light,
    },
    {
      title: 'Insights',
      description: 'See your mood trends over time',
      icon: TrendingUp,
      screen: 'Insights' as const,
      gradient: darkMode ? gradients.wellness.focus.dark : gradients.wellness.focus.light,
    },
    {
      title: 'Unwind',
      description: 'Breathing, focus and calming activities',
      icon: Wind,
      screen: 'Unwind' as const,
      gradient: darkMode ? gradients.wellness.balance.dark : gradients.wellness.balance.light,
    },
  ];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.title, { color: theme.text.primary }]}>Wellness</Text>
          <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
            A private space to check in with yourself, {user?.name?.split(' ')[0] || 'friend'}.
          </Text>

          {/* Check-in CTA */}
          <LinearGradient
            colors={cardGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ctaCard}
          >
            <View style={styles.ctaRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.ctaTitle, { color: theme.text.purple }]}>
                  How are you feeling today?
                </Text>
                <Text style={[styles.ctaSubtitle, { color: theme.text.secondary }]}>
                  Take a moment for a quick check-in.
                </Text>
              </View>
              <Heart size={32} color={colors.pink[400]} />
            </View>
            <TouchableOpacity
              style={[styles.ctaButton, { backgroundColor: theme.background.cardSolid }]}
              onPress={() => navigation.navigate('EmotionWheel')}
            >
              <Text style={[styles.ctaButtonText, { color: theme.text.accent }]}>
                Open Emotion Wheel
              </Text>
            </TouchableOpacity>
          </LinearGradient>

          {/* Wellness Wheel */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Your Wellness Wheel
          </Text>
          <Card variant="default" style={styles.wellnessCard}>
            <View style={styles.wheelContainer}>
              <View style={[styles.wheelBorder, { borderColor: darkMode ? colors.indigo[900] : colors.purple[100] }]}>
                {wellnessAreas.map((area, index) => {
                  const angle = (index * 360) / wellnessAreas.length;
                  const radius = 45;
                  const x = 50 + radius * Math.cos((angle * Math.PI) / 180);
                  const y = 50 + radius * Math.sin((angle * Math.PI) / 180);
                  return (
                    <View
                      key={area.name}
                      style={[styles.wellnessNode, { left: `${x}%`, top: `${y}%` }]}
                    >
                      <LinearGradient colors={area.gradient} style={styles.nodeGradient}>
                        <Text style={styles.nodeValue}>{area.value}%</Text>
                      </LinearGradient>
                      <Text style={[styles.nodeLabel, { color: theme.text.secondary }]}>
                        {area.name}
                      </Text>
                    </View>
                  );
                })}
                <View style={styles.wheelCenter}>
                  <LinearGradient colors={accentGradient} style={styles.centerGradient}>
                    <Heart size={32} color={colors.white} />
                  </LinearGradient>
                </View>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.aiButton, { backgroundColor: theme.button.primary }]}
              onPress={() => navigation.navigate('AIAssistant')}
            >
              <MessageCircle size={18} color={colors.white} />
              <Text style={styles.aiButtonText}>Chat with AI Assistant</Text>
            </TouchableOpacity>
          </Card>

          {/* Wellness tools */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Tools</Text>
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <TouchableOpacity key={link.title} onPress={() => navigation.navigate(link.screen)}>
                <Card variant="default" padding="md" style={styles.linkCard}>
                  <View style={styles.linkRow}>
                    <LinearGradient colors={link.gradient} style={styles.linkIcon}>
                      <Icon size={22} color={colors.white} />
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.linkTitle, { color: theme.text.primary }]}>
                        {link.title}
                      </Text>
                      <Text style={[styles.linkDescription, { color: theme.text.secondary }]}>
                        {link.description}
                      </Text>
                    </View>
                    <ChevronRight size={20} color={theme.text.muted} />
                  </View>
                </Card>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.xl, paddingBottom: 100 },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold },
  subtitle: { fontSize: fontSize.base, marginTop: spacing.xs, marginBottom: spacing.xl },
  ctaCard: { borderRadius: borderRadius.card, padding: spacing.xl, marginBottom: spacing.xl },
  ctaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  ctaTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  ctaSubtitle: { fontSize: fontSize.base },
  ctaButton: { paddingVertical: spacing.md, borderRadius: borderRadius.button, alignItems: 'center' },
  ctaButtonText: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },
  wellnessCard: { padding: spacing.xl, marginBottom: spacing.xl },
  wheelContainer: { aspectRatio: 1, width: '100%', maxWidth: 280, alignSelf: 'center', marginBottom: spacing.xl },
  wheelBorder: { flex: 1, borderRadius: 9999, borderWidth: 8, position: 'relative' },
  wellnessNode: { position: 'absolute', alignItems: 'center', transform: [{ translateX: -24 }, { translateY: -24 }] },
  nodeGradient: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  nodeValue: { color: colors.white, fontSize: fontSize.xs, fontWeight: fontWeight.medium },
  nodeLabel: { fontSize: fontSize.xs, marginTop: spacing.xs, textAlign: 'center' },
  wheelCenter: { position: 'absolute', top: '50%', left: '50%', transform: [{ translateX: -40 }, { translateY: -40 }] },
  centerGradient: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  aiButton: {
    marginTop: spacing.md,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiButtonText: { color: colors.white, fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  linkCard: { marginBottom: spacing.md },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  linkIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  linkTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: 2 },
  linkDescription: { fontSize: fontSize.sm },
});

export default WellnessScreen;
