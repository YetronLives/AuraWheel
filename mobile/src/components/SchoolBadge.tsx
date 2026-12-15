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

const hasLogo = (school: BadgeSchool) => !!school.logo_url?.startsWith('https://');

const initialsScale = (initials: string) => (initials.length >= 4 ? 0.28 : initials.length === 3 ? 0.32 : 0.4);

// Sits next to a school's name, so screen readers skip it.
export function SchoolBadge({ school, size = 40 }: SchoolBadgeProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const radius = size / 2;
  const showLogo = hasLogo(school) && !logoFailed;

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

  return (
    <View
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: radius, backgroundColor: background, borderColor: ring, borderWidth: Math.max(1, size / 24) },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text style={[styles.initials, { color: readableOn(background), fontSize: size * initialsScale(initials) }]} numberOfLines={1}>
        {initials}
      </Text>
    </View>
  );
}

interface SchoolWatermarkProps {
  school: BadgeSchool;
  color: string;
  size?: number;
}

// Hangs off the right edge of its parent, which should hide overflow.
export function SchoolWatermark({ school, color, size = 190 }: SchoolWatermarkProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const initials = schoolInitials(school);
  const inner = size * 0.74;

  return (
    <View
      pointerEvents="none"
      style={[styles.watermark, { right: -size * 0.28 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={{ width: size, height: size, transform: [{ rotate: '-12deg' }] }}>
        {hasLogo(school) && !logoFailed ? (
          // tintColor fills every opaque pixel, so logos need a transparent background.
          <Image
            source={{ uri: school.logo_url! }}
            onError={() => setLogoFailed(true)}
            resizeMode="contain"
            style={{ width: size, height: size, tintColor: color }}
          />
        ) : (
          <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, borderColor: color, borderWidth: size / 14 }]}>
            <View style={[styles.badge, { width: inner, height: inner, borderRadius: inner / 2, borderColor: color, borderWidth: size / 60 }]}>
              <Text style={[styles.initials, { color, fontSize: size * initialsScale(initials) * 0.9 }]} numberOfLines={1}>
                {initials}
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { fontWeight: fontWeight.bold, letterSpacing: 0.5 },
  watermark: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', opacity: 0.12 },
});

export default SchoolBadge;
