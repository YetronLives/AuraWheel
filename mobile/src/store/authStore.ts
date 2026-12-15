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

  // When a staff member (RA/admin) chooses to preview the app as a regular
  // student. This only affects what the UI shows, never the user's real role.
  viewAsStudent: boolean;
  
  // Session
  session: any | null;
  
  // Actions
  setUser: (user: User | null) => void;
  setPreferences: (preferences: UserPreferences | null) => void;
  setSession: (session: any | null) => void;
  setIsLoading: (isLoading: boolean) => void;
  setOnboardingComplete: (complete: boolean) => void;
  setViewAsStudent: (viewAsStudent: boolean) => void;
  toggleViewAsStudent: () => void;
  logout: () => void;
  
  // Helpers
  isAdmin: () => boolean;
  isRA: () => boolean;
  isCA: () => boolean;
  isCC: () => boolean;
  // Supervisor = Community Coordinator or admin.
  isSupervisor: () => boolean;
  // Staff = admin, RA, CA, or CC (anyone with staff tools).
  hasAdminAccess: () => boolean;
  // Whether staff tools/views should currently be shown. False when a staff
  // member is previewing the app as a student.
  isStaffView: () => boolean;
  // Human-readable label for the current user's role.
  roleLabel: () => string;
}

const STAFF_ROLES: UserRole[] = ['admin', 'ra', 'ca', 'cc'];

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  ra: 'RA',
  ca: 'CA',
  cc: 'Community Coordinator',
  admin: 'Admin',
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      preferences: null,
      isAuthenticated: false,
      isLoading: true,
      isOnboardingComplete: false,
      viewAsStudent: false,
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

      setViewAsStudent: (viewAsStudent) => set({ viewAsStudent }),
      toggleViewAsStudent: () => set((state) => ({ viewAsStudent: !state.viewAsStudent })),
      
      logout: () => set({
        user: null,
        preferences: null,
        isAuthenticated: false,
        session: null,
        isOnboardingComplete: false,
        viewAsStudent: false,
      }),
      
      // Helpers
      isAdmin: () => get().user?.role === 'admin',
      isRA: () => get().user?.role === 'ra',
      isCA: () => get().user?.role === 'ca',
      isCC: () => get().user?.role === 'cc',
      isSupervisor: () => {
        const role = get().user?.role;
        return role === 'admin' || role === 'cc';
      },
      hasAdminAccess: () => {
        const role = get().user?.role;
        return !!role && STAFF_ROLES.includes(role);
      },
      isStaffView: () => {
        const { user, viewAsStudent } = get();
        const role = user?.role;
        return !!role && STAFF_ROLES.includes(role) && !viewAsStudent;
      },
      roleLabel: () => {
        const role = get().user?.role;
        return role ? ROLE_LABELS[role] : 'Student';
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
