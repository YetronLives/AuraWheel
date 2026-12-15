import { useEffect } from 'react';

import { useAppStore } from '../store/appStore';
import { getAppTheme, schoolPalette, type AppTheme } from '../constants/schoolTheme';
import type { School } from '../types';

// Colors for the current screen: light or dark, in Campaura or school colors.
export function useTheme(): AppTheme {
  const darkMode = useAppStore((state) => state.darkMode);
  const palette = useAppStore((state) => (state.schoolTheme ? state.schoolPalette : null));
  return getAppTheme(darkMode, palette);
}

// Keeps the stored school colors in step with the signed-in user's school.
export function useSyncSchoolPalette(school: School | undefined) {
  const setSchoolPalette = useAppStore((state) => state.setSchoolPalette);
  const primary = school?.primary_color ?? null;
  const secondary = school?.secondary_color ?? null;
  const loaded = !!school;

  useEffect(() => {
    if (!loaded) return;
    setSchoolPalette(schoolPalette({ primary_color: primary, secondary_color: secondary }));
  }, [loaded, primary, secondary, setSchoolPalette]);
}
