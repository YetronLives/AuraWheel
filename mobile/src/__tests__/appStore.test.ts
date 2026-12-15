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

  it('clears per-user state on sign-out but keeps the theme choices', () => {
    useAppStore.setState({
      darkMode: true,
      viewAsStudent: true,
      schoolTheme: true,
      schoolPalette: { primary: '#ffc629', secondary: '#000000' },
    });
    useAppStore.getState().resetForSignOut();
    expect(useAppStore.getState().viewAsStudent).toBe(false);
    expect(useAppStore.getState().darkMode).toBe(true);
    expect(useAppStore.getState().schoolTheme).toBe(true);
    expect(useAppStore.getState().schoolPalette).toBeNull();
  });
});
