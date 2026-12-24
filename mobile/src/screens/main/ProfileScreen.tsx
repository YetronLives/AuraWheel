import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Bell,
  Building,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  Eye,
  GraduationCap,
  Heart,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Moon,
  Shield,
  ShieldCheck,
  Share2,
  User,
  UserPlus,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react-native';

import { Button, Card, GradientBackground, Input, SchoolBadge, ScreenHeader, Toggle } from '../../components';
import { useAppStore } from '../../store';
import {
  useCurrentUser,
  usePreferences,
  useRedeemResidentReferral,
  useRedeemStaffInvite,
  useRoles,
  useSavePreferences,
  useUpdateProfile,
} from '../../api/profile';
import { hallsForCampus, useCampuses, useMySchool, useResidenceHalls } from '../../api/tenant';
import { signOut } from '../../api/auth';
import { errorMessage } from '../../api/errors';
import { requestNotificationPermission } from '../../lib/notifications';
import {
  APP_NAME,
  borderRadius,
  colors,
  fontSize,
  fontWeight,
  getAppTheme,
  schoolPalette,
  spacing,
  type SchoolPalette,
} from '../../constants';
import type { RootScreenProps } from '../../navigation/types';
import type { School } from '../../types';
import { useTheme } from '../../hooks/useTheme';

type CodeModalMode = 'connect-ra' | 'staff-code';
type NotifyKey = 'notify_announcements' | 'notify_events' | 'notify_group_messages' | 'mute_chat_quiet_hours';

