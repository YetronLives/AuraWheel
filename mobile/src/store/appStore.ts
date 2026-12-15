import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Device-level UI state only. Server data lives in the TanStack Query cache.
interface AppState {
  darkMode: boolean;
  setDarkMode: (darkMode: boolean) => void;
  toggleDarkMode: () => void;

  // Staff previewing the app as a student. Only changes what the UI shows.
  viewAsStudent: boolean;
  setViewAsStudent: (viewAsStudent: boolean) => void;
  toggleViewAsStudent: () => void;

  // Clears per-user UI state on sign-out. The theme is a device preference.
  resetForSignOut: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      darkMode: false,
      setDarkMode: (darkMode) => set({ darkMode }),
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),

      viewAsStudent: false,
      setViewAsStudent: (viewAsStudent) => set({ viewAsStudent }),
      toggleViewAsStudent: () => set((state) => ({ viewAsStudent: !state.viewAsStudent })),

      resetForSignOut: () => set({ viewAsStudent: false }),
    }),
    {
      name: 'app-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ darkMode: state.darkMode }),
    }
  )
);

export default useAppStore;
