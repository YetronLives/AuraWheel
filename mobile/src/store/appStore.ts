import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  MoodLog, 
  WellnessMetrics, 
  ClassSchedule, 
  StudyGroup, 
  Announcement,
  Task,
  DailyMoodSummary,
  WeeklyMoodSummary,
  MonthlyMoodSummary,
  YearlyMoodSummary,
} from '../types';

interface AppState {
  // Theme
  darkMode: boolean;
  setDarkMode: (darkMode: boolean) => void;
  toggleDarkMode: () => void;
  
  // Mood & Wellness
  moodLogs: MoodLog[];
  currentWellness: WellnessMetrics | null;
  setMoodLogs: (logs: MoodLog[]) => void;
  addMoodLog: (log: MoodLog) => void;
  setCurrentWellness: (wellness: WellnessMetrics | null) => void;
  
  // Mood Summaries
  dailySummaries: DailyMoodSummary[];
  weeklySummaries: WeeklyMoodSummary[];
  monthlySummaries: MonthlyMoodSummary[];
  yearlySummaries: YearlyMoodSummary[];
  setDailySummaries: (summaries: DailyMoodSummary[]) => void;
  setWeeklySummaries: (summaries: WeeklyMoodSummary[]) => void;
  setMonthlySummaries: (summaries: MonthlyMoodSummary[]) => void;
  setYearlySummaries: (summaries: YearlyMoodSummary[]) => void;
  
  // Tasks (Focus Sort)
  tasks: Task[];
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  removeTask: (taskId: string) => void;
  
  // Schedule
  classSchedule: ClassSchedule[];
  setClassSchedule: (schedule: ClassSchedule[]) => void;
  addClass: (classItem: ClassSchedule) => void;
  updateClass: (classId: string, updates: Partial<ClassSchedule>) => void;
  removeClass: (classId: string) => void;
  
  // Groups
  studyGroups: StudyGroup[];
  joinedGroups: string[];
  setStudyGroups: (groups: StudyGroup[]) => void;
  setJoinedGroups: (groupIds: string[]) => void;
  joinGroup: (groupId: string) => void;
  leaveGroup: (groupId: string) => void;
  
  // Announcements
  announcements: Announcement[];
  setAnnouncements: (announcements: Announcement[]) => void;
  addAnnouncement: (announcement: Announcement) => void;
  
  // UI State
  isRefreshing: boolean;
  setIsRefreshing: (refreshing: boolean) => void;
  
  // Reset
  resetApp: () => void;
}

const initialState = {
  darkMode: false,
  moodLogs: [] as MoodLog[],
  currentWellness: null as WellnessMetrics | null,
  dailySummaries: [] as DailyMoodSummary[],
  weeklySummaries: [] as WeeklyMoodSummary[],
  monthlySummaries: [] as MonthlyMoodSummary[],
  yearlySummaries: [] as YearlyMoodSummary[],
  tasks: [] as Task[],
  classSchedule: [] as ClassSchedule[],
  studyGroups: [] as StudyGroup[],
  joinedGroups: [] as string[],
  announcements: [] as Announcement[],
  isRefreshing: false,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialState,
      
      // Theme
      setDarkMode: (darkMode) => set({ darkMode }),
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
      
      // Mood & Wellness
      setMoodLogs: (moodLogs) => set({ moodLogs }),
      addMoodLog: (log) => set((state) => ({ 
        moodLogs: [log, ...state.moodLogs] 
      })),
      setCurrentWellness: (currentWellness) => set({ currentWellness }),
      
      // Mood Summaries
      setDailySummaries: (dailySummaries) => set({ dailySummaries }),
      setWeeklySummaries: (weeklySummaries) => set({ weeklySummaries }),
      setMonthlySummaries: (monthlySummaries) => set({ monthlySummaries }),
      setYearlySummaries: (yearlySummaries) => set({ yearlySummaries }),
      
      // Tasks (Focus Sort)
      setTasks: (tasks) => set({ tasks }),
      addTask: (task) => set((state) => ({ 
        tasks: [...state.tasks, task] 
      })),
      updateTask: (taskId, updates) => set((state) => ({
        tasks: state.tasks.map((t) => 
          t.id === taskId ? { ...t, ...updates } : t
        )
      })),
      removeTask: (taskId) => set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== taskId)
      })),
      
      // Schedule
      setClassSchedule: (classSchedule) => set({ classSchedule }),
      addClass: (classItem) => set((state) => ({
        classSchedule: [...state.classSchedule, classItem]
      })),
      updateClass: (classId, updates) => set((state) => ({
        classSchedule: state.classSchedule.map((c) =>
          c.id === classId ? { ...c, ...updates } : c
        )
      })),
      removeClass: (classId) => set((state) => ({
        classSchedule: state.classSchedule.filter((c) => c.id !== classId)
      })),
      
      // Groups
      setStudyGroups: (studyGroups) => set({ studyGroups }),
      setJoinedGroups: (joinedGroups) => set({ joinedGroups }),
      joinGroup: (groupId) => set((state) => ({
        joinedGroups: [...state.joinedGroups, groupId]
      })),
      leaveGroup: (groupId) => set((state) => ({
        joinedGroups: state.joinedGroups.filter((id) => id !== groupId)
      })),
      
      // Announcements
      setAnnouncements: (announcements) => set({ announcements }),
      addAnnouncement: (announcement) => set((state) => ({
        announcements: [announcement, ...state.announcements]
      })),
      
      // UI State
      setIsRefreshing: (isRefreshing) => set({ isRefreshing }),
      
      // Reset
      resetApp: () => set(initialState),
    }),
    {
      name: 'app-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        darkMode: state.darkMode,
        classSchedule: state.classSchedule,
        joinedGroups: state.joinedGroups,
      }),
    }
  )
);

export default useAppStore;
