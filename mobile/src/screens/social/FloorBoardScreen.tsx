import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';

import { Button, Card, GradientBackground, StateView } from '../../components';
import { useCurrentUser, useProfiles, useRoles } from '../../api/profile';
import { useBlockUser, useCreateFloorPost, useDeleteFloorPost, useFloorPosts, useReportFloorPost } from '../../api/experience';
import { errorMessage } from '../../api/errors';
import { borderRadius, fontSize, fontWeight, spacing } from '../../constants';
import { useTheme } from '../../hooks/useTheme';

const timeAgo = (iso: string) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 60) return `${Math.max(minutes, 1)}m ago`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

export function FloorBoardScreen() {
  const navigation = useNavigation();
  const theme = useTheme();
  const user = useCurrentUser();
  const { isStaffView } = useRoles();
  const posts = useFloorPosts();
  const createPost = useCreateFloorPost();
  const removePost = useDeleteFloorPost();
  const reportPost = useReportFloorPost();
  const blockUser = useBlockUser();
  const [body, setBody] = useState('');
  const [floorOnly, setFloorOnly] = useState(false);
  const authors = useProfiles((posts.data ?? []).map((post) => post.author_id));

  if (!user || (!user.residence_hall_id && !isStaffView)) {
    return (
      <GradientBackground>
        <SafeAreaView style={styles.container}>
          <StateView title="For residents" message="The hall board is for people who live in a residence hall." />
        </SafeAreaView>
      </GradientBackground>
    );
  }

  const send = async () => {
    if (!body.trim()) return;
    try {
      await createPost.mutateAsync({ body, floorOnly });
      setBody('');
    } catch (error) {
      Alert.alert('Could not post', errorMessage(error));
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text.primary }]}>Hall board</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.hint, { color: theme.text.secondary }]}>
            {user.residence_hall
              ? `A note for ${user.residence_hall}. Dinner plans and study groups. People outside your hall cannot see this.`
              : 'Posts from residence halls. Students who do not live on campus cannot see this board.'}
          </Text>
          {!!user.residence_hall_id && (
            <TextInput
              value={body}
              onChangeText={setBody}
              placeholder="Dinner at 6, or study group in the lounge"
              placeholderTextColor={theme.input.placeholder}
              maxLength={280}
              style={[styles.input, { color: theme.text.primary, backgroundColor: theme.input.background, borderColor: theme.input.border }]}
            />
          )}
          {!!user.residence_hall_id && user.floor != null && (
            <TouchableOpacity onPress={() => setFloorOnly((value) => !value)} accessibilityRole="checkbox" accessibilityState={{ checked: floorOnly }}>
              <Text style={{ color: theme.text.accent }}>{floorOnly ? `Posting to floor ${user.floor}` : 'Posting to the whole hall'}</Text>
            </TouchableOpacity>
          )}
          {!!user.residence_hall_id && <Button title="Post" onPress={send} loading={createPost.isPending} />}
          {(posts.data ?? []).map((post) => {
            const mine = post.author_id === user.id;
            const name = authors.data?.get(post.author_id)?.name ?? 'Resident';
            return (
              <Card key={post.id} variant="default" padding="md" style={styles.card}>
                <Text style={[styles.body, { color: theme.text.primary }]}>{post.body}</Text>
                <Text style={[styles.meta, { color: theme.text.muted }]}>
                  {name}
                  {post.floor != null ? ` · Floor ${post.floor}` : ' · Whole hall'} · {timeAgo(post.created_at)}
                </Text>
                <View style={styles.actions}>
                  {mine ? (
                    <TouchableOpacity onPress={() => removePost.mutate(post.id)} accessibilityRole="button">
                      <Text style={{ color: theme.text.accent }}>Remove</Text>
                    </TouchableOpacity>
                  ) : (
                    <>
                      <TouchableOpacity
                        onPress={() =>
                          Alert.alert('Report this post', 'Staff will see the report.', [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Spam', onPress: () => reportPost.mutate({ postId: post.id, reason: 'Spam' }) },
                            { text: 'Harassment', onPress: () => reportPost.mutate({ postId: post.id, reason: 'Harassment' }) },
                          ])
                        }
                        accessibilityRole="button"
                      >
                        <Text style={{ color: theme.text.secondary }}>Report</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          Alert.alert('Block this person', 'You will stop seeing their posts.', [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Block', style: 'destructive', onPress: () => blockUser.mutate(post.author_id) },
                          ])
                        }
                        accessibilityRole="button"
                      >
                        <Text style={{ color: theme.text.secondary }}>Block</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </Card>
            );
          })}
          {posts.isSuccess && posts.data.length === 0 && (
            <StateView title="Nothing posted yet" message="Be the first to suggest dinner or a study group." />
          )}
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xl, marginBottom: spacing.md },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold },
  content: { padding: spacing.xl, paddingTop: 0, paddingBottom: 80, gap: spacing.md },
  hint: { fontSize: fontSize.sm, lineHeight: 20 },
  input: { borderWidth: 1, borderRadius: borderRadius.lg, padding: spacing.md, minHeight: 80, textAlignVertical: 'top' },
  card: { marginBottom: spacing.sm },
  body: { fontSize: fontSize.base },
  meta: { fontSize: fontSize.sm, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm },
});

export default FloorBoardScreen;
