import React, { useMemo, useState } from 'react';
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { AlertTriangle, ExternalLink, LifeBuoy, Mail, MapPin, Phone } from 'lucide-react-native';

import { Card, GradientBackground, StateView } from '../../components';
import { useCampusPlaces, useCampusResources } from '../../api/campus';
import { useDefaultCampus, useMySchool, useResidenceHalls } from '../../api/tenant';
import { useCurrentUser } from '../../api/profile';
import { useHallNotes } from '../../api/experience';
import { errorMessage } from '../../api/errors';
import {
  borderRadius,
  colors,
  fontSize,
  fontWeight,
  PLACE_CATEGORY_META,
  spacing,
} from '../../constants';
import type { CampusResource, ResourceCategory } from '../../types';
import { useTheme } from '../../hooks/useTheme';

type Tab = 'support' | 'campus';

const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  mental_health: 'Mental health',
  medical: 'Medical',
  safety: 'Safety',
  academic: 'Academic',
  financial: 'Financial',
  housing: 'Housing',
  it: 'Tech support',
  dining: 'Dining',
  transportation: 'Transportation',
  other: 'Other',
};

export function ResourcesScreen() {
  const navigation = useNavigation();
  const theme = useTheme();
  const [tab, setTab] = useState<Tab>('support');

  const campus = useDefaultCampus();
  const resources = useCampusResources();
  const places = useCampusPlaces(campus?.id ?? null);
  const user = useCurrentUser();
  const school = useMySchool().data;
  const halls = useResidenceHalls().data ?? [];
  const myHall = halls.find((hall) => hall.id === user?.residence_hall_id);
  const notes = useHallNotes();
  // Menu content stays a link to the school's site. Showing the food inside
  // Campaura needs written permission from the menu vendor and that school's
  // dining office. Do not call an undocumented menu API.

  const grouped = useMemo(() => {
    const emergency = (resources.data ?? []).filter((r) => r.is_emergency);
    const byCategory = new Map<ResourceCategory, CampusResource[]>();
    for (const r of resources.data ?? []) {
      if (r.is_emergency) continue;
      byCategory.set(r.category, [...(byCategory.get(r.category) ?? []), r]);
    }
    return { emergency, byCategory: [...byCategory.entries()] };
  }, [resources.data]);

  const action = (Icon: typeof Phone, label: string, onPress: () => void) => (
    <TouchableOpacity
      key={label}
      onPress={onPress}
      style={[styles.action, { backgroundColor: theme.background.card }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon size={14} color={theme.text.accent} />
      <Text style={[styles.actionText, { color: theme.text.accent }]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const resourceCard = (r: CampusResource) => (
    <Card key={r.id} variant="default" padding="md" style={styles.card}>
      <Text style={[styles.cardTitle, { color: theme.text.primary }]}>{r.title}</Text>
      {!!r.description && <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>{r.description}</Text>}
      <View style={styles.actions}>
        {!!r.phone && action(Phone, r.phone, () => Linking.openURL(`tel:${r.phone!.replace(/[^\d+]/g, '')}`))}
        {!!r.email && action(Mail, 'Email', () => Linking.openURL(`mailto:${r.email}`))}
        {!!r.url && action(ExternalLink, 'Website', () => Linking.openURL(r.url!))}
      </View>
    </Card>
  );

  const support = (
    <>
      <Card variant="default" padding="md" style={[styles.card, { borderColor: colors.red[300], borderWidth: 1 }]}>
        <View style={styles.row}>
          <AlertTriangle size={22} color={colors.red[500]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: theme.text.primary }]}>In crisis or in danger?</Text>
            <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>Call or text 988 any time. Call 911 in an emergency.</Text>
          </View>
        </View>
        <View style={styles.actions}>
          {action(Phone, 'Call 988', () => Linking.openURL('tel:988'))}
          {action(Mail, 'Text 988', () => Linking.openURL('sms:988'))}
          {action(Phone, 'Call 911', () => Linking.openURL('tel:911'))}
        </View>
      </Card>

      {resources.isLoading && <StateView loading />}
      {resources.isError && (
        <StateView title="Couldn't load resources" message={errorMessage(resources.error)} actionLabel="Try again" onAction={() => resources.refetch()} />
      )}
      {resources.isSuccess && resources.data.length === 0 && (
        <StateView title="No campus resources yet" message="Your housing team hasn't added support resources for your campus yet." />
      )}

      {grouped.emergency.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Urgent help</Text>
          {grouped.emergency.map(resourceCard)}
        </>
      )}
      {grouped.byCategory.map(([category, list]) => (
        <View key={category}>
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>{CATEGORY_LABELS[category]}</Text>
          {list.map(resourceCard)}
        </View>
      ))}
    </>
  );

  const linkRow = (label: string, detail: string, onPress: () => void) => (
    <TouchableOpacity key={label} onPress={onPress} accessibilityRole="link">
      <Card variant="default" padding="md" style={styles.card}>
        <Text style={[styles.cardTitle, { color: theme.text.primary }]}>{label}</Text>
        <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>{detail}</Text>
      </Card>
    </TouchableOpacity>
  );

  const campusTab = (
    <>
      {!!school?.dining_hours_url && linkRow('Dining hours', 'Hours from your school', () => Linking.openURL(school.dining_hours_url!))}
      {!!school?.dining_menu_url && linkRow('Dining menu', 'Opens your school’s menu site', () => Linking.openURL(school.dining_menu_url!))}
      {!!school?.shuttle_url && linkRow('Shuttle', 'Campus transportation', () => Linking.openURL(school.shuttle_url!))}
      {!!user?.residence_hall_id && !!school?.work_order_url &&
        linkRow('Room work order', 'File this with housing, outside Campaura', () => Linking.openURL(school.work_order_url!))}
      {!!user?.residence_hall_id && !!school?.laundry_url &&
        linkRow('Laundry help', 'How machine repairs work at your school', () => Linking.openURL(school.laundry_url!))}
      {!!user?.residence_hall_id && !!myHall?.after_hours_phone &&
        linkRow('After hours', myHall.after_hours_phone, () => Linking.openURL(`tel:${myHall.after_hours_phone!.replace(/[^\d+]/g, '')}`))}
      {(notes.data ?? []).slice(0, 3).map((note) => (
        <Card key={note.id} variant="default" padding="md" style={styles.card}>
          <Text style={[styles.cardTitle, { color: theme.text.primary }]}>From housing staff</Text>
          <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>{note.body}</Text>
        </Card>
      ))}
      <TouchableOpacity onPress={() => navigation.navigate('CampusMap')} accessibilityRole="button">
        <Card variant="gradient" padding="lg" style={styles.mapCard}>
          <MapPin size={32} color={theme.text.accent} />
          <Text style={[styles.mapTitle, { color: theme.text.primary }]}>Open campus map</Text>
          <Text style={styles.mapSubtitle}>{campus?.name ?? 'Find places around campus'}</Text>
        </Card>
      </TouchableOpacity>
      {places.isLoading && <StateView loading />}
      {places.isError && <StateView title="Couldn't load places" message={errorMessage(places.error)} actionLabel="Try again" onAction={() => places.refetch()} />}
      {(places.data ?? []).map((place) => {
        const meta = PLACE_CATEGORY_META[place.category];
        return (
          <Card key={place.id} variant="default" padding="md" style={styles.card}>
            <View style={styles.row}>
              <View style={[styles.dot, { backgroundColor: meta.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>{place.name}</Text>
                <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
                  {[meta.label, place.address].filter(Boolean).join(' · ')}
                </Text>
                {!!place.hours && <Text style={[styles.cardMeta, { color: theme.text.accent }]}>{place.hours}</Text>}
              </View>
              {!!place.phone && (
                <TouchableOpacity
                  onPress={() => Linking.openURL(`tel:${place.phone!.replace(/[^\d+]/g, '')}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`Call ${place.name}`}
                  hitSlop={8}
                >
                  <Phone size={18} color={theme.text.accent} />
                </TouchableOpacity>
              )}
            </View>
          </Card>
        );
      })}
    </>
  );

  const refreshing = resources.isRefetching || places.isRefetching;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <Text style={[styles.title, { color: theme.text.primary }]} accessibilityRole="header">
          Resources
        </Text>
        <View style={styles.tabs} accessibilityRole="tablist">
          {([
            ['support', 'Support', LifeBuoy],
            ['campus', 'Campus', MapPin],
          ] as const).map(([id, label, Icon]) => {
            const active = tab === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setTab(id)}
                style={[styles.tab, { backgroundColor: active ? theme.text.accent : theme.background.card }]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Icon size={18} color={active ? theme.text.onAccent : theme.text.secondary} />
                <Text style={[styles.tabText, { color: active ? theme.text.onAccent : theme.text.secondary }]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void (tab === 'support' ? resources.refetch() : places.refetch())}
              tintColor={theme.text.accent}
            />
          }
        >
          {tab === 'support' ? support : campusTab}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: fontSize.xxl, fontWeight: fontWeight.bold, paddingHorizontal: spacing.xl, marginBottom: spacing.lg },
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.xl, marginBottom: spacing.lg },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    gap: spacing.xs,
  },
  tabText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  scrollContent: { padding: spacing.xl, paddingTop: 0, paddingBottom: 120 },
  sectionTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginTop: spacing.lg, marginBottom: spacing.sm },
  card: { marginBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardTitle: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  cardMeta: { fontSize: fontSize.sm, marginTop: 2, lineHeight: 18 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
    maxWidth: '100%',
  },
  actionText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },
  dot: { width: 12, height: 12, borderRadius: 6 },
  mapCard: { alignItems: 'center', marginBottom: spacing.md },
  mapTitle: { color: colors.white, fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginTop: spacing.md },
  mapSubtitle: { color: 'rgba(255, 255, 255, 0.8)', fontSize: fontSize.sm, marginTop: spacing.xs },
});

export default ResourcesScreen;