export function ProfileScreen({ navigation }: RootScreenProps<'Profile'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const toggleDarkMode = useAppStore((state) => state.toggleDarkMode);
  const viewAsStudent = useAppStore((state) => state.viewAsStudent);
  const toggleViewAsStudent = useAppStore((state) => state.toggleViewAsStudent);
  const theme = useTheme();

  const user = useCurrentUser();
  const school = useMySchool();
  const palette = schoolPalette(school.data);
  const { isStaff, isStaffView, roleLabel } = useRoles();
  const preferences = usePreferences();
  const savePreferences = useSavePreferences();
  const redeemReferral = useRedeemResidentReferral();
  const redeemInvite = useRedeemStaffInvite();

  const [codeModal, setCodeModal] = useState<CodeModalMode | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [showResidence, setShowResidence] = useState(false);
  const redeem = codeModal === 'staff-code' ? redeemInvite : redeemReferral;

  const openCodeModal = (mode: CodeModalMode) => {
    redeemInvite.reset();
    redeemReferral.reset();
    setCodeInput('');
    setCodeModal(mode);
  };

  const handleSubmitCode = async () => {
    try {
      await redeem.mutateAsync(codeInput);
      setCodeModal(null);
      Alert.alert('Done', codeModal === 'connect-ra' ? "You're now connected with your RA." : 'Staff access granted. Welcome aboard!');
    } catch {
      // Shown in the modal.
    }
  };

  const handleCopyCode = async () => {
    if (!user?.ra_referral_code) return;
    await Clipboard.setStringAsync(user.ra_referral_code);
    Alert.alert('Copied', 'Your code is on the clipboard.');
  };

  const handleShareCode = () => {
    if (!user?.ra_referral_code) return;
    Share.share({ message: `Connect with me on ${APP_NAME} using my ${roleLabel} code: ${user.ra_referral_code}` });
  };

  const handleLogout = () =>
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);

  const toggleNotify = async (key: NotifyKey, value: boolean) => {
    if (value && !(await requestNotificationPermission())) {
      Alert.alert('Notifications are off', `Turn on notifications for ${APP_NAME} in your phone's Settings.`);
      return;
    }
    savePreferences.mutate({ [key]: value });
  };

  const navRow = (Icon: LucideIcon, title: string, description: string, onPress: () => void) => (
    <Card key={title} variant="default" padding="md" style={styles.settingCard} onPress={onPress}>
      <View style={styles.settingRow}>
        <View style={[styles.settingIcon, { backgroundColor: theme.background.card }]}>
          <Icon size={20} color={theme.text.accent} />
        </View>
        <View style={styles.settingText}>
          <Text style={[styles.settingTitle, { color: theme.text.primary }]}>{title}</Text>
          <Text style={[styles.settingDescription, { color: theme.text.secondary }]}>{description}</Text>
        </View>
        <ChevronRight size={20} color={theme.text.muted} />
      </View>
    </Card>
  );

  const switchRow = (Icon: LucideIcon, title: string, description: string, value: boolean, onChange: (v: boolean) => void) => (
    <View key={title} style={styles.switchRow}>
      <View style={[styles.settingIcon, { backgroundColor: theme.background.card }]}>
        <Icon size={20} color={theme.text.accent} />
      </View>
      <View style={styles.settingText}>
        <Text style={[styles.settingTitle, { color: theme.text.primary }]}>{title}</Text>
        <Text style={[styles.settingDescription, { color: theme.text.secondary }]}>{description}</Text>
      </View>
      <Toggle value={value} onValueChange={onChange} accessibilityLabel={title} />
    </View>
  );

  const prefs = preferences.data;
  const residenceSummary =
    [user?.residence_hall, user?.floor != null ? `Floor ${user.floor}` : null, user?.room_number ? `Room ${user.room_number}` : null]
      .filter(Boolean)
      .join(' · ') || 'Add your hall, floor and room';

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title="Profile" />
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.userSection}>
            <LinearGradient colors={theme.gradient.accent} style={styles.avatar}>
              <User size={40} color={colors.white} />
            </LinearGradient>
            <Text style={[styles.userName, { color: theme.text.primary }]}>{user?.name || 'Your profile'}</Text>
            <Text style={[styles.userEmail, { color: theme.text.secondary }]}>{user?.email}</Text>
            <View style={styles.badges}>
              {isStaff && (
                <View style={[styles.badge, { backgroundColor: theme.background.card }]}>
                  <ShieldCheck size={14} color={theme.text.accent} />
                  <Text style={[styles.badgeText, { color: theme.text.secondary }]}>{roleLabel}</Text>
                </View>
              )}
              {!!(school.data?.name ?? user?.school) && (
                <View style={[styles.badge, { backgroundColor: theme.background.card }]}>
                  {school.data ? <SchoolBadge school={school.data} size={18} /> : <GraduationCap size={14} color={theme.text.accent} />}
                  <Text style={[styles.badgeText, { color: theme.text.secondary }]}>{school.data?.name ?? user?.school}</Text>
                </View>
              )}
            </View>
          </View>

          {isStaffView && !!user?.ra_referral_code && (
            <Card variant="default" padding="lg" style={styles.referralCard}>
              <Text style={[styles.settingDescription, { color: theme.text.secondary }]}>Your resident code</Text>
              <Text style={[styles.referralCode, { color: theme.text.primary }]} selectable>
                {user.ra_referral_code}
              </Text>
              <Text style={[styles.referralHint, { color: theme.text.muted }]}>Residents enter this to connect with you.</Text>
              <View style={styles.referralActions}>
                <TouchableOpacity style={[styles.pill, { backgroundColor: theme.background.card }]} onPress={handleCopyCode} accessibilityRole="button">
                  <Copy size={18} color={theme.text.accent} />
                  <Text style={[styles.pillText, { color: theme.text.primary }]}>Copy</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.pill, { backgroundColor: theme.background.card }]} onPress={handleShareCode} accessibilityRole="button">
                  <Share2 size={18} color={theme.text.accent} />
                  <Text style={[styles.pillText, { color: theme.text.primary }]}>Share</Text>
                </TouchableOpacity>
              </View>
            </Card>
          )}

          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Residence</Text>
          {navRow(Building, 'My residence', residenceSummary, () => setShowResidence(true))}
          {!isStaff &&
            navRow(
              UserPlus,
              user?.assigned_ra_id ? 'Connected with your RA' : 'Connect with your RA',
              user?.assigned_ra_id ? 'Tap to use a different RA code' : "Enter your RA's code",
              () => openCodeModal('connect-ra')
            )}
          {navRow(Calendar, 'My schedule', 'Your classes for the week', () => navigation.navigate('Schedule'))}

          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Notifications</Text>
          <Card variant="default" padding="md" style={styles.settingCard}>
            {switchRow(Bell, 'Announcements', 'From your RA and housing staff', prefs?.notify_announcements ?? true, (v) =>
              toggleNotify('notify_announcements', v)
            )}
            {switchRow(Calendar, 'New events', 'Programs in your hall and on campus', prefs?.notify_events ?? true, (v) =>
              toggleNotify('notify_events', v)
            )}
            {switchRow(Users, 'Group messages', 'When someone writes in a group you joined', prefs?.notify_group_messages ?? true, (v) =>
              toggleNotify('notify_group_messages', v)
            )}
            {switchRow(Moon, 'Quiet hours mute', 'Hold group-message alerts during quiet hours', prefs?.mute_chat_quiet_hours ?? true, (v) =>
              savePreferences.mutate({ mute_chat_quiet_hours: v })
            )}
          </Card>

          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Appearance</Text>
          <Card variant="default" padding="md" style={styles.settingCard}>
            {!!school.data && !!palette && <ThemePicker school={school.data} palette={palette} />}
            {switchRow(Moon, 'Dark mode', darkMode ? 'On' : 'Off', darkMode, toggleDarkMode)}
          </Card>

          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Settings</Text>
          {isStaff && (
            <Card variant="default" padding="md" style={styles.settingCard}>
              {switchRow(
                Eye,
                'View as student',
                viewAsStudent ? 'Previewing as a resident. Turn off to see staff tools.' : 'See the app the way your residents do',
                viewAsStudent,
                toggleViewAsStudent
              )}
            </Card>
          )}
          {navRow(Heart, 'Wellbeing', 'Check-in reminders, goals and suggestions', () => navigation.navigate('WellbeingSettings'))}
          {navRow(Shield, 'Privacy & data', 'Who sees what, download or delete your data', () => navigation.navigate('PrivacyData'))}
          {!isStaff && navRow(KeyRound, 'Staff invite code', 'RA, CA or coordinator? Redeem your code', () => openCodeModal('staff-code'))}

          {isStaffView && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Staff</Text>
              {navRow(LayoutDashboard, 'Staff dashboard', 'Groups, announcements and community numbers', () => navigation.navigate('AdminDashboard'))}
              {navRow(ShieldCheck, 'Resident concerns', 'Alerts and check-in notes', () => navigation.navigate('RAMonitor'))}
            </>
          )}

          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton} accessibilityRole="button">
            <LogOut size={20} color={colors.red[500]} />
            <Text style={styles.logoutText}>Sign out</Text>
          </TouchableOpacity>
        </ScrollView>

        <Modal visible={codeModal !== null} transparent animationType="slide" onRequestClose={() => setCodeModal(null)}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
            <View style={[styles.modalCard, { backgroundColor: theme.background.primary }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.text.primary }]}>
                  {codeModal === 'connect-ra' ? 'Connect with your RA' : 'Staff invite code'}
                </Text>
                <TouchableOpacity onPress={() => setCodeModal(null)} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
                  <X size={24} color={theme.text.secondary} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.modalDescription, { color: theme.text.secondary }]}>
                {codeModal === 'connect-ra'
                  ? 'Enter the code your RA gave you to link your account to them.'
                  : 'Enter the one-time invite code from your housing office to unlock staff tools.'}
              </Text>
              <Input
                value={codeInput}
                onChangeText={(t) => {
                  setCodeInput(t);
                  if (redeem.isError) redeem.reset();
                }}
                placeholder={codeModal === 'connect-ra' ? 'RA-7K2QX' : 'Invite code'}
                autoCapitalize="characters"
                error={redeem.isError ? errorMessage(redeem.error) : undefined}
                accessibilityLabel={codeModal === 'connect-ra' ? "RA's code" : 'Staff invite code'}
              />
              <Button
                title={codeModal === 'connect-ra' ? 'Connect' : 'Redeem'}
                onPress={handleSubmitCode}
                loading={redeem.isPending}
                disabled={!codeInput.trim()}
                fullWidth
              />
            </View>
          </KeyboardAvoidingView>
        </Modal>

        <ResidenceModal visible={showResidence} onClose={() => setShowResidence(false)} />
      </SafeAreaView>
    </GradientBackground>
  );
}

