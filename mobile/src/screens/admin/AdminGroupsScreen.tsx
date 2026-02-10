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
import { ArrowLeft, Plus, Users, Edit, Trash2, Check } from 'lucide-react-native';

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
import { StudyGroup } from '../../types';

// Sample pending requests
const PENDING_REQUESTS = [
  { id: 'req1', major: 'Mechanical Engineering', requestedBy: 'John S.', date: '2 days ago' },
  { id: 'req2', major: 'Biology', requestedBy: 'Sarah M.', date: '3 days ago' },
];

export function AdminGroupsScreen() {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const { user } = useAuthStore();
  const theme = darkMode ? darkTheme : lightTheme;

  const [pendingRequests, setPendingRequests] = useState(PENDING_REQUESTS);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: '', major: '', location: '' });

  const handleApprove = async (requestId: string, major: string) => {
    try {
      await supabase.from('study_groups').insert({
        name: `${major} Study Group`,
        major,
        location: 'TBD',
        created_by: user?.id,
      });

      setPendingRequests(pendingRequests.filter((r) => r.id !== requestId));
      Alert.alert('Success', `${major} group has been created!`);
    } catch (error) {
      console.error('Error approving request:', error);
      Alert.alert('Error', 'Failed to create group');
    }
  };

  const handleReject = (requestId: string) => {
    Alert.alert(
      'Reject Request',
      'Are you sure you want to reject this request?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: () => {
            setPendingRequests(pendingRequests.filter((r) => r.id !== requestId));
          },
        },
      ]
    );
  };

  const handleCreateGroup = async () => {
    if (!newGroup.name || !newGroup.major || !user) return;

    try {
      await supabase.from('study_groups').insert({
        name: newGroup.name,
        major: newGroup.major,
        location: newGroup.location || 'TBD',
        created_by: user.id,
      });

      setNewGroup({ name: '', major: '', location: '' });
      setShowCreateForm(false);
      Alert.alert('Success', 'Group created successfully!');
    } catch (error) {
      console.error('Error creating group:', error);
      Alert.alert('Error', 'Failed to create group');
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
            Manage Groups
          </Text>
          <TouchableOpacity onPress={() => setShowCreateForm(!showCreateForm)}>
            <Plus size={24} color={theme.text.accent} />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Create New Group Form */}
          {showCreateForm && (
            <Card variant="default" padding="lg" style={styles.formCard}>
              <Text style={[styles.formTitle, { color: theme.text.primary }]}>
                Create New Group
              </Text>
              <Input
                value={newGroup.name}
                onChangeText={(text) => setNewGroup({ ...newGroup, name: text })}
                placeholder="Group Name"
                label="Name"
              />
              <Input
                value={newGroup.major}
                onChangeText={(text) => setNewGroup({ ...newGroup, major: text })}
                placeholder="e.g., Computer Science"
                label="Major"
              />
              <Input
                value={newGroup.location}
                onChangeText={(text) => setNewGroup({ ...newGroup, location: text })}
                placeholder="e.g., Library, Room 204"
                label="Location"
              />
              <View style={styles.formButtons}>
                <Button
                  title="Cancel"
                  onPress={() => setShowCreateForm(false)}
                  variant="ghost"
                />
                <Button
                  title="Create"
                  onPress={handleCreateGroup}
                  disabled={!newGroup.name || !newGroup.major}
                />
              </View>
            </Card>
          )}

          {/* Pending Requests */}
          {pendingRequests.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
                Pending Requests ({pendingRequests.length})
              </Text>
              {pendingRequests.map((request) => (
                <Card key={request.id} variant="default" padding="md" style={styles.requestCard}>
                  <View style={styles.requestContent}>
                    <View style={styles.requestInfo}>
                      <Text style={[styles.requestMajor, { color: theme.text.primary }]}>
                        {request.major}
                      </Text>
                      <Text style={[styles.requestMeta, { color: theme.text.secondary }]}>
                        Requested by {request.requestedBy} • {request.date}
                      </Text>
                    </View>
                    <View style={styles.requestActions}>
                      <TouchableOpacity
                        onPress={() => handleApprove(request.id, request.major)}
                        style={[styles.actionButton, { backgroundColor: colors.green[100] }]}
                      >
                        <Check size={20} color={colors.green[600]} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleReject(request.id)}
                        style={[styles.actionButton, { backgroundColor: colors.red[100] }]}
                      >
                        <Trash2 size={20} color={colors.red[600]} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </Card>
              ))}
            </>
          )}

          {/* Active Groups Stats */}
          <Text style={[styles.sectionTitle, { color: theme.text.purple }]}>
            Active Groups Overview
          </Text>
          <Card variant="default" padding="lg" style={styles.statsCard}>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.text.primary }]}>12</Text>
                <Text style={[styles.statLabel, { color: theme.text.secondary }]}>Active Groups</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.text.primary }]}>847</Text>
                <Text style={[styles.statLabel, { color: theme.text.secondary }]}>Total Members</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: theme.text.primary }]}>23</Text>
                <Text style={[styles.statLabel, { color: theme.text.secondary }]}>Sessions/Week</Text>
              </View>
            </View>
          </Card>

          {/* Tips */}
          <Card variant="default" padding="md" style={styles.tipsCard}>
            <Text style={[styles.tipsTitle, { color: theme.text.primary }]}>
              💡 Group Management Tips
            </Text>
            <Text style={[styles.tipsText, { color: theme.text.secondary }]}>
              • Encourage groups to meet regularly{'\n'}
              • Consider creating groups for popular majors{'\n'}
              • Monitor group activity and engagement{'\n'}
              • Merge inactive groups with similar ones
            </Text>
          </Card>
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
  formCard: {
    marginBottom: spacing.xl,
  },
  formTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.lg,
  },
  formButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
    marginBottom: spacing.md,
  },
  requestCard: {
    marginBottom: spacing.md,
  },
  requestContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  requestInfo: {
    flex: 1,
  },
  requestMajor: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    marginBottom: spacing.xs,
  },
  requestMeta: {
    fontSize: fontSize.sm,
  },
  requestActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsCard: {
    marginBottom: spacing.xl,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
  },
  statLabel: {
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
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
});

export default AdminGroupsScreen;
