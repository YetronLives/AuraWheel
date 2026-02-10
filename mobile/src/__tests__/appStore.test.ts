import { useAppStore } from '../store/appStore';

// Reset store before each test
beforeEach(() => {
  useAppStore.setState({
    darkMode: false,
    moodLogs: [],
    currentWellness: null,
    notifications: [],
    selectedSchool: null,
    goals: [],
    loggingPreferences: null,
  });
});

describe('AppStore', () => {
  it('should toggle dark mode', () => {
    const { toggleDarkMode, darkMode } = useAppStore.getState();
    
    expect(darkMode).toBe(false);
    toggleDarkMode();
    expect(useAppStore.getState().darkMode).toBe(true);
    toggleDarkMode();
    expect(useAppStore.getState().darkMode).toBe(false);
  });

  it('should add mood log', () => {
    const { addMoodLog, moodLogs } = useAppStore.getState();
    
    expect(moodLogs).toHaveLength(0);
    
    addMoodLog({
      id: '1',
      user_id: 'user-1',
      primary_emotion: 'Happy',
      secondary_emotion: 'Joyful',
      intensity: 8,
      logged_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    });
    
    expect(useAppStore.getState().moodLogs).toHaveLength(1);
    expect(useAppStore.getState().moodLogs[0].primary_emotion).toBe('Happy');
  });

  it('should set selected school', () => {
    const { setSelectedSchool, selectedSchool } = useAppStore.getState();
    
    expect(selectedSchool).toBeNull();
    setSelectedSchool('Kennesaw State University');
    expect(useAppStore.getState().selectedSchool).toBe('Kennesaw State University');
  });

  it('should update wellness metrics', () => {
    const { setCurrentWellness, currentWellness } = useAppStore.getState();
    
    expect(currentWellness).toBeNull();
    
    setCurrentWellness({
      id: '1',
      user_id: 'user-1',
      mood_score: 75,
      sleep_score: 80,
      social_score: 70,
      energy_score: 65,
      focus_score: 85,
      stress_score: 40,
      balance_score: 72,
      recorded_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    });
    
    expect(useAppStore.getState().currentWellness?.mood_score).toBe(75);
  });
});
