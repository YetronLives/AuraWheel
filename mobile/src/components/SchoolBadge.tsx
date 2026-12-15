import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { colors, fontWeight, isHexColor, readableOn } from '../constants';
import type { School } from '../types';

type BadgeSchool = Pick<School, 'name' | 'short_name' | 'logo_url' | 'primary_color' | 'secondary_color'>;

interface SchoolBadgeProps {
  school: BadgeSchool;
  size?: number;
}

const MINOR_WORDS = new Set(['of', 'the', 'and', 'at', 'in', 'for', '&']);

export function schoolInitials(school: Pick<School, 'name' | 'short_name'>): string {
  const short = school.short_name?.trim();
  if (short && short.length <= 4) return short.toUpperCase();
  return school.name
    .split(/\s+/)
    .filter((word) => word && !MINOR_WORDS.has(word.toLowerCase()))
    .map((word) => word[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
}

// Sits next to a school's name, so screen readers skip it.
export function SchoolBadge({ school, size = 40 }: SchoolBadgeProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const radius = size / 2;
  const showLogo = !!school.logo_url?.startsWith('https://') && !logoFailed;

  if (showLogo) {
    return (
      <Image
        source={{ uri: school.logo_url! }}
        onError={() => setLogoFailed(true)}
        resizeMode="contain"
        style={{ width: size, height: size, borderRadius: radius }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    );
  }

  const background = isHexColor(school.primary_color) ? school.primary_color : colors.purple[500];
  const ring = isHexColor(school.secondary_color) ? school.secondary_color : background;
  const initials = schoolInitials(school);
  const scale = initials.length >= 4 ? 0.28 : initials.length === 3 ? 0.32 : 0.4;

  return (
    <View
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: radius, backgroundColor: background, borderColor: ring, borderWidth: Math.max(1, size / 24) },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[styles.initials, { color: readableOn(background), fontSize: size * scale }]} numberOfLines={1}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { fontWeight: fontWeight.bold, letterSpacing: 0.5 },
});

export default SchoolBadge;