function ThemePicker({ school, palette }: { school: School; palette: SchoolPalette }) {
  const theme = useTheme();
  const darkMode = useAppStore((state) => state.darkMode);
  const schoolTheme = useAppStore((state) => state.schoolTheme);
  const setSchoolTheme = useAppStore((state) => state.setSchoolTheme);
  const schoolLabel = school.short_name ?? school.name;

  const options = [
    { key: 'campaura', label: APP_NAME, a11y: `${APP_NAME} colors`, preview: getAppTheme(darkMode, null), selected: !schoolTheme, value: false },
    { key: 'school', label: schoolLabel, a11y: `${school.name} colors`, preview: getAppTheme(darkMode, palette), selected: schoolTheme, value: true },
  ];

  return (
    <View style={styles.themeSection}>
      <Text style={[styles.settingTitle, { color: theme.text.primary }]}>App colors</Text>
      <Text style={[styles.settingDescription, { color: theme.text.secondary }]}>
        Keep {APP_NAME}&apos;s look or switch to {schoolLabel} colors
      </Text>
      <View style={styles.themeOptions} accessibilityRole="radiogroup">
        {options.map((option) => (
          <TouchableOpacity
            key={option.key}
            onPress={() => setSchoolTheme(option.value)}
            style={[styles.themeOption, { borderColor: option.selected ? theme.text.accent : theme.border.default }]}
            accessibilityRole="radio"
            accessibilityState={{ selected: option.selected }}
            accessibilityLabel={option.a11y}
          >
            <LinearGradient colors={option.preview.gradient.background} style={styles.themeSwatch}>
              <View style={[styles.themeSwatchCard, { backgroundColor: option.preview.background.card }]}>
                <View style={[styles.themeSwatchDot, { backgroundColor: option.preview.text.accent }]} />
                <View style={[styles.themeSwatchLine, { backgroundColor: option.preview.border.default }]} />
              </View>
              <LinearGradient
                colors={option.preview.gradient.button}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.themeSwatchButton}
              />
            </LinearGradient>
            <View style={styles.themeLabelRow}>
              {option.value && <SchoolBadge school={school} size={18} />}
              <Text style={[styles.themeLabel, { color: theme.text.primary }]} numberOfLines={1}>
                {option.label}
              </Text>
              {option.selected && <Check size={14} color={theme.text.accent} />}
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function ResidenceModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useTheme();
  const user = useCurrentUser();
  const campuses = useCampuses();
  const halls = useResidenceHalls();
  const update = useUpdateProfile();

  const [hallId, setHallId] = useState<string | null>(null);
  const [floor, setFloor] = useState('');
  const [room, setRoom] = useState('');

  const onShow = () => {
    update.reset();
    setHallId(user?.residence_hall_id ?? null);
    setFloor(user?.floor != null ? String(user.floor) : '');
    setRoom(user?.room_number ?? '');
  };

  const campusName = (id: string | null) => campuses.data?.find((c) => c.id === id)?.name;
  const options = hallsForCampus(halls.data, null);

  const save = async () => {
    const hall = options.find((h) => h.id === hallId);
    const parsedFloor = floor.trim() ? Number.parseInt(floor, 10) : null;
    try {
      await update.mutateAsync({
        residence_hall_id: hall?.id ?? null,
        residence_hall: hall?.name ?? null,
        campus_id: hall?.campus_id ?? user?.campus_id ?? null,
        floor: Number.isFinite(parsedFloor) ? parsedFloor : null,
        room_number: room.trim() || null,
      });
      onClose();
    } catch {
      // Shown below.
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onShow={onShow} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
        <View style={[styles.modalCard, { backgroundColor: theme.background.primary, maxHeight: '85%' }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.text.primary }]}>My residence</Text>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
              <X size={24} color={theme.text.secondary} />
            </TouchableOpacity>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            <View style={styles.hallGrid}>
              {[null, ...options].map((hall) => {
                const selected = (hall?.id ?? null) === hallId;
                const label = hall ? hall.name : "I don't live on campus";
                const campus = hall && (campuses.data?.length ?? 0) > 1 ? campusName(hall.campus_id) : null;
                return (
                  <TouchableOpacity
                    key={hall?.id ?? 'none'}
                    onPress={() => setHallId(hall?.id ?? null)}
                    style={[styles.hallChip, { backgroundColor: selected ? theme.text.accent : theme.background.card }]}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.pillText, { color: selected ? theme.text.onAccent : theme.text.primary }]}>
                      {label}
                      {campus ? ` (${campus})` : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {!!hallId && (
              <View style={styles.roomRow}>
                <View style={{ flex: 1 }}>
                  <Input value={floor} onChangeText={setFloor} label="Floor" placeholder="3" keyboardType="numeric" maxLength={3} />
                </View>
                <View style={{ flex: 1 }}>
                  <Input value={room} onChangeText={setRoom} label="Room" placeholder="312B" autoCapitalize="characters" maxLength={10} />
                </View>
              </View>
            )}
            {update.isError && <Text style={styles.modalError}>{errorMessage(update.error)}</Text>}
            <Button title="Save" onPress={save} loading={update.isPending} fullWidth />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.xl, paddingTop: 0, paddingBottom: 100 },
  userSection: { alignItems: 'center', marginBottom: spacing.lg },
  avatar: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  userName: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, marginBottom: spacing.xs },
  userEmail: { fontSize: fontSize.base, marginBottom: spacing.md },
  badges: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
    gap: spacing.xs,
  },
  badgeText: { fontSize: fontSize.sm },
  sectionTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginTop: spacing.xl, marginBottom: spacing.md },
  settingCard: { marginBottom: spacing.sm },
  settingRow: { flexDirection: 'row', alignItems: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
  themeSection: { paddingBottom: spacing.md, marginBottom: spacing.sm },
  themeOptions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  themeOption: { flex: 1, borderWidth: 2, borderRadius: borderRadius.lg, padding: spacing.xs },
  themeSwatch: { height: 84, borderRadius: borderRadius.md, padding: spacing.sm, justifyContent: 'space-between' },
  themeSwatchCard: { borderRadius: borderRadius.sm, padding: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  themeSwatchDot: { width: 10, height: 10, borderRadius: 5 },
  themeSwatchLine: { flex: 1, height: 4, borderRadius: 2 },
  themeSwatchButton: { height: 14, borderRadius: 7 },
  themeLabelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.xs, paddingVertical: spacing.sm },
  themeLabel: { flex: 1, fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  settingIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  settingText: { flex: 1, marginRight: spacing.sm },
  settingTitle: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  settingDescription: { fontSize: fontSize.sm, marginTop: 2 },
  referralCard: { marginBottom: spacing.md, alignItems: 'center' },
  referralCode: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, letterSpacing: 2, marginVertical: spacing.xs },
  referralHint: { fontSize: fontSize.xs, textAlign: 'center', marginBottom: spacing.md },
  referralActions: { flexDirection: 'row', gap: spacing.md },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.pill,
  },
  pillText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalCard: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  modalTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  modalDescription: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.lg },
  modalError: { color: colors.red[500], fontSize: fontSize.sm, marginVertical: spacing.sm },
  hallGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.md },
  hallChip: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: borderRadius.pill },
  roomRow: { flexDirection: 'row', gap: spacing.md },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    marginTop: spacing.xxl,
    gap: spacing.sm,
  },
  logoutText: { fontSize: fontSize.base, fontWeight: fontWeight.medium, color: colors.red[500] },
});

export default ProfileScreen;
