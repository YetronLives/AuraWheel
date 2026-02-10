import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, UserPreferences, UserRole } from '../types';

interface AuthState {
  // User data
  user: User | null;
  preferences: UserPreferences | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isOnboardingComplete: boolean;
  
  // Session
  session: any | null;
  
  // Actions
  setUser: (user: User | null) => void;
  setPreferences: (preferences: UserPreferences | null) => void;
  setSession: (session: any | null) => void;
  setIsLoading: (isLoading: boolean) => void;
  setOnboardingComplete: (complete: boolean) => void;
  logout: () => void;
  
  // Helpers
  isAdmin: () => boolean;
  isRA: () => boolean;
  hasAdminAccess: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      preferences: null,
      isAuthenticated: false,
      isLoading: true,
      isOnboardingComplete: false,
      session: null,
      
      // Actions
      setUser: (user) => set({ 
        user, 
        isAuthenticated: !!user,
      }),
      
      setPreferences: (preferences) => set({ preferences }),
      
      setSession: (session) => set({ 
        session,
        isAuthenticated: !!session,
      }),
      
      setIsLoading: (isLoading) => set({ isLoading }),
      
      setOnboardingComplete: (complete) => set({ isOnboardingComplete: complete }),
      
      logout: () => set({
        user: null,
        preferences: null,
        isAuthenticated: false,
        session: null,
        isOnboardingComplete: false,
      }),
      
      // Helpers
      isAdmin: () => get().user?.role === 'admin',
      isRA: () => get().user?.role === 'ra',
      hasAdminAccess: () => {
        const role = get().user?.role;
        return role === 'admin' || role === 'ra';
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        preferences: state.preferences,
        isOnboardingComplete: state.isOnboardingComplete,
      }),
    }
  )
);

export default useAuthStore;
