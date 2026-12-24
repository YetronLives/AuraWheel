import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Send, Users, Building, Globe } from 'lucide-react-native';

import { GradientBackground, Button, Input, Card } from '../../components';
import { useCancelAnnouncement, useCreateAnnouncement, useMyAnnouncements, useUpdateAnnouncement } from '../../api/announcements';
import { hallsForCampus, useCampuses, useMySchool, useResidenceHalls } from '../../api/tenant';
import { errorMessage } from '../../api/errors';
import {
  fontSize,
  fontWeight,
  spacing,
  borderRadius,
  colors,
} from '../../constants';
import type { TargetAudience } from '../../types';
import { useTheme } from '../../hooks/useTheme';

export function AdminAnnouncementsScreen() {
  const navigation = useNavigation();
  const theme = useTheme();

  const school = useMySchool();
  const campuses = useCampuses().data ?? [];
  const halls = useResidenceHalls().data ?? [];
  const createAnnouncement = useCreateAnnouncement();
  const loading = createAnnouncement.isPending;
  const multiCampus = campuses.length > 1;

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetAudience, setTargetAudience] = useState<TargetAudience>('all');
  const [targetCampusId, setTargetCampusId] = useState<string | null>(null);
  const [targetHallId, setTargetHallId] = useState<string | null>(null);
  const [targetFloor, setTargetFloor] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const mine = useMyAnnouncements();
  const updateAnnouncement = useUpdateAnnouncement();
  const cancelAnnouncement = useCancelAnnouncement();

  const targetCampus = campuses.find((c) => c.id === targetCampusId) ?? null;
  const targetHall = halls.find((h) => h.id === targetHallId) ?? null;
  const hallChoices = multiCampus ? hallsForCampus(halls, targetCampusId) : halls;

  const audienceOptions: { value: TargetAudience; label: string; icon: typeof Globe }[] = [
    { value: 'all', label: 'Everyone', icon: Globe },
    ...(multiCampus ? [{ value: 'campus' as const, label: 'One campus', icon: Building }] : []),
    { value: 'residence_hall', label: 'One hall', icon: Users },
    { value: 'floor', label: 'One floor', icon: Users },
  ];

  const handleSend = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Missing info', 'Add a title and a message.');
      return;
    }
    if (targetAudience === 'campus' && !targetCampus) {
      Alert.alert('Missing info', 'Choose a campus.');
      return;
    }
    if ((targetAudience === 'residence_hall' || targetAudience === 'floor') && !targetHall) {
      Alert.alert('Missing info', 'Choose a residence hall.');
      return;
    }
    const floorNumber = Number(targetFloor);
    if (targetAudience === 'floor' && (!Number.isInteger(floorNumber) || floorNumber < 0)) {
      Alert.alert('Missing info', 'Enter the floor number.');
      return;
    }

    try {
      if (editingId) {
        await updateAnnouncement.mutateAsync({ id: editingId, title, content });
        setEditingId(null);
      } else {
        await createAnnouncement.mutateAsync({
          title,
          content,
          targetAudience,
          targetCampusId: targetAudience === 'campus' ? targetCampusId : targetHall?.campus_id ?? null,
          targetResidenceHallId: targetAudience === 'residence_hall' || targetAudience === 'floor' ? targetHallId : null,
          targetResidenceHallName: targetAudience === 'residence_hall' || targetAudience === 'floor' ? targetHall?.name ?? null : null,
          targetFloor: targetAudience === 'floor' ? floorNumber : null,
        });
      }
      Alert.alert(editingId ? 'Saved' : 'Sent', editingId ? 'Your announcement is updated.' : 'Your announcement is live.');
      setTitle('');
      setContent('');
      setTargetAudience('all');
      setTargetCampusId(null);
      setTargetHallId(null);
      setTargetFloor('');
    } catch (err) {
      Alert.alert('Could not send', errorMessage(err));
    }
  };

  const getAudienceDescription = () => {
    switch (targetAudience) {
      case 'campus':
        return targetCampus
          ? `Everyone on the ${targetCampus.name} campus will see this.`
          : 'Choose a campus.';
      case 'residence_hall':
        return targetHall ? `Residents of ${targetHall.name} will see this.` : 'Choose a residence hall.';
      case 'floor':
        return targetHall && targetFloor ? `Floor ${targetFloor} in ${targetHall.name} will see this.` : 'Choose a hall and floor.';
      default:
        return `Everyone at ${school.data?.name ?? 'your school'} will see this.`;
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
            Send Announcement
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Form */}
          <Card variant="default" padding="lg" style={styles.formCard}>
            <Input
              value={title}
              onChangeText={setTitle}
              placeholder="Enter announcement title"
              label="Title *"
            />

            <Input
              value={content}
              onChangeText={setContent}
              placeholder="Write your announcement here..."
              label="Message *"
              multiline
              numberOfLines={5}
            />
          </Card>

          {/* Target Audience */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Target Audience
          </Text>
          <View style={styles.audienceOptions}>
            {audienceOptions.map((option) => {
              const Icon = option.icon;
              const isSelected = targetAudience === option.value;
              
              return (
                <TouchableOpacity
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    setTargetAudience(option.value);
                    if (option.value === 'all') {
                      setTargetCampusId(null);
                      setTargetHallId(null);
                    }
                  }}
                  style={[
                    styles.audienceButton,
                    {
                      backgroundColor: isSelected
                        ? theme.text.accent
                        : theme.background.card,
                    },
                  ]}
                >
                  <Icon size={20} color={isSelected ? colors.white : theme.text.accent} />
                  <Text
                    style={[
                      styles.audienceText,
                      { color: isSelected ? colors.white : theme.text.primary },
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Campus Selection */}
          {multiCampus && (targetAudience === 'campus' || targetAudience === 'residence_hall' || targetAudience === 'floor') && (
            <Card variant="default" padding="md" style={styles.selectionCard}>
              <Text style={[styles.selectionLabel, { color: theme.text.secondary }]}>
                Select Campus
              </Text>
              <View style={styles.selectionButtons}>
                {campuses.map((campus) => (
                  <TouchableOpacity accessibilityRole="button"
                    key={campus.id}
                    onPress={() => {
                      setTargetCampusId(campus.id);
                      setTargetHallId(null);
                    }}
                    style={[
                      styles.selectionButton,
                      {
                        backgroundColor: targetCampusId === campus.id
                          ? theme.text.accent
                          : theme.background.card,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.selectionButtonText,
                        { color: targetCampusId === campus.id ? colors.white : theme.text.primary },
                      ]}
                    >
                      {campus.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          {/* Residence Hall Selection */}
          {(targetAudience === 'residence_hall' || targetAudience === 'floor') && (!multiCampus || targetCampus) && (
            <Card variant="default" padding="md" style={styles.selectionCard}>
              <Text style={[styles.selectionLabel, { color: theme.text.secondary }]}>
                Select Residence Hall
              </Text>
              <View style={styles.hallButtons}>
                {hallChoices.length === 0 && (
                  <Text style={[styles.selectionLabel, { color: theme.text.muted }]}>No halls set up yet.</Text>
                )}
                {hallChoices.map((hall) => (
                  <TouchableOpacity accessibilityRole="button"
                    key={hall.id}
                    onPress={() => setTargetHallId(hall.id)}
                    style={[
                      styles.hallButton,
                      {
                        backgroundColor: targetHallId === hall.id
                          ? theme.text.accent
                          : theme.background.card,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.hallButtonText,
                        { color: targetHallId === hall.id ? colors.white : theme.text.primary },
                      ]}
                    >
                      {hall.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          {targetAudience === 'floor' && (
            <Card variant="default" padding="md" style={styles.selectionCard}>
              <Input value={targetFloor} onChangeText={setTargetFloor} label="Floor number" placeholder="3" keyboardType="numeric" />
            </Card>
          )}

          {(mine.data ?? []).length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>Your posts</Text>
              {(mine.data ?? []).map((item) => (
                <Card key={item.id} variant="default" padding="md" style={styles.selectionCard}>
                  <Text style={{ color: theme.text.primary, fontWeight: '600' }}>
                    {item.title}
                    {item.cancelled_at ? ' · Cancelled' : ''}
                  </Text>
                  {!item.cancelled_at && (
                    <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                      <TouchableOpacity
                        onPress={() => {
                          setEditingId(item.id);
                          setTitle(item.title);
                          setContent(item.content);
                        }}
                        accessibilityRole="button"
                      >
                        <Text style={{ color: theme.text.accent }}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => cancelAnnouncement.mutate(item.id)} accessibilityRole="button">
                        <Text style={{ color: theme.text.accent }}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </Card>
              ))}
            </>
          )}

          {/* Audience Description */}
          <Card variant="default" padding="md" style={styles.descriptionCard}>
            <Text style={[styles.descriptionText, { color: theme.text.secondary }]}>
              {getAudienceDescription()}
            </Text>
          </Card>
        </ScrollView>

        {/* Send Button */}
        <View style={styles.footer}>
          <Button
            title={editingId ? 'Save changes' : 'Send Announcement'}
            onPress={handleSend}
            loading={loading || updateAnnouncement.isPending}
            disabled={!title.trim() || !content.trim()}
            fullWidth
            icon={<Send size={18} color={colors.white} />}
          />
        </View>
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
    paddingBottom: 120,
  },
  formCard: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  audienceOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  audienceButton: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  audienceText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    textAlign: 'center',
  },
  selectionCard: {
    marginBottom: spacing.lg,
  },
  selectionLabel: {
    fontSize: fontSize.sm,
    marginBottom: spacing.md,
  },
  selectionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  selectionButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  selectionButtonText: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
  },
  hallButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  hallButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
  },
  hallButtonText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  descriptionCard: {},
  descriptionText: {
    fontSize: fontSize.sm,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
});

export default AdminAnnouncementsScreen;
