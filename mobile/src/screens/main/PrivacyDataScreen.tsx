import React, { useState } from 'react';
import { Linking, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronRight, Download, Eye, FileText, Heart, Mail, Shield, Trash2, type LucideIcon } from 'lucide-react-native';

import { Card, GradientBackground, ScreenHeader } from '../../components';
import { useAppStore, useUserId } from '../../store';
import { exportMyData } from '../../api/account';
import { errorMessage } from '../../api/errors';
import { colors, darkTheme, fontSize, fontWeight, lightTheme, LEGAL_URLS, spacing, SUPPORT_EMAIL } from '../../constants';
import type { RootScreenProps } from '../../navigation/types';

export function PrivacyDataScreen({ navigation }: RootScreenProps<'PrivacyData'>) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;
  const userId = useUserId();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const handleExport = async () => {
    if (!userId) return;
    setExporting(true);
    setExportError('');
    try {
      const data = await exportMyData(userId);
      await Share.share({ title: 'My Campaura data', message: data });
    } catch (err) {
      setExportError(errorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const row = (Icon: LucideIcon, title: string, description: string, onPress: () => void, danger = false) => (
    <TouchableOpacity onPress={onPress} accessibilityRole="button" disabled={exporting}>
      <Card variant="default" padding="md" style={styles.row}>
        <View style={styles.rowInner}>
          <Icon size={22} color={danger ? colors.red[500] : theme.text.accent} />
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: danger ? colors.red[500] : theme.text.primary }]}>{title}</Text>
            <Text style={[styles.rowDescription, { color: theme.text.secondary }]}>{description}</Text>
          </View>
          <ChevronRight size={20} color={theme.text.muted} />
        </View>
      </Card>
    </TouchableOpacity>
  );

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenHeader title="Privacy & data" />
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Card variant="default" padding="lg" style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Eye size={20} color={theme.text.accent} />
              <Text style={[styles.sectionTitle, { color: theme.text.primary }]}>Who can see what</Text>
            </View>
            {[
              'Your name, hall and role are visible to people at your school, for example in groups and chat.',
              'Your RA and your school\'s housing admins can see your mood check-ins so they can support you. Logging strong sadness, fear or anger (7 or higher) sends your RA a private alert.',
              'Notes your RA writes about wellbeing concerns are visible only to them and housing admins.',
              'Other students never see your check-ins, schedule or tasks.',
              'Assistant conversations are not saved. Messages are sent to OpenAI to generate replies.',
            ].map((line) => (
              <Text key={line} style={[styles.bullet, { color: theme.text.secondary }]}>
                {'\u2022'} {line}
              </Text>
            ))}
          </Card>

          {row(Heart, 'Wellbeing settings', 'Reminders, goals and personalized suggestions', () => navigation.navigate('WellbeingSettings'))}
          {row(Download, exporting ? 'Preparing your data…' : 'Download my data', 'Get a copy of everything Campaura stores about you', handleExport)}
          {!!exportError && <Text style={styles.error}>{exportError}</Text>}
          {row(Shield, 'Privacy policy', 'How we collect, use and keep your data', () => Linking.openURL(LEGAL_URLS.privacy))}
          {row(FileText, 'Terms of use', 'The rules for using Campaura', () => Linking.openURL(LEGAL_URLS.terms))}
          {row(Mail, 'Contact us', SUPPORT_EMAIL, () => Linking.openURL(`mailto:${SUPPORT_EMAIL}`))}
          {row(Trash2, 'Delete my account', 'Permanently remove your account and personal data', () => navigation.navigate('DeleteAccount'), true)}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.xl, paddingBottom: 80 },
  section: { marginBottom: spacing.lg },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  sectionTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold },
  bullet: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: spacing.sm },
  row: { marginBottom: spacing.sm },
  rowInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowText: { flex: 1 },
  rowTitle: { fontSize: fontSize.base, fontWeight: fontWeight.medium },
  rowDescription: { fontSize: fontSize.sm, marginTop: 2 },
  error: { color: colors.red[500], fontSize: fontSize.sm, marginBottom: spacing.sm },
});

export default PrivacyDataScreen;
