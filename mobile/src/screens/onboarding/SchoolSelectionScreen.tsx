import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Search, ChevronRight, GraduationCap } from 'lucide-react-native';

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
  SCHOOLS,
} from '../../constants';
import { OnboardingStackParamList } from '../../navigation/OnboardingNavigator';

type SchoolSelectionScreenNavigationProp = NativeStackNavigationProp<
  OnboardingStackParamList,
  'SchoolSelection'
>;

interface SchoolSelectionScreenProps {
  navigation: SchoolSelectionScreenNavigationProp;
}

export function SchoolSelectionScreen({ navigation }: SchoolSelectionScreenProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const { user, setUser } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSchool, setSelectedSchool] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const filteredSchools = SCHOOLS.filter((school) =>
    school.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    school.shortName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleContinue = async () => {
    if (!selectedSchool || !user) return;

    setLoading(true);
    try {
      await supabase
        .from('users')
        .update({ school: selectedSchool })
        .eq('id', user.id);

      setUser({ ...user, school: selectedSchool });
      navigation.navigate('ResidentVerification');
    } catch (error) {
      console.error('Error updating school:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.greeting, { color: theme.text.purple }]}>
              Hey, {user?.name || 'Friend'}!
            </Text>
            <Text style={[styles.title, { color: theme.text.primary }]}>
              What school do you attend?
            </Text>
            <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
              This helps us personalize your experience and connect you with campus resources.
            </Text>
          </View>

          {/* Search */}
          <Input
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search for your school..."
            leftIcon={<Search size={20} color={theme.text.muted} />}
            style={styles.searchInput}
          />

          {/* School List */}
          <View style={styles.schoolList}>
            {filteredSchools.map((school) => (
              <TouchableOpacity
                key={school.name}
                onPress={() => setSelectedSchool(school.name)}
                activeOpacity={0.7}
              >
                <Card
                  variant={selectedSchool === school.name ? 'gradient' : 'default'}
                  padding="md"
                  style={[
                    styles.schoolCard,
                    selectedSchool === school.name && styles.selectedCard,
                  ]}
                >
                  <View style={styles.schoolContent}>
                    <View style={[styles.iconContainer, { backgroundColor: theme.background.card }]}>
                      <GraduationCap size={24} color={theme.text.accent} />
                    </View>
                    <View style={styles.schoolInfo}>
                      <Text style={[styles.schoolName, { color: selectedSchool === school.name ? colors.white : theme.text.primary }]}>
                        {school.name}
                      </Text>
                      <Text style={[styles.schoolShort, { color: selectedSchool === school.name ? 'rgba(255,255,255,0.8)' : theme.text.secondary }]}>
                        {school.shortName}
                      </Text>
                    </View>
                    <ChevronRight size={20} color={selectedSchool === school.name ? colors.white : theme.text.muted} />
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Continue Button */}
        <View style={styles.footer}>
          <Button
            title="Continue"
            onPress={handleContinue}
            loading={loading}
            disabled={!selectedSchool}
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
  scrollContent: {
    padding: spacing.xl,
    paddingBottom: 100,
  },
  header: {
    marginBottom: spacing.xl,
  },
  greeting: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.sm,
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
  searchInput: {
    marginBottom: spacing.lg,
  },
  schoolList: {
    gap: spacing.md,
  },
  schoolCard: {
    marginBottom: spacing.sm,
  },
  selectedCard: {
    borderWidth: 0,
  },
  schoolContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  schoolInfo: {
    flex: 1,
  },
  schoolName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  schoolShort: {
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
});

export default SchoolSelectionScreen;
