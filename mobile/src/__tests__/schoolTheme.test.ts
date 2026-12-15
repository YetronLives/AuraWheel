import { contrast, darkTheme, getAppTheme, gradients, lightTheme, readableOn, schoolPalette } from '../constants';
import { schoolInitials } from '../components/SchoolBadge';

const KSU = { primary: '#ffc629', secondary: '#000000' };

describe('schoolPalette', () => {
  it('reads valid hex colors', () => {
    expect(schoolPalette({ primary_color: '#FFC629', secondary_color: '#000000' })).toEqual(KSU);
  });

  it('needs a valid primary color', () => {
    expect(schoolPalette({ primary_color: null, secondary_color: '#000000' })).toBeNull();
    expect(schoolPalette({ primary_color: 'gold', secondary_color: '#000000' })).toBeNull();
    expect(schoolPalette(undefined)).toBeNull();
  });

  it('derives a secondary color when it is missing', () => {
    expect(schoolPalette({ primary_color: '#0039a6', secondary_color: null })?.secondary).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('getAppTheme', () => {
  it('keeps the Campaura themes when no school palette is in use', () => {
    const light = getAppTheme(false, null);
    const dark = getAppTheme(true, null);
    expect(light.text).toEqual(lightTheme.text);
    expect(light.gradient).toBe(gradients.light);
    expect(dark.background).toEqual(darkTheme.background);
    expect(dark.gradient).toBe(gradients.dark);
  });

  it('returns the same object for the same inputs', () => {
    expect(getAppTheme(false, { ...KSU })).toBe(getAppTheme(false, { ...KSU }));
    expect(getAppTheme(false, KSU)).not.toBe(getAppTheme(true, KSU));
  });

  it.each([
    ['light', false],
    ['dark', true],
  ])('keeps KSU %s text readable', (_mode, dark) => {
    const theme = getAppTheme(dark, KSU);
    expect(contrast(theme.text.accent, theme.background.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.text.onAccent, theme.text.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.button.text, theme.button.primary)).toBeGreaterThanOrEqual(4.5);
    // White icons sit on the accent gradient.
    for (const stop of theme.gradient.accent) expect(contrast('#ffffff', stop)).toBeGreaterThanOrEqual(4.5);
  });

  it('puts dark text on KSU gold, as the brand guide asks', () => {
    expect(getAppTheme(false, KSU).button.text).toBe('#111111');
    expect(getAppTheme(true, KSU).text.accent).toBe('#ffc629');
    expect(getAppTheme(true, KSU).text.onAccent).toBe('#111111');
  });
});

describe('readableOn', () => {
  it('picks white on dark colors and dark text on light ones', () => {
    expect(readableOn('#000000')).toBe('#ffffff');
    expect(readableOn('#ffc629')).toBe('#111111');
  });
});

describe('schoolInitials', () => {
  it('uses a short name when there is one', () => {
    expect(schoolInitials({ name: 'Kennesaw State University', short_name: 'KSU' })).toBe('KSU');
  });

  it('builds initials from the name, skipping small words', () => {
    expect(schoolInitials({ name: 'University of Georgia', short_name: null })).toBe('UG');
    expect(schoolInitials({ name: 'Georgia State University', short_name: null })).toBe('GSU');
    expect(schoolInitials({ name: 'Georgia Institute of Technology at Atlanta', short_name: 'Georgia Tech' })).toBe('GIT');
  });
});
