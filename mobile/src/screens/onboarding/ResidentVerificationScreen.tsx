import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ArrowLeft, Building, Check, X } from 'lucide-react-native';

import { GradientBackground, Button, Input, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { supabase } from '../../services/supabase';
import { fetchResidenceHalls, redeemResidentReferral } from '../../services/residenceLife';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius, 
  lightTheme, 
  darkTheme,
  colors,
  RESIDENCE_HALLS,
} from '../../constants';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';
import { Campus, ResidenceHall } from '../../types';

type ResidentVerificationScreenNavigationProp = NativeStackNavigationProp<
  OnboardingStackParamList,
  'ResidentVerification'
>;

interface ResidentVerificationScreenProps {
  navigation: ResidentVerificationScreenNavigationProp;
}

export function ResidentVerificationScreen({ navigation }: ResidentVerificationScreenProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const { user, setUser } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [campus, setCampus] = useState<Campus | null>(null);
  const [residenceHall, setResidenceHall] = useState<string | null>(null);
  const [halls, setHalls] = useState<ResidenceHall[]>([]);
  const [hasReferralCode, setHasReferralCode] = useState<boolean | null>(null);
  const [referralCode, setReferralCode] = useState('');
  const [referralStatus, setReferralStatus] = useState<'idle' | 'success' | 'error' | 'checking'>('idle');
  const [referralError, setReferralError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchResidenceHalls()
      .then(setHalls)
      .catch((err) => console.error('Error loading residence halls:', err));
  }, []);

  const handleCampusSelect = (selectedCampus: Campus) => {
    setCampus(selectedCampus);
    setResidenceHall(null);
  };

  const findHallId = (name: string | null): string | undefined =>
    halls.find((h) => h.name === name && (!campus || h.campus === campus))?.id;

  const validateReferralCode = async () => {
    if (!referralCode.trim()) {
      setReferralStatus('idle');
      return;
    }
    setReferralStatus('checking');
    setReferralError(null);
    try {
      const updatedUser = await redeemResidentReferral(referralCode);
      setReferralStatus('success');
      // Reflect the RA link / inherited residence assignment immediately.
      if (user) {
        setUser({ ...user, ...updatedUser });
        if (updatedUser.campus) setCampus(updatedUser.campus);
        if (updatedUser.residence_hall) setResidenceHall(updatedUser.residence_hall);
      }
    } catch (err: any) {
      setReferralStatus('error');
      setReferralError(err?.message ?? 'Invalid referral code');
    }
  };

  const handleContinue = async () => {
    if (!campus || !residenceHall || !user) return;

    setLoading(true);
    try {
      const residence_hall_id = findHallId(residenceHall) ?? user.residence_hall_id ?? null;
      await supabase
        .from('users')
        .update({
          campus,
          residence_hall: residenceHall,
          residence_hall_id,
        })
        .eq('id', user.id);

      setUser({ ...user, campus, residence_hall: residenceHall, residence_hall_id: residence_hall_id ?? undefined });
      navigation.navigate('MoodPreferences');
    } catch (error) {
      console.error('Error updating residence:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    navigation.navigate('MoodPreferences');
  };

  const isFormValid = campus && residenceHall && 
    (!hasReferralCode || (hasReferralCode && referralStatus === 'success'));

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text.primary }]}>
              Residence Verification
            </Text>
            <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
              Connect with your residence community and get tailored resources.
            </Text>
          </View>

          {/* Campus Selection */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Select your campus
          </Text>
          <View style={styles.campusButtons}>
            {(['Kennesaw', 'Marietta'] as Campus[]).map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => handleCampusSelect(c)}
                style={[
                  styles.campusButton,
                  { backgroundColor: campus === c ? theme.text.accent : theme.background.card },
                ]}
              >
                <Text style={[
                  styles.campusButtonText,
                  { color: campus === c ? colors.white : theme.text.primary }
                ]}>
                  {c}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Residence Hall Selection */}
          {campus && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
                Select your residence hall
              </Text>
              <View style={styles.hallList}>
                {RESIDENCE_HALLS[campus].map((hall) => (
                  <TouchableOpacity
                    key={hall}
                    onPress={() => setResidenceHall(hall)}
                  >
                    <Card
                      variant={residenceHall === hall ? 'gradient' : 'default'}
                      padding="md"
                      style={styles.hallCard}
                    >
                      <View style={styles.hallContent}>
                        <Building size={20} color={residenceHall === hall ? colors.white : theme.text.accent} />
                        <Text style={[
                          styles.hallName,
                          { color: residenceHall === hall ? colors.white : theme.text.primary }
                        ]}>
                          {hall}
                        </Text>
                        {residenceHall === hall && (
                          <Check size={20} color={colors.white} />
                        )}
                      </View>
                    </Card>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {/* Referral Code */}
          {residenceHall && hasReferralCode === null && (
            <View style={styles.referralSection}>
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
                Do you have your RA's code?
              </Text>
              <View style={styles.referralButtons}>
                <TouchableOpacity
                  onPress={() => setHasReferralCode(true)}
                  style={[styles.referralButton, { backgroundColor: theme.background.card }]}
                >
                  <Text style={[styles.referralButtonText, { color: theme.text.primary }]}>Yes</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setHasReferralCode(false)}
                  style={[styles.referralButton, { backgroundColor: theme.background.card }]}
                >
                  <Text style={[styles.referralButtonText, { color: theme.text.primary }]}>No</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {hasReferralCode && (
            <View style={styles.referralInput}>
              <Input
                value={referralCode}
                onChangeText={(text) => {
                  setReferralCode(text);
                  setReferralStatus('idle');
                  setReferralError(null);
                }}
                placeholder="Enter your RA's code (e.g. RA-7K2QX)"
                autoCapitalize="characters"
                onBlur={validateReferralCode}
                rightIcon={
                  referralStatus === 'success' ? (
                    <Check size={20} color={colors.green[500]} />
                  ) : referralStatus === 'error' ? (
                    <X size={20} color={colors.red[500]} />
                  ) : null
                }
              />
              {referralStatus === 'success' && (
                <Text style={[styles.successText]}>
                  You're connected with your RA!
                </Text>
              )}
              {referralStatus === 'error' && (
                <Text style={styles.errorText}>{referralError ?? 'Invalid referral code'}</Text>
              )}
            </View>
          )}
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <Button
            title="Continue"
            onPress={handleContinue}
            loading={loading}
            disabled={!isFormValid}
            fullWidth
          />
          <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
            <Text style={[styles.skipText, { color: theme.text.secondary }]}>
              Skip for now
            </Text>
          </TouchableOpacity>
        </View>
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
    paddingBottom: 150,
  },
  backButton: {
    marginBottom: spacing.lg,
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: fontSize.base,
    lineHeight: 24,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.md,
    marginTop: spacing.lg,
  },
  campusButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  campusButton: {
    flex: 1,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.button,
    alignItems: 'center',
  },
  campusButtonText: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  hallList: {
    gap: spacing.sm,
  },
  hallCard: {
    marginBottom: spacing.xs,
  },
  hallContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  hallName: {
    flex: 1,
    fontSize: fontSize.base,
  },
  referralSection: {
    marginTop: spacing.xl,
  },
  referralButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  referralButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.button,
    alignItems: 'center',
  },
  referralButtonText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
  },
  referralInput: {
    marginTop: spacing.lg,
  },
  errorText: {
    color: colors.red[500],
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  successText: {
    color: colors.green[600],
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  skipButton: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  skipText: {
    fontSize: fontSize.base,
  },
});

export default ResidentVerificationScreen;
