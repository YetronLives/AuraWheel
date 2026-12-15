import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Music, FileText, MapPin, Users, Play, ExternalLink, Calendar, Clock, ChevronRight } from 'lucide-react-native';

import { GradientBackground, Card } from '../../components';
import { useAppStore, useAuthStore } from '../../store';
import { fetchCampusPlaces } from '../../services/residenceLife';
import { fetchClassSchedule } from '../../services/schedule';
import { CampusPlace } from '../../types';
import { 
  fontSize, 
  fontWeight, 
  spacing, 
  borderRadius,
  lightTheme, 
  darkTheme,
  colors,
  DAYS_OF_WEEK,
} from '../../constants';
import { RootStackParamList } from '../../navigation/AppNavigator';

type Tab = 'schedule' | 'campus' | 'community' | 'sounds' | 'articles';

const TODAY = DAYS_OF_WEEK[(new Date().getDay() + 6) % 7];

const formatTime = (hhmm: string) => {
  const [h, m] = (hhmm || '').split(':').map((n) => parseInt(n, 10));
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

export function ResourcesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const classSchedule = useAppStore((state) => state.classSchedule);
  const setClassSchedule = useAppStore((state) => state.setClassSchedule);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;
  
  const [activeTab, setActiveTab] = useState<Tab>('schedule');
  const [campusPlaces, setCampusPlaces] = useState<CampusPlace[]>([]);

  useEffect(() => {
    fetchCampusPlaces(user?.campus)
      .then(setCampusPlaces)
      .catch((err) => console.error('Error loading campus places:', err));
  }, [user?.campus]);

  useEffect(() => {
    if (!user) return;
    fetchClassSchedule(user.id)
      .then(setClassSchedule)
      .catch((err) => console.error('Error loading schedule:', err));
  }, [user?.id]);

  const todayClasses = classSchedule
    .filter((c) => c.days?.includes(TODAY))
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const tabs: { id: Tab; label: string; icon: typeof Music }[] = [
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'campus', label: 'Campus', icon: MapPin },
    { id: 'community', label: 'Community', icon: Users },
    { id: 'sounds', label: 'Sounds', icon: Music },
    { id: 'articles', label: 'Articles', icon: FileText },
  ];

  const sounds = [
    { title: 'Rain Sounds', duration: '30 min', category: 'Nature' },
    { title: 'Ocean Waves', duration: '45 min', category: 'Nature' },
    { title: 'Meditation Music', duration: '20 min', category: 'Calm' },
    { title: 'Study Focus', duration: '60 min', category: 'Focus' },
  ];

  const articles = [
    { title: 'Managing Test Anxiety', readTime: '5 min', category: 'Stress' },
    { title: 'Sleep Hygiene Tips', readTime: '7 min', category: 'Sleep' },
    { title: 'Building Healthy Habits', readTime: '6 min', category: 'Wellness' },
    { title: 'Mindfulness for Students', readTime: '8 min', category: 'Mental Health' },
  ];

  const communities = [
    { name: 'Wellness Warriors', members: 234, activity: 'Active' },
    { name: 'Mindful Students', members: 156, activity: 'Active' },
    { name: 'Study Support', members: 89, activity: 'New' },
    { name: 'Night Owls', members: 67, activity: 'Active' },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'schedule':
        return (
          <View style={styles.listContainer}>
            <TouchableOpacity onPress={() => navigation.navigate('Schedule')}>
              <Card variant="gradient" padding="lg" style={styles.mapCard}>
                <Calendar size={32} color={colors.white} />
                <Text style={styles.mapTitle}>My Class Schedule</Text>
                <Text style={styles.mapSubtitle}>Add your classes, times, and locations</Text>
              </Card>
            </TouchableOpacity>

            <Text style={[styles.resourceName, { color: theme.text.purple }]}>
              Today ({TODAY})
            </Text>
            {todayClasses.length === 0 ? (
              <Card variant="default" padding="lg" style={styles.listCard}>
                <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
                  No classes today. Tap above to manage your schedule.
                </Text>
              </Card>
            ) : (
              todayClasses.map((cls) => (
                <Card key={cls.id} variant="default" padding="md" style={styles.listCard}>
                  <View style={styles.scheduleRow}>
                    <View
                      style={[
                        styles.scheduleStripe,
                        { backgroundColor: cls.color || colors.purple[400] },
                      ]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.resourceName, { color: theme.text.primary }]}>
                        {cls.name}
                      </Text>
                      <View style={styles.scheduleMeta}>
                        <Clock size={14} color={theme.text.accent} />
                        <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
                          {formatTime(cls.start_time)} - {formatTime(cls.end_time)}
                        </Text>
                      </View>
                      {!!cls.location_text && (
                        <View style={styles.scheduleMeta}>
                          <MapPin size={14} color={theme.text.accent} />
                          <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
                            {cls.location_text}
                          </Text>
                        </View>
                      )}
                    </View>
                    <ChevronRight size={18} color={theme.text.muted} />
                  </View>
                </Card>
              ))
            )}
          </View>
        );

      case 'sounds':
        return (
          <View style={styles.gridContainer}>
            {sounds.map((sound, index) => (
              <Card key={index} variant="default" padding="md" style={styles.gridCard}>
                <View style={[styles.soundIcon, { backgroundColor: theme.background.card }]}>
                  <Play size={24} color={theme.text.accent} />
                </View>
                <Text style={[styles.cardTitle, { color: theme.text.primary }]}>
                  {sound.title}
                </Text>
                <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
                  {sound.duration} • {sound.category}
                </Text>
              </Card>
            ))}
          </View>
        );
      
      case 'articles':
        return (
          <View style={styles.listContainer}>
            {articles.map((article, index) => (
              <Card key={index} variant="default" padding="md" style={styles.listCard} onPress={() => {}}>
                <View style={styles.articleContent}>
                  <View style={styles.articleText}>
                    <Text style={[styles.cardTitle, { color: theme.text.primary }]}>
                      {article.title}
                    </Text>
                    <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
                      {article.readTime} read • {article.category}
                    </Text>
                  </View>
                  <ExternalLink size={20} color={theme.text.muted} />
                </View>
              </Card>
            ))}
          </View>
        );
      
      case 'campus':
        return (
          <View style={styles.listContainer}>
            <TouchableOpacity onPress={() => navigation.navigate('CampusMap')}>
              <Card variant="gradient" padding="lg" style={styles.mapCard}>
                <MapPin size={32} color={colors.white} />
                <Text style={styles.mapTitle}>View Campus Map</Text>
                <Text style={styles.mapSubtitle}>Find wellness resources near you</Text>
              </Card>
            </TouchableOpacity>
            
            {campusPlaces.map((place) => (
              <Card key={place.id} variant="default" padding="md" style={styles.listCard}>
                <Text style={[styles.resourceName, { color: theme.text.primary }]}>
                  {place.name}
                </Text>
                {!!place.address && (
                  <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
                    {place.address}
                  </Text>
                )}
                {!!place.hours && (
                  <Text style={[styles.resourceHours, { color: theme.text.accent }]}>
                    {place.hours}
                  </Text>
                )}
              </Card>
            ))}
          </View>
        );
      
      case 'community':
        return (
          <View style={styles.listContainer}>
            <TouchableOpacity onPress={() => navigation.navigate('StudyBuddies')}>
              <Card variant="gradient" padding="lg" style={styles.mapCard}>
                <Users size={32} color={colors.white} />
                <Text style={styles.mapTitle}>Find Study Buddies</Text>
                <Text style={styles.mapSubtitle}>Connect with students in your major</Text>
              </Card>
            </TouchableOpacity>
            
            {communities.map((community, index) => (
              <Card key={index} variant="default" padding="md" style={styles.listCard}>
                <View style={styles.communityHeader}>
                  <Text style={[styles.resourceName, { color: theme.text.primary }]}>
                    {community.name}
                  </Text>
                  <View style={[
                    styles.activityBadge,
                    { backgroundColor: community.activity === 'New' ? colors.green[100] : colors.blue[100] }
                  ]}>
                    <Text style={[
                      styles.activityText,
                      { color: community.activity === 'New' ? colors.green[600] : colors.blue[600] }
                    ]}>
                      {community.activity}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.cardMeta, { color: theme.text.secondary }]}>
                  {community.members} members
                </Text>
              </Card>
            ))}
          </View>
        );
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <Text style={[styles.title, { color: theme.text.primary }]}>Resources</Text>
        
        {/* Tabs - Horizontally scrollable */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.tabScrollView}
          contentContainerStyle={styles.tabContainer}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[
                  styles.tab,
                  { backgroundColor: isActive ? theme.text.accent : 'transparent' },
                ]}
              >
                <Icon size={18} color={isActive ? colors.white : theme.text.secondary} />
                <Text
                  style={[
                    styles.tabText,
                    { color: isActive ? colors.white : theme.text.secondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {renderContent()}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.lg,
  },
  tabScrollView: {
    flexGrow: 0,
    marginBottom: spacing.lg,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    alignItems: 'center',
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.pill,
    gap: spacing.xs,
  },
  tabText: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: 0,
    paddingBottom: 120,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  gridCard: {
    width: '47%',
  },
  soundIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.xs,
  },
  cardMeta: {
    fontSize: fontSize.sm,
  },
  listContainer: {
    gap: spacing.md,
  },
  listCard: {},
  articleContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  articleText: {
    flex: 1,
  },
  mapCard: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  mapTitle: {
    color: colors.white,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.md,
  },
  mapSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  resourceName: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  resourceHours: {
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  communityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activityBadge: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.pill,
  },
  activityText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  scheduleStripe: {
    width: 5,
    alignSelf: 'stretch',
    borderRadius: 3,
    minHeight: 40,
  },
  scheduleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
});

export default ResourcesScreen;
