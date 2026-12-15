import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  Share,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Clipboard from 'expo-clipboard';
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
  Calendar,
  LayoutDashboard,
  ShieldCheck,
  UserPlus,
  KeyRound,
  Copy,
  Share2,
  Eye,
  X,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { supabase } from '../../services/supabase';
import { redeemResidentReferral, redeemRACode } from '../../services/residenceLife';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius,
  lightTheme, 
  darkTheme,
  colors,
  gradients,
  APP_NAME,
} from '../../constants';
import { RootStackParamList } from '../../navigation/AppNavigator';

type CodeModalMode = 'connect-ra' | 'staff-code';

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const toggleDarkMode = useAppStore((state) => state.toggleDarkMode);
  const {
    user,
    preferences,
    logout,
    hasAdminAccess,
    isStaffView,
    viewAsStudent,
    toggleViewAsStudent,
    roleLabel,
    setUser,
  } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;
  const accentGradient = darkMode ? gradients.dark.accent : gradients.light.accent;
  // Whether this account actually has staff permissions (independent of preview).
  const isStaffAccount = hasAdminAccess();
  // Whether staff UI should currently be shown (false while previewing as a student).
  const isStaff = isStaffView();
  const isLinkedToRA = !!user?.assigned_ra_id;

  const [codeModal, setCodeModal] = useState<CodeModalMode | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeSubmitting, setCodeSubmitting] = useState(false);

  const openCodeModal = (mode: CodeModalMode) => {
    setCodeModal(mode);
    setCodeInput('');
    setCodeError(null);
  };

  const handleSubmitCode = async () => {
    if (!codeInput.trim() || !user) return;
    setCodeSubmitting(true);
    setCodeError(null);
    try {
      const updated =
        codeModal === 'connect-ra'
          ? await redeemResidentReferral(codeInput)
          : await redeemRACode(codeInput);
      setUser({ ...user, ...updated });
      setCodeModal(null);
      Alert.alert(
        'Success',
        codeModal === 'connect-ra'
          ? "You're now connected with your RA."
          : 'Staff access granted. Welcome aboard!'
      );
    } catch (err: any) {
      setCodeError(err?.message ?? 'Invalid code');
    } finally {
      setCodeSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!user?.ra_referral_code) return;
    await Clipboard.setStringAsync(user.ra_referral_code);
    Alert.alert('Copied', 'Your referral code is on the clipboard.');
  };

  const handleShareCode = async () => {
    if (!user?.ra_referral_code) return;
    await Share.share({
      message: `Connect with me on ${APP_NAME} using my ${roleLabel()} code: ${user.ra_referral_code}`,
    });
  };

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
      icon: Calendar,
      title: 'Campus Events',
      description: 'Browse and RSVP to events',
      onPress: () => navigation.navigate('Events'),
    },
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
    {
      icon: KeyRound,
      title: 'Staff access code',
      description: 'Have an RA/admin invite code? Redeem it here',
      onPress: () => openCodeModal('staff-code'),
    },
  ];

  const staffItems = [
    {
      icon: LayoutDashboard,
      title: 'RA / Admin Dashboard',
      description: 'Manage groups, announcements & analytics',
      onPress: () => navigation.navigate('AdminDashboard'),
    },
    {
      icon: ShieldCheck,
      title: 'RA Monitor',
      description: 'Resident alerts and check-in notes',
      onPress: () => navigation.navigate('RAMonitor'),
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
              {isStaffAccount && (
                <View style={[styles.badge, { backgroundColor: theme.background.card }]}>
                  <ShieldCheck size={14} color={theme.text.accent} />
                  <Text style={[styles.badgeText, { color: theme.text.secondary }]}>
                    {roleLabel()}
                  </Text>
                </View>
              )}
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

          {/* RA's own referral code (staff) */}
          {isStaff && user?.ra_referral_code && (
            <Card variant="default" padding="lg" style={styles.referralCard}>
              <Text style={[styles.referralLabel, { color: theme.text.secondary }]}>
                Your resident referral code
              </Text>
              <Text style={[styles.referralCode, { color: theme.text.primary }]}>
                {user.ra_referral_code}
              </Text>
              <Text style={[styles.referralHint, { color: theme.text.muted }]}>
                Share this with your residents so they can link to you.
              </Text>
              <View style={styles.referralActions}>
                <TouchableOpacity
                  style={[styles.referralActionBtn, { backgroundColor: theme.background.card }]}
                  onPress={handleCopyCode}
                >
                  <Copy size={18} color={theme.text.accent} />
                  <Text style={[styles.referralActionText, { color: theme.text.primary }]}>Copy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.referralActionBtn, { backgroundColor: theme.background.card }]}
                  onPress={handleShareCode}
                >
                  <Share2 size={18} color={theme.text.accent} />
                  <Text style={[styles.referralActionText, { color: theme.text.primary }]}>Share</Text>
                </TouchableOpacity>
              </View>
            </Card>
          )}

          {/* Connect with your RA (residents) */}
          {!isStaff && (
            <Card
              variant="default"
              padding="md"
              style={styles.settingCard}
              onPress={() => openCodeModal('connect-ra')}
            >
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <View style={[styles.settingIcon, { backgroundColor: theme.background.card }]}>
                    <UserPlus size={20} color={theme.text.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                      {isLinkedToRA ? 'Connected with your RA' : 'Connect with your RA'}
                    </Text>
                    <Text style={[styles.settingDescription, { color: theme.text.secondary }]}>
                      {isLinkedToRA
                        ? 'Tap to link to a different RA code'
                        : "Enter your RA's referral code"}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={20} color={theme.text.muted} />
              </View>
            </Card>
          )}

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

          {/* View as student (RA / Admin only) */}
          {isStaffAccount && (
            <Card variant="default" padding="md" style={styles.settingCard}>
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <View style={[styles.settingIcon, { backgroundColor: theme.background.card }]}>
                    <Eye size={20} color={theme.text.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.settingTitle, { color: theme.text.primary }]}>
                      View as student
                    </Text>
                    <Text style={[styles.settingDescription, { color: theme.text.secondary }]}>
                      {viewAsStudent
                        ? 'Previewing the app as a student. Turn off to return to staff view.'
                        : 'See the app the way your residents do'}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={viewAsStudent}
                  onValueChange={toggleViewAsStudent}
                  trackColor={{ false: theme.border.default, true: colors.purple[400] }}
                  thumbColor={viewAsStudent ? colors.purple[500] : colors.gray[300]}
                />
              </View>
            </Card>
          )}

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

          {/* Staff tools (RA / Admin only) */}
          {isStaff && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
                Staff Tools
              </Text>
              {staffItems.map((item, index) => {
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
            </>
          )}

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

        {/* Code entry modal (connect-to-RA / staff access) */}
        <Modal
          visible={codeModal !== null}
          transparent
          animationType="slide"
          onRequestClose={() => setCodeModal(null)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalOverlay}
          >
            <View style={[styles.modalCard, { backgroundColor: theme.background.primary }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.primary }]}>
                  {codeModal === 'connect-ra' ? 'Connect with your RA' : 'Staff access code'}
                </Text>
                <TouchableOpacity onPress={() => setCodeModal(null)}>
                  <X size={24} color={theme.text.secondary} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.modalDescription, { color: theme.text.secondary }]}>
                {codeModal === 'connect-ra'
                  ? "Enter the referral code your RA gave you to link your account to them."
                  : 'Enter the invite code provided by your administrator to unlock RA/admin tools.'}
              </Text>
              <TextInput
                value={codeInput}
                onChangeText={(t) => {
                  setCodeInput(t);
                  setCodeError(null);
                }}
                placeholder={codeModal === 'connect-ra' ? 'RA-7K2QX' : 'Invite code'}
                placeholderTextColor={theme.text.muted}
                autoCapitalize="characters"
                autoCorrect={false}
                style={[
                  styles.modalInput,
                  {
                    backgroundColor: theme.background.card,
                    color: theme.text.primary,
                    borderColor: codeError ? colors.red[500] : theme.border.default,
                  },
                ]}
              />
              {codeError && <Text style={styles.modalError}>{codeError}</Text>}
              <TouchableOpacity
                style={[styles.modalSubmit, { opacity: codeInput.trim() && !codeSubmitting ? 1 : 0.6 }]}
                onPress={handleSubmitCode}
                disabled={!codeInput.trim() || codeSubmitting}
              >
                {codeSubmitting ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.modalSubmitText}>
                    {codeModal === 'connect-ra' ? 'Connect' : 'Redeem'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </Modal>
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
  referralCard: {
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  referralLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.xs,
  },
  referralCode: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    letterSpacing: 2,
    marginBottom: spacing.xs,
  },
  referralHint: {
    fontSize: fontSize.xs,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  referralActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  referralActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.pill,
  },
  referralActionText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalCard: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  modalTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  modalDescription: {
    fontSize: fontSize.sm,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: borderRadius.button,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.base,
  },
  modalError: {
    color: colors.red[500],
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  modalSubmit: {
    backgroundColor: colors.purple[500],
    borderRadius: borderRadius.button,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  modalSubmitText: {
    color: colors.white,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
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
