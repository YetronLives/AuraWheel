import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';

import { Button, Card, GradientBackground, StateView } from '../../components';
import { useAcceptShoutout, useDeclineShoutout, useMyShoutouts, usePendingShoutouts } from '../../api/experience';
import { fontSize, fontWeight, spacing } from '../../constants';
import { useTheme } from '../../hooks/useTheme';

export function ShoutOutsScreen() {
  const navigation = useNavigation();
  const theme = useTheme();
  const pending = usePendingShoutouts();
  const accepted = useMyShoutouts();
  const accept = useAcceptShoutout();
  const decline = useDeclineShoutout();

  return (
    <GradientBackground>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12}>
            <ArrowLeft size={24} color={theme.text.primary} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text.primary }]}>Shout-outs</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={[styles.hint, { color: theme.text.secondary }]}>
            A staff member can write you a note. You see the words only after you agree. Nobody else sees it.
          </Text>
          {(pending.data ?? []).map((item) => (
            <Card key={item.id} variant="default" padding="md">
              <Text style={[styles.cardTitle, { color: theme.text.primary }]}>A staff member wrote you a note</Text>
              <View style={styles.actions}>
                <Button title="See it" size="sm" onPress={() => accept.mutate(item.id)} loading={accept.isPending} />
                <Button title="Not now" size="sm" variant="outline" onPress={() => decline.mutate(item.id)} />
              </View>
            </Card>
          ))}
          {(accepted.data ?? []).map((item) => (
            <Card key={item.id} variant="default" padding="md">
              <Text style={[styles.cardTitle, { color: theme.text.primary }]}>{item.message}</Text>
              <Text style={[styles.meta, { color: theme.text.muted }]}>
                {item.created_at ? new Date(item.created_at).toLocaleDateString() : ''}
              </Text>
            </Card>
          ))}
          {pending.isSuccess && accepted.isSuccess && pending.data.length === 0 && accepted.data.length === 0 && (
            <StateView title="No shout-outs" message="If a staff member writes one for you, it will wait here until you agree to read it." />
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
  content: { padding: spacing.xl, paddingTop: 0, gap: spacing.md, paddingBottom: 80 },
  hint: { fontSize: fontSize.sm, lineHeight: 20 },
  cardTitle: { fontSize: fontSize.base, fontWeight: fontWeight.semibold },
  meta: { fontSize: fontSize.sm, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
});

export default ShoutOutsScreen;
