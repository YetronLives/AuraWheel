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
import { ArrowLeft, Check } from 'lucide-react-native';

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
} from '../../constants';

export function RequestGroupScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [major, setMajor] = useState('');
  const [description, setDescription] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (!major.trim() || !user) {
      Alert.alert('Error', 'Please enter your major');
      return;
    }

    setLoading(true);
    try {
      await supabase.from('study_groups').insert({
        name: `${major} Study Group`,
        major: major.trim(),
        description: description.trim() || null,
        location: preferredLocation.trim() || 'TBD',
        created_by: user.id,
      });

      setSubmitted(true);
    } catch (error) {
      console.error('Error creating group:', error);
      Alert.alert('Error', 'Failed to submit request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <GradientBackground>
        <SafeAreaView style={styles.container}>
          <View style={styles.successContainer}>
            <View style={[styles.successIcon, { backgroundColor: colors.green[100] }]}>
              <Check size={48} color={colors.green[500]} />
            </View>
            <Text style={[styles.successTitle, { color: theme.text.primary }]}>
              Request Submitted!
            </Text>
            <Text style={[styles.successText, { color: theme.text.secondary }]}>
              We'll notify you when your study group is approved and ready.
            </Text>
            <Button
              title="Back to Study Buddies"
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            />
          </View>
        </SafeAreaView>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text.primary }]}>
            Request New Group
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
            Request a new study group for your major. Once approved, you'll be the founding member!
          </Text>

          <Card variant="default" padding="lg" style={styles.formCard}>
            <Input
              value={major}
              onChangeText={setMajor}
              placeholder="e.g., Computer Science"
              label="Your Major *"
            />

            <Input
              value={description}
              onChangeText={setDescription}
              placeholder="What do you hope to achieve with this group?"
              label="Description (Optional)"
              multiline
              numberOfLines={3}
            />

            <Input
              value={preferredLocation}
              onChangeText={setPreferredLocation}
              placeholder="e.g., Library, Room 204"
              label="Preferred Meeting Location (Optional)"
            />
          </Card>

          {/* Tips */}
          <Card variant="default" padding="md" style={styles.tipsCard}>
            <Text style={[styles.tipsTitle, { color: theme.text.primary }]}>
              💡 Tips for a Great Study Group
            </Text>
            <Text style={[styles.tipsText, { color: theme.text.secondary }]}>
              • Be specific about your major or course{'\n'}
              • Consider scheduling regular meeting times{'\n'}
              • Choose a location convenient for most members{'\n'}
              • Share study resources and notes with your group
            </Text>
          </Card>
        </ScrollView>

        {/* Submit Button */}
        <View style={styles.footer}>
          <Button
            title="Submit Request"
            onPress={handleSubmit}
            loading={loading}
            disabled={!major.trim()}
            fullWidth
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
  subtitle: {
    fontSize: fontSize.base,
    marginBottom: spacing.xl,
    lineHeight: 24,
  },
  formCard: {
    marginBottom: spacing.xl,
  },
  tipsCard: {},
  tipsTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.sm,
  },
  tipsText: {
    fontSize: fontSize.sm,
    lineHeight: 24,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  successTitle: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.md,
  },
  successText: {
    fontSize: fontSize.base,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  backButton: {
    marginTop: spacing.lg,
  },
});

export default RequestGroupScreen;
