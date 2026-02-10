import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { 
  ArrowLeft, 
  User, 
  Moon, 
  Bell, 
  Shield, 
  LogOut,
  ChevronRight,
  GraduationCap,
  Building,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Card } from '../../components';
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
} from '../../constants';
import { RootStackParamList } from '../../navigation/AppNavigator';

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const toggleDarkMode = useAppStore((state) => state.toggleDarkMode);
  const { user, preferences, logout } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;

  const handleLogout = async () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            await supabase.auth.signOut();
            logout();
          },
        },
      ]
    );
  };

  const settingsItems = [
    {
      icon: Bell,
      title: 'Notifications',
      description: 'Manage reminder settings',
      onPress: () => {},
    },
    {
      icon: Shield,
      title: 'Privacy & Data',
      description: 'Control your data settings',
      onPress: () => {},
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
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <ArrowLeft size={24} color={theme.text.primary} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
              Profile
            </Text>
            <View style={{ width: 24 }} />
          </View>

          {/* User Info */}
          <View style={styles.userSection}>
            <LinearGradient
              colors={accentGradient}
              style={styles.avatarGradient}
            >
              <User size={40} color={colors.white} />
            </LinearGradient>
            <Text style={[styles.userName, { color: theme.text.primary }]}>
              {user?.name || 'User'}
            </Text>
            <Text style={[styles.userEmail, { color: theme.text.secondary }]}>
              {user?.email}
            </Text>
            <View style={styles.badges}>
              {user?.school && (
                <View style={[styles.badge, { backgroundColor: theme.background.card }]}>
                  <GraduationCap size={14} color={theme.text.accent} />
                  <Text style={[styles.badgeText, { color: theme.text.secondary }]}>
                    {user.school}
                  </Text>
                </View>
              )}
              {user?.residence_hall && (
                <View style={[styles.badge, { backgroundColor: theme.background.card }]}>
                  <Building size={14} color={theme.text.accent} />
                  <Text style={[styles.badgeText, { color: theme.text.secondary }]}>
                    {user.residence_hall}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Dark Mode Toggle */}
          <Card variant="default" padding="md" style={styles.settingCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <View style={[styles.settingIcon, { backgroundColor: theme.background.card }]}>
                  <Moon size={20} color={theme.text.accent} />
                </View>
                <View>
                  <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                    Dark Mode
                  </Text>
                  <Text style={[styles.settingDescription, { color: theme.text.secondary }]}>
                    {darkMode ? 'Currently enabled' : 'Currently disabled'}
                  </Text>
                </View>
              </View>
              <Switch
                value={darkMode}
                onValueChange={toggleDarkMode}
                trackColor={{ false: theme.border.default, true: colors.purple[400] }}
                thumbColor={darkMode ? colors.purple[500] : colors.gray[300]}
              />
            </View>
          </Card>

          {/* Settings */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Settings
          </Text>
          {settingsItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <Card 
                key={index} 
                variant="default" 
                padding="md" 
                style={styles.settingCard}
                onPress={item.onPress}
              >
                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <View style={[styles.settingIcon, { backgroundColor: theme.background.card }]}>
                      <Icon size={20} color={theme.text.accent} />
                    </View>
                    <View>
                      <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                        {item.title}
                      </Text>
                      <Text style={[styles.settingDescription, { color: theme.text.secondary }]}>
                        {item.description}
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={20} color={theme.text.muted} />
                </View>
              </Card>
            );
          })}

          {/* Goals */}
          {preferences?.goals && preferences.goals.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
                Your Goals
              </Text>
              <View style={styles.goalsContainer}>
                {preferences.goals.map((goal, index) => (
                  <View 
                    key={index} 
                    style={[styles.goalChip, { backgroundColor: theme.background.card }]}
                  >
                    <Text style={[styles.goalText, { color: theme.text.primary }]}>
                      {goal}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* Logout */}
          <TouchableOpacity 
            onPress={handleLogout}
            style={styles.logoutButton}
          >
            <LogOut size={20} color={colors.red[500]} />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
        </ScrollView>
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
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  userSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  avatarGradient: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  userName: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.xs,
  },
  userEmail: {
    fontSize: fontSize.base,
    marginBottom: spacing.md,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
    gap: spacing.xs,
  },
  badgeText: {
    fontSize: fontSize.sm,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  settingCard: {
    marginBottom: spacing.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  settingTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
  },
  settingDescription: {
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  goalsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  goalChip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
  },
  goalText: {
    fontSize: fontSize.sm,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    marginTop: spacing.xxl,
    gap: spacing.sm,
  },
  logoutText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    color: colors.red[500],
  },
});

export default ProfileScreen;
