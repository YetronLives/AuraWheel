import React, { useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { onlineManager } from '@tanstack/react-query';
import { WifiOff } from 'lucide-react-native';

import { colors, fontSize, fontWeight, spacing } from '../constants';

const subscribe = (callback: () => void) => onlineManager.subscribe(callback);
const getOnline = () => onlineManager.isOnline();

// Shown while the device is offline; queries pause and resume automatically.
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, getOnline, getOnline);
  const insets = useSafeAreaInsets();
  if (online) return null;
  return (
    <View
      style={[styles.banner, { paddingTop: insets.top + spacing.xs }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <WifiOff size={14} color={colors.white} />
      <Text style={styles.text}>You're offline. Showing saved info where possible.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.xs,
    backgroundColor: colors.gray[700],
  },
  text: { color: colors.white, fontSize: fontSize.sm, fontWeight: fontWeight.medium },
});

export default OfflineBanner;
