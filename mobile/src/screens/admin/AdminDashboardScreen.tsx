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
import { ArrowLeft, Users, Megaphone, ShieldCheck, Calendar, Activity, ClipboardCheck } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Card, StateView } from '../../components';
import { useAppStore } from '../../store';
import { useCurrentUser, useRoles } from '../../api/profile';
import { useStaffDashboardStats } from '../../api/staff';
import { errorMessage } from '../../api/errors';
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
import type { RootStackParamList } from '../../navigation/types';

export function AdminDashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const user = useCurrentUser();
  const { isAdmin: admin } = useRoles();
  const theme = darkMode ? darkTheme : lightTheme;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;

  const stats = useStaffDashboardStats();
  const quickStats = stats.data
    ? [
        { label: admin ? 'Residents' : 'My residents', value: stats.data.resident_count },
        { label: 'Active this week', value: stats.data.active_residents_7d },
        { label: 'Check-ins (7 days)', value: stats.data.check_ins_7d },
        { label: 'Open concerns', value: stats.data.open_flags, alert: stats.data.open_flags > 0 },
        { label: 'Group requests', value: stats.data.pending_group_requests, alert: stats.data.pending_group_requests > 0 },
        { label: 'Open work orders', value: stats.data.open_maintenance },
      ]
    : [];

  type MenuItem = {
    title: string;
    description: string;
    icon: typeof Users;
    screen: keyof RootStackParamList;
    gradient: readonly [string, string, ...string[]];
  };

  // Available to both RAs and admins.
  const sharedItems: MenuItem[] = [
    {
      title: 'Staff Tools',
      description: 'Duty rounds, concerns, work orders, recognition',
      icon: ClipboardCheck,
      screen: 'StaffTools',
      gradient: gradients.wellness.focus.light,
    },
    {
      title: 'My Community Stats',
      description: 'Insights for your linked residents',
      icon: Activity,
      screen: 'RAStats',
      gradient: gradients.wellness.mood.light,
    },
    {
      title: 'RA Monitor',
      description: 'Resident alerts and check-in notes',
      icon: ShieldCheck,
      screen: 'RAMonitor',
      gradient: gradients.wellness.balance.light,
    },
    {
      title: 'Groups',
      description: 'Review requests and manage groups',
      icon: Users,
      screen: 'AdminGroups',
      gradient: gradients.wellness.social.light,
    },
    {
      title: 'Announcements',
      description: 'Send messages to students',
      icon: Megaphone,
      screen: 'AdminAnnouncements',
      gradient: gradients.wellness.energy.light,
    },
    {
      title: 'Events',
      description: 'Create and manage events',
      icon: Calendar,
      screen: 'Events',
      gradient: gradients.wellness.social.light,
    },
  ];

  const menuItems = sharedItems;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
            {admin ? 'Admin Dashboard' : 'RA Dashboard'}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Welcome */}
          <LinearGradient
            colors={accentGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.welcomeCard}
          >
            <Text style={styles.welcomeText}>
              Welcome, {admin ? 'Admin' : 'RA'} {user?.name}
            </Text>
            <Text style={styles.welcomeSubtext}>
              {admin
                ? "Here's an overview of campus wellness"
                : 'Stay close to your residents and community'}
            </Text>
          </LinearGradient>

          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            {admin ? 'Your school' : 'Your community'}
          </Text>
          {stats.isLoading ? (
            <StateView loading />
          ) : stats.isError ? (
            <StateView title="Couldn't load stats" message={errorMessage(stats.error)} actionLabel="Try again" onAction={() => stats.refetch()} />
          ) : (
            <View style={styles.statsGrid}>
              {quickStats.map((stat) => (
                <Card key={stat.label} variant="default" padding="md" style={styles.statCard}>
                  <Text style={[styles.statValue, { color: stat.alert ? colors.red[500] : theme.text.primary }]}>
                    {stat.value}
                  </Text>
                  <Text style={[styles.statLabel, { color: theme.text.secondary }]}>{stat.label}</Text>
                </Card>
              ))}
            </View>
          )}
          {!!stats.data?.top_emotions?.length && (
            <Text style={[styles.statLabel, { color: theme.text.secondary, marginBottom: spacing.md }]}>
              Most logged this week: {stats.data.top_emotions.slice(0, 3).map((e) => e.emotion).join(', ')}
            </Text>
          )}

          {/* Menu Items */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Management
          </Text>
          {menuItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={index}
                onPress={() => navigation.navigate(item.screen as never)}
              >
                <Card variant="default" padding="md" style={styles.menuCard}>
                  <View style={styles.menuContent}>
                    <LinearGradient
                      colors={item.gradient}
                      style={styles.menuIcon}
                    >
                      <Icon size={24} color={colors.white} />
                    </LinearGradient>
                    <View style={styles.menuText}>
                      <Text style={[styles.menuTitle, { color: theme.text.primary }]}>
                        {item.title}
                      </Text>
                      <Text style={[styles.menuDescription, { color: theme.text.secondary }]}>
                        {item.description}
                      </Text>
                    </View>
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
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: 0,
    paddingBottom: 100,
  },
  welcomeCard: {
    padding: spacing.xl,
    borderRadius: borderRadius.card,
    marginBottom: spacing.xl,
  },
  welcomeText: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    color: colors.white,
    marginBottom: spacing.xs,
  },
  welcomeSubtext: {
    fontSize: fontSize.base,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  statCard: {
    width: '47%',
  },
  statValue: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
  },
  statLabel: {
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  statChange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  statChangeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  menuCard: {
    marginBottom: spacing.md,
  },
  menuContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  menuText: {
    flex: 1,
  },
  menuTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  menuDescription: {
    fontSize: fontSize.sm,
  },
});

export default AdminDashboardScreen;
