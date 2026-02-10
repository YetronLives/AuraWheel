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
  RESIDENCE_HALLS,
} from '../../constants';
import { TargetAudience, Campus } from '../../types';

export function AdminAnnouncementsScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetAudience, setTargetAudience] = useState<TargetAudience>('all');
  const [targetCampus, setTargetCampus] = useState<Campus | null>(null);
  const [targetHall, setTargetHall] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const audienceOptions: { value: TargetAudience; label: string; icon: typeof Globe }[] = [
    { value: 'all', label: 'All Students', icon: Globe },
    { value: 'campus', label: 'Specific Campus', icon: Building },
    { value: 'residence_hall', label: 'Residence Hall', icon: Users },
  ];

  const handleSend = async () => {
    if (!title.trim() || !content.trim() || !user) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (targetAudience === 'campus' && !targetCampus) {
      Alert.alert('Error', 'Please select a campus');
      return;
    }

    if (targetAudience === 'residence_hall' && (!targetCampus || !targetHall)) {
      Alert.alert('Error', 'Please select a campus and residence hall');
      return;
    }

    setLoading(true);
    try {
      await supabase.from('announcements').insert({
        created_by: user.id,
        title: title.trim(),
        content: content.trim(),
        target_audience: targetAudience,
        target_campus: targetCampus,
        target_residence_hall: targetHall,
      });

      Alert.alert('Success', 'Announcement sent successfully!');
      setTitle('');
      setContent('');
      setTargetAudience('all');
      setTargetCampus(null);
      setTargetHall(null);
    } catch (error) {
      console.error('Error sending announcement:', error);
      Alert.alert('Error', 'Failed to send announcement');
    } finally {
      setLoading(false);
    }
  };

  const getAudienceDescription = () => {
    switch (targetAudience) {
      case 'all':
        return 'This announcement will be sent to all students.';
      case 'campus':
        return targetCampus
          ? `This announcement will be sent to all students on ${targetCampus} campus.`
          : 'Select a campus to target.';
      case 'residence_hall':
        return targetHall
          ? `This announcement will be sent to residents of ${targetHall}.`
          : 'Select a campus and residence hall to target.';
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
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
                  onPress={() => {
                    setTargetAudience(option.value);
                    if (option.value === 'all') {
                      setTargetCampus(null);
                      setTargetHall(null);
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
          {(targetAudience === 'campus' || targetAudience === 'residence_hall') && (
            <Card variant="default" padding="md" style={styles.selectionCard}>
              <Text style={[styles.selectionLabel, { color: theme.text.secondary }]}>
                Select Campus
              </Text>
              <View style={styles.selectionButtons}>
                {(['Kennesaw', 'Marietta'] as Campus[]).map((campus) => (
                  <TouchableOpacity
                    key={campus}
                    onPress={() => {
                      setTargetCampus(campus);
                      setTargetHall(null);
                    }}
                    style={[
                      styles.selectionButton,
                      {
                        backgroundColor: targetCampus === campus
                          ? theme.text.accent
                          : theme.background.card,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.selectionButtonText,
                        { color: targetCampus === campus ? colors.white : theme.text.primary },
                      ]}
                    >
                      {campus}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
          )}

          {/* Residence Hall Selection */}
          {targetAudience === 'residence_hall' && targetCampus && (
            <Card variant="default" padding="md" style={styles.selectionCard}>
              <Text style={[styles.selectionLabel, { color: theme.text.secondary }]}>
                Select Residence Hall
              </Text>
              <View style={styles.hallButtons}>
                {RESIDENCE_HALLS[targetCampus].map((hall) => (
                  <TouchableOpacity
                    key={hall}
                    onPress={() => setTargetHall(hall)}
                    style={[
                      styles.hallButton,
                      {
                        backgroundColor: targetHall === hall
                          ? theme.text.accent
                          : theme.background.card,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.hallButtonText,
                        { color: targetHall === hall ? colors.white : theme.text.primary },
                      ]}
                    >
                      {hall}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>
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
            title="Send Announcement"
            onPress={handleSend}
            loading={loading}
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
