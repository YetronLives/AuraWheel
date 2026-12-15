import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';

import { useAppStore } from '../store';
import { darkTheme, fontSize, fontWeight, lightTheme, spacing } from '../constants';

interface ScreenHeaderProps {
  title: string;
  right?: React.ReactNode;
  onBack?: () => void;
}

// Back arrow, centered title and an optional action for stack screens.
export function ScreenHeader({ title, right, onBack }: ScreenHeaderProps) {
  const navigation = useNavigation();
  const darkMode = useAppStore((state) => state.darkMode);
  const theme = darkMode ? darkTheme : lightTheme;

  return (
    <View style={styles.header}>
      <TouchableOpacity
        onPress={onBack ?? (() => navigation.goBack())}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        hitSlop={12}
      >
        <ArrowLeft size={24} color={theme.text.primary} />
      </TouchableOpacity>
      <Text style={[styles.title, { color: theme.text.primary }]} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  title: { flex: 1, textAlign: 'center', fontSize: fontSize.lg, fontWeight: fontWeight.semibold, marginHorizontal: spacing.md },
  right: { minWidth: 24, alignItems: 'flex-end' },
});

export default ScreenHeader;
