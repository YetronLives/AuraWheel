import { useAppStore } from '../store/appStore';

beforeEach(() => {
  useAppStore.setState({ darkMode: false, viewAsStudent: false });
});

describe('appStore', () => {
  it('toggles dark mode', () => {
    expect(useAppStore.getState().darkMode).toBe(false);
    useAppStore.getState().toggleDarkMode();
    expect(useAppStore.getState().darkMode).toBe(true);
    useAppStore.getState().toggleDarkMode();
    expect(useAppStore.getState().darkMode).toBe(false);
  });

  it('toggles the staff student preview', () => {
    useAppStore.getState().toggleViewAsStudent();
    expect(useAppStore.getState().viewAsStudent).toBe(true);
  });

  it('clears per-user state on sign-out but keeps the theme', () => {
    useAppStore.setState({ darkMode: true, viewAsStudent: true });
    useAppStore.getState().resetForSignOut();
    expect(useAppStore.getState().viewAsStudent).toBe(false);
    expect(useAppStore.getState().darkMode).toBe(true);
  });
});
