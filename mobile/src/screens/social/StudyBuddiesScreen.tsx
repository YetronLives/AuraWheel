import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ArrowLeft, Users, Clock, MapPin, Plus } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { GradientBackground, Button, Card } from '../../components';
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
  gradients,
} from '../../constants';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { StudyGroup } from '../../types';

// Sample data - would come from database in production
const SAMPLE_GROUPS: StudyGroup[] = [
  {
    id: '1',
    name: 'IT Study Group',
    major: 'Information Technology',
    description: 'Weekly study sessions for IT majors',
    location: 'Library, Room 204',
    next_meeting_time: 'Wed, 7:00 PM',
    member_count: 48,
    group_type: 'study',
    is_official: false,
    created_by: '',
    created_at: '',
    updated_at: '',
  },
  {
    id: '2',
    name: 'Nursing Study Group',
    major: 'Nursing',
    description: 'Study group for nursing students',
    location: 'Health Sciences Building',
    next_meeting_time: 'Thu, 6:30 PM',
    member_count: 67,
    group_type: 'study',
    is_official: false,
    created_by: '',
    created_at: '',
    updated_at: '',
  },
  {
    id: '3',
    name: 'CJ Study Group',
    major: 'Criminal Justice',
    description: 'CJ majors study together',
    location: 'Student Center, Room 301',
    next_meeting_time: 'Tue, 5:00 PM',
    member_count: 52,
    group_type: 'study',
    is_official: false,
    created_by: '',
    created_at: '',
    updated_at: '',
  },
  {
    id: '4',
    name: 'Business Admin',
    major: 'Business Administration',
    description: 'Business students unite!',
    location: 'Coles College Building',
    next_meeting_time: 'Mon, 7:30 PM',
    member_count: 91,
    group_type: 'study',
    is_official: false,
    created_by: '',
    created_at: '',
    updated_at: '',
  },
  {
    id: '5',
    name: 'Psychology Group',
    major: 'Psychology',
    description: 'Psych majors study sessions',
    location: 'Social Sciences Building',
    next_meeting_time: 'Fri, 4:00 PM',
    member_count: 73,
    group_type: 'study',
    is_official: false,
    created_by: '',
    created_at: '',
    updated_at: '',
  },
];

const GROUP_GRADIENTS = [
  gradients.wellness.mood.light,
  gradients.wellness.sleep.light,
  gradients.wellness.social.light,
  gradients.wellness.energy.light,
  gradients.wellness.focus.light,
];

export function StudyBuddiesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const darkMode = useAppStore((state) => state.darkMode);
  const { joinedGroups, joinGroup, leaveGroup } = useAppStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [groups, setGroups] = useState<StudyGroup[]>(SAMPLE_GROUPS);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    // Fetch groups from database
    try {
      const { data } = await supabase.from('study_groups').select('*');
      if (data && data.length > 0) {
        setGroups(data);
      }
    } catch (error) {
      console.error('Error fetching groups:', error);
    }
    setRefreshing(false);
  };

  const handleJoinLeave = (groupId: string) => {
    if (joinedGroups.includes(groupId)) {
      leaveGroup(groupId);
    } else {
      joinGroup(groupId);
    }
  };

  const handleOpenChat = (groupId: string, groupName: string) => {
    navigation.navigate('GroupChat', { groupId, groupName });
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
            Study Buddies
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('RequestGroup')}>
            <Plus size={24} color={theme.text.accent} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <Text style={[styles.subtitle, { color: theme.text.secondary }]}>
            Find study partners in your major and connect with fellow students.
          </Text>

          {/* Groups List */}
          {groups.map((group, index) => {
            const gradient = darkMode
              ? Object.values(gradients.wellness)[index % 5].dark
              : GROUP_GRADIENTS[index % GROUP_GRADIENTS.length];
            const isJoined = joinedGroups.includes(group.id);

            return (
              <Card key={group.id} variant="default" padding="none" style={styles.groupCard}>
                <LinearGradient
                  colors={gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.groupHeader}
                >
                  <Text style={styles.groupMajor}>{group.major}</Text>
                </LinearGradient>
                
                <View style={styles.groupContent}>
                  <View style={styles.groupStats}>
                    <View style={styles.statRow}>
                      <Users size={16} color={theme.text.accent} />
                      <Text style={[styles.statText, { color: theme.text.secondary }]}>
                        {group.member_count} members
                      </Text>
                    </View>
                    <View style={styles.statRow}>
                      <Clock size={16} color={theme.text.accent} />
                      <Text style={[styles.statText, { color: theme.text.secondary }]}>
                        {group.next_meeting_time}
                      </Text>
                    </View>
                    <View style={styles.statRow}>
                      <MapPin size={16} color={theme.text.accent} />
                      <Text style={[styles.statText, { color: theme.text.secondary }]}>
                        {group.location}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.groupActions}>
                    <Button
                      title={isJoined ? 'Leave' : 'Join'}
                      onPress={() => handleJoinLeave(group.id)}
                      variant={isJoined ? 'outline' : 'primary'}
                      size="sm"
                      style={styles.actionButton}
                    />
                    {isJoined && (
                      <Button
                        title="Chat"
                        onPress={() => handleOpenChat(group.id, group.major ?? group.name)}
                        variant="secondary"
                        size="sm"
                        style={styles.actionButton}
                      />
                    )}
                  </View>
                </View>
              </Card>
            );
          })}

          {/* Request New Group */}
          <TouchableOpacity onPress={() => navigation.navigate('RequestGroup')}>
            <Card variant="default" padding="lg" style={styles.requestCard}>
              <Plus size={32} color={theme.text.accent} />
              <Text style={[styles.requestTitle, { color: theme.text.primary }]}>
                Request a New Group
              </Text>
              <Text style={[styles.requestText, { color: theme.text.secondary }]}>
                Don't see your major? Request a new study group!
              </Text>
            </Card>
          </TouchableOpacity>
        </ScrollView>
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
    paddingBottom: 100,
  },
  subtitle: {
    fontSize: fontSize.base,
    marginBottom: spacing.xl,
    lineHeight: 24,
  },
  groupCard: {
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  groupHeader: {
    padding: spacing.md,
  },
  groupMajor: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    color: colors.white,
  },
  groupContent: {
    padding: spacing.md,
  },
  groupStats: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statText: {
    fontSize: fontSize.sm,
  },
  groupActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  requestCard: {
    alignItems: 'center',
    borderStyle: 'dashed',
    borderWidth: 2,
    borderColor: colors.gray[300],
  },
  requestTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  requestText: {
    fontSize: fontSize.sm,
    textAlign: 'center',
  },
});

export default StudyBuddiesScreen;
