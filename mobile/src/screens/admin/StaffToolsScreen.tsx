import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowLeft,
  ClipboardCheck,
  AlertTriangle,
  Wrench,
  Award,
  Megaphone,
  MessageSquare,
  ShieldCheck,
  Activity,
  LayoutDashboard,
  LucideIcon,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Card } from '../../components';
import { useRoles } from '../../api/profile';
import {
  fontSize,
  fontWeight,
  spacing,
  borderRadius,
  colors,
  gradients,
} from '../../constants';
import type { RootStackParamList } from '../../navigation/types';
import { useTheme } from '../../hooks/useTheme';

type ToolItem = {
  title: string;
  description: string;
  icon: LucideIcon;
  screen: keyof RootStackParamList;
  gradient: readonly [string, string, ...string[]];
};

export function StaffToolsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { roleLabel, isSupervisor } = useRoles();
  const theme = useTheme();
  const accentGradient = theme.gradient.accent;

  const fieldTools: ToolItem[] = [
    {
      title: 'Duty & Rounds',
      description: 'Clock in, log rounds, end your shift',
      icon: ClipboardCheck,
      screen: 'DutyLog',
      gradient: gradients.wellness.focus.light,
    },
    {
      title: 'Report a Concern',
      description: 'Flag a resident who may need support',
      icon: AlertTriangle,
      screen: 'IncidentReport',
      gradient: gradients.wellness.balance.light,
    },
    {
      title: 'Maintenance',
      description: 'Submit and track facility work orders',
      icon: Wrench,
      screen: 'Maintenance',
      gradient: gradients.wellness.stress.light,
    },
    {
      title: 'Recognition',
      description: 'Write a shout-out a student can choose to read',
      icon: Award,
      screen: 'Recognition',
      gradient: gradients.wellness.energy.light,
    },
    {
      title: 'Hall notes',
      description: 'Pin a note residents see on Home',
      icon: Megaphone,
      screen: 'HallNotes',
      gradient: gradients.wellness.focus.light,
    },
    {
      title: 'Quiet hours',
      description: 'Notes from residents about noise',
      icon: MessageSquare,
      screen: 'QuietNotes',
      gradient: gradients.wellness.balance.light,
    },
  ];

  const communityTools: ToolItem[] = [
    {
      title: 'Resident Monitor',
      description: 'Alerts and check-in notes',
      icon: ShieldCheck,
      screen: 'RAMonitor',
      gradient: gradients.wellness.mood.light,
    },
    {
      title: 'My Community Stats',
      description: 'Engagement for your residents',
      icon: Activity,
      screen: 'RAStats',
      gradient: gradients.wellness.social.light,
    },
  ];

  if (isSupervisor) {
    communityTools.push({
      title: 'Dashboard',
      description: 'Management and announcements',
      icon: LayoutDashboard,
      screen: 'AdminDashboard',
      gradient: gradients.wellness.sleep.light,
    });
  }

  const renderItem = (item: ToolItem, index: number) => {
    const Icon = item.icon;
    return (
      <TouchableOpacity accessibilityRole="button" key={index} onPress={() => navigation.navigate(item.screen as any)}>
        <Card variant="default" padding="md" style={styles.menuCard}>
          <View style={styles.menuContent}>
            <LinearGradient colors={item.gradient} style={styles.menuIcon}>
              <Icon size={24} color={colors.white} />
            </LinearGradient>
            <View style={styles.menuText}>
              <Text style={[styles.menuTitle, { color: theme.text.primary }]}>{item.title}</Text>
              <Text style={[styles.menuDescription, { color: theme.text.secondary }]}>
                {item.description}
              </Text>
            </View>
          </View>
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>Staff Tools</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <LinearGradient
            colors={accentGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.welcomeCard}
          >
            <Text style={styles.welcomeText}>Your toolkit</Text>
            <Text style={styles.welcomeSubtext}>
              Quick tools for {roleLabel} duties — duty rounds, concerns, work orders, and recognition.
            </Text>
          </LinearGradient>

          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Field tools</Text>
          {fieldTools.map(renderItem)}

          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Community</Text>
          {communityTools.map(renderItem)}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
  },
  headerTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  scrollContent: { padding: spacing.xl, paddingTop: 0, paddingBottom: 100 },
  welcomeCard: { padding: spacing.xl, borderRadius: borderRadius.card, marginBottom: spacing.xl },
  welcomeText: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.white,
    marginBottom: spacing.xs,
  },
  welcomeSubtext: { fontSize: fontSize.base, color: 'rgba(255, 255, 255, 0.85)' },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  menuCard: { marginBottom: spacing.md },
  menuContent: { flexDirection: 'row', alignItems: 'center' },
  menuIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  menuText: { flex: 1 },
  menuTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  menuDescription: { fontSize: fontSize.sm },
});

export default StaffToolsScreen;
