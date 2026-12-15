import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button } from './Button';
import { useAppStore } from '../store';
import { darkTheme, fontSize, fontWeight, lightTheme, spacing } from '../constants';

interface StateViewProps {
  loading?: boolean;
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

// Centered loading, empty or error state.
export function StateView({
  loading,
  title,
  message,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: StateViewProps) {
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      {loading && <ActivityIndicator size="large" color={theme.text.accent} accessibilityLabel="Loading" />}
      {!!title && <Text style={[styles.title, { color: theme.text.primary }]}>{title}</Text>}
      {!!message && <Text style={[styles.message, { color: theme.text.secondary }]}>{message}</Text>}
      {!!actionLabel && onAction && (
        <Button title={actionLabel} onPress={onAction} style={styles.action} />
      )}
      {!!secondaryLabel && onSecondary && (
        <Button title={secondaryLabel} onPress={onSecondary} variant="ghost" style={styles.secondary} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  title: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, textAlign: 'center' },
  message: { fontSize: fontSize.base, textAlign: 'center', lineHeight: 22 },
  action: { marginTop: spacing.md, minWidth: 200 },
  secondary: { minWidth: 200 },
});

export default StateView;
