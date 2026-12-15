import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Building, Check, X } from 'lucide-react-native';

import { Button, Card, Input, StateView } from '../../components';
import { useAppStore } from '../../store';
import {
  useCurrentUser,
  useRedeemResidentReferral,
  useRedeemStaffInvite,
  useRoles,
  useUpdateProfile,
} from '../../api/profile';
import { hallsForCampus, useCampuses, useResidenceHalls } from '../../api/tenant';
import { errorMessage } from '../../api/errors';
import { borderRadius, colors, darkTheme, fontSize, fontWeight, lightTheme, spacing } from '../../constants';
import type { OnboardingScreenProps } from '../../navigation/types';
import { OnboardingLayout } from './OnboardingLayout';

type Mode = 'resident' | 'staff';

export function ResidentVerificationScreen({ navigation }: OnboardingScreenProps<'ResidentVerification'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const user = useCurrentUser();
  const { isStaff, roleLabel } = useRoles();
  const campuses = useCampuses();
  const halls = useResidenceHalls();
  const updateProfile = useUpdateProfile();
  const redeemReferral = useRedeemResidentReferral();
  const redeemInvite = useRedeemStaffInvite();

  const [mode, setMode] = useState<Mode>(isStaff ? 'staff' : 'resident');
  const [campusId, setCampusId] = useState<string | null>(user?.campus_id ?? null);
  const [hallId, setHallId] = useState<string | null>(user?.residence_hall_id ?? null);
  const [floor, setFloor] = useState(user?.floor != null ? String(user.floor) : '');
  const [room, setRoom] = useState(user?.room_number ?? '');
  const [code, setCode] = useState('');

  const campusList = campuses.data ?? [];
  const showCampusPicker = campusList.length > 1;
  const effectiveCampusId = showCampusPicker ? campusId : (campusList[0]?.id ?? campusId);
  const hallOptions = hallsForCampus(halls.data, effectiveCampusId);
  const redeem = mode === 'staff' ? redeemInvite : redeemReferral;
  const linkedRA = !!user?.assigned_ra_id;

  const applyRedeemedUser = (redeemed: { campus_id: string | null; residence_hall_id: string | null; floor: number | null }) => {
    if (redeemed.campus_id) setCampusId(redeemed.campus_id);
    if (redeemed.residence_hall_id) setHallId(redeemed.residence_hall_id);
    if (redeemed.floor != null) setFloor(String(redeemed.floor));
  };

  const handleRedeem = async () => {
    if (!code.trim()) return;
    try {
      applyRedeemedUser(await redeem.mutateAsync(code));
      setCode('');
    } catch {
      // Shown inline from the mutation state.
    }
  };

  const handleContinue = async () => {
    const hall = hallOptions.find((h) => h.id === hallId);
    const parsedFloor = floor.trim() ? Number.parseInt(floor, 10) : null;
    await updateProfile.mutateAsync({
      campus_id: hall?.campus_id ?? effectiveCampusId ?? null,
      residence_hall_id: hall?.id ?? null,
      residence_hall: hall?.name ?? null,
      floor: Number.isFinite(parsedFloor) ? parsedFloor : null,
      room_number: room.trim() || null,
    });
    navigation.navigate('NotificationPermission');
  };

  const loading = campuses.isLoading || halls.isLoading;
  const loadError = campuses.error ?? halls.error;

  return (
    <OnboardingLayout
      step={2}
      title="Your residence"
      subtitle="We use this to show your hall's announcements, events and RA."
      onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
      primaryLabel="Continue"
      onPrimary={() => handleContinue().catch(() => undefined)}
      primaryDisabled={!hallId && !isStaff}
      primaryLoading={updateProfile.isPending}
      error={updateProfile.isError ? errorMessage(updateProfile.error) : null}
      skipLabel="I don't live on campus"
      onSkip={() => navigation.navigate('NotificationPermission')}
    >
      <View style={[styles.segment, { backgroundColor: theme.background.card }]} accessibilityRole="tablist">
        {(['resident', 'staff'] as Mode[]).map((m) => (
          <TouchableOpacity
            key={m}
            onPress={() => {
              setMode(m);
              setCode('');
              redeem.reset();
            }}
            style={[styles.segmentButton, mode === m && { backgroundColor: theme.text.accent }]}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === m }}
          >
            <Text style={[styles.segmentText, { color: mode === m ? colors.white : theme.text.primary }]}>
              {m === 'resident' ? "I'm a resident" : "I'm on staff"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
        {mode === 'staff' ? 'Staff invite code' : "Your RA's code (optional)"}
      </Text>
      {mode === 'staff' && isStaff ? (
        <Text style={styles.successText}>You're set up as {roleLabel}.</Text>
      ) : mode === 'resident' && linkedRA ? (
        <Text style={styles.successText}>You're connected with your RA.</Text>
      ) : (
        <>
          <Text style={[styles.hint, { color: theme.text.secondary }]}>
            {mode === 'staff'
              ? 'Your housing office gives each RA, CA and coordinator a one-time code.'
              : 'Your RA can share a code that links you to them and your hall.'}
          </Text>
          <View style={styles.codeRow}>
            <View style={styles.codeInput}>
              <Input
                value={code}
                onChangeText={(text) => {
                  setCode(text);
                  if (redeem.isError) redeem.reset();
                }}
                placeholder={mode === 'staff' ? 'Invite code' : 'e.g. RA-7K2QX'}
                autoCapitalize="characters"
                accessibilityLabel={mode === 'staff' ? 'Staff invite code' : "RA's code"}
                rightIcon={redeem.isError ? <X size={20} color={colors.red[500]} /> : null}
              />
            </View>
            <Button title="Apply" variant="outline" onPress={handleRedeem} loading={redeem.isPending} disabled={!code.trim()} />
          </View>
          {redeem.isError && <Text style={styles.errorText}>{errorMessage(redeem.error)}</Text>}
        </>
      )}

      {loading && <StateView loading />}
      {!!loadError && (
        <StateView
          title="Couldn't load residence halls"
          message={errorMessage(loadError)}
          actionLabel="Try again"
          onAction={() => {
            campuses.refetch();
            halls.refetch();
          }}
        />
      )}

      {showCampusPicker && (
        <>
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Campus</Text>
          <View style={styles.campusButtons}>
            {campusList.map((c) => (
              <TouchableOpacity
                key={c.id}
                onPress={() => {
                  setCampusId(c.id);
                  setHallId(null);
                }}
                style={[styles.campusButton, { backgroundColor: campusId === c.id ? theme.text.accent : theme.background.card }]}
                accessibilityRole="radio"
                accessibilityState={{ selected: campusId === c.id }}
              >
                <Text style={[styles.campusButtonText, { color: campusId === c.id ? colors.white : theme.text.primary }]}>
                  {c.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      {(effectiveCampusId || !showCampusPicker) && hallOptions.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Residence hall</Text>
          <View style={styles.hallList}>
            {hallOptions.map((hall) => {
              const selected = hallId === hall.id;
              return (
                <TouchableOpacity
                  key={hall.id}
                  onPress={() => setHallId(hall.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={hall.name}
                >
                  <Card variant={selected ? 'gradient' : 'default'} padding="md">
                    <View style={styles.hallContent}>
                      <Building size={20} color={selected ? colors.white : theme.text.accent} />
                      <Text style={[styles.hallName, { color: selected ? colors.white : theme.text.primary }]}>{hall.name}</Text>
                      {selected && <Check size={20} color={colors.white} />}
                    </View>
                  </Card>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}
      {halls.isSuccess && effectiveCampusId && hallOptions.length === 0 && (
        <Text style={[styles.hint, { color: theme.text.secondary }]}>No residence halls are set up for this campus yet.</Text>
      )}

      {!!hallId && (
        <View style={styles.roomRow}>
          <View style={styles.roomInput}>
            <Input value={floor} onChangeText={setFloor} label="Floor" placeholder="3" keyboardType="numeric" maxLength={3} />
          </View>
          <View style={styles.roomInput}>
            <Input value={room} onChangeText={setRoom} label="Room" placeholder="312B" autoCapitalize="characters" maxLength={10} />
          </View>
        </View>
      )}
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', borderRadius: borderRadius.button, padding: 4, marginBottom: spacing.md },
  segmentButton: { flex: 1, paddingVertical: spacing.md, borderRadius: borderRadius.button, alignItems: 'center' },
  segmentText: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  sectionTitle: { fontSize: fontSize.md, fontWeight: fontWeight.medium, marginBottom: spacing.sm, marginTop: spacing.lg },
  hint: { fontSize: fontSize.sm, marginBottom: spacing.md, lineHeight: 20 },
  codeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  codeInput: { flex: 1 },
  campusButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  campusButton: {
    flexGrow: 1,
    minWidth: 120,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.button,
    alignItems: 'center',
  },
  campusButtonText: { fontSize: fontSize.md, fontWeight: fontWeight.medium },
  hallList: { gap: spacing.sm },
  hallContent: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  hallName: { flex: 1, fontSize: fontSize.base },
  roomRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  roomInput: { flex: 1 },
  errorText: { color: colors.red[500], fontSize: fontSize.sm, marginTop: spacing.xs },
  successText: { color: colors.green[600], fontSize: fontSize.base, marginBottom: spacing.sm },
});

export default ResidentVerificationScreen;
