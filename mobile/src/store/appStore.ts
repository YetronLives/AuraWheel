import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { SchoolPalette } from '../constants/schoolTheme';

// Device-level UI state only. Server data lives in the TanStack Query cache.
interface AppState {
  darkMode: boolean;
  setDarkMode: (darkMode: boolean) => void;
  toggleDarkMode: () => void;

  // Whether to dress the app in the signed-in user's school colors.
  schoolTheme: boolean;
  setSchoolTheme: (schoolTheme: boolean) => void;
  // The current school's colors, kept here so the theme is right on the first frame.
  schoolPalette: SchoolPalette | null;
  setSchoolPalette: (schoolPalette: SchoolPalette | null) => void;

  // Staff previewing the app as a student. Only changes what the UI shows.
  viewAsStudent: boolean;
  setViewAsStudent: (viewAsStudent: boolean) => void;
  toggleViewAsStudent: () => void;

  // Clears per-user UI state on sign-out. Theme choices are device preferences.
  resetForSignOut: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      darkMode: false,
      setDarkMode: (darkMode) => set({ darkMode }),
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),

      schoolTheme: false,
      setSchoolTheme: (schoolTheme) => set({ schoolTheme }),
      schoolPalette: null,
      setSchoolPalette: (schoolPalette) => set({ schoolPalette }),

      viewAsStudent: false,
      setViewAsStudent: (viewAsStudent) => set({ viewAsStudent }),
      toggleViewAsStudent: () => set((state) => ({ viewAsStudent: !state.viewAsStudent })),

      resetForSignOut: () => set({ viewAsStudent: false, schoolPalette: null }),
    }),
    {
      name: 'app-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        darkMode: state.darkMode,
        schoolTheme: state.schoolTheme,
        schoolPalette: state.schoolPalette,
      }),
    }
  )
);

export default useAppStore;
