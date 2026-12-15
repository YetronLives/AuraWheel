import { darkTheme, gradients, lightTheme } from './colors';

type Gradient = readonly [string, string, ...string[]];

export type AppTheme = typeof lightTheme & {
  gradient: { background: Gradient; card: Gradient; button: Gradient; accent: Gradient };
};

// A school's brand colors, as stored on public.schools.
export interface SchoolPalette {
  primary: string;
  secondary: string;
}

type RGB = [number, number, number];

const HEX = /^#[0-9a-f]{6}$/i;
const WHITE = '#ffffff';
const BLACK = '#000000';
const INK = '#111111';
const DARK_BASE = '#0c0c0d';
const DARK_SURFACE = '#1a1a1c';
// WCAG AA for normal-size text.
const MIN_CONTRAST = 4.5;

const toRgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const toHex = (rgb: RGB) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

export const isHexColor = (value: string | null | undefined): value is string => !!value && HEX.test(value);

// Blend `a` toward `b`; amount 0 is all `a`, 1 is all `b`.
export function mix(a: string, b: string, amount: number): string {
  const [ra, ga, ba] = toRgb(a);
  const [rb, gb, bb] = toRgb(b);
  return toHex([ra + (rb - ra) * amount, ga + (gb - ga) * amount, ba + (bb - ba) * amount]);
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// White or near-black, whichever reads better on `background`.
export const readableOn = (background: string) =>
  contrast(background, WHITE) >= contrast(background, INK) ? WHITE : INK;

// Shift `color` toward `toward` until it reaches readable contrast against `background`.
function readableShade(color: string, background: string, toward: string): string {
  let shade = color;
  for (let i = 0; i < 30 && contrast(shade, background) < MIN_CONTRAST; i++) shade = mix(shade, toward, 0.08);
  return shade;
}

export function schoolPalette(
  school: { primary_color: string | null; secondary_color: string | null } | null | undefined
): SchoolPalette | null {
  if (!school || !isHexColor(school.primary_color)) return null;
  const primary = school.primary_color.toLowerCase();
  const secondary = isHexColor(school.secondary_color) ? school.secondary_color.toLowerCase() : mix(primary, BLACK, 0.6);
  return { primary, secondary };
}

function buildLight({ primary, secondary }: SchoolPalette): AppTheme {
  const accent = readableShade(primary, WHITE, BLACK);
  const deep = readableShade(secondary, WHITE, BLACK);
  return {
    ...lightTheme,
    background: {
      primary: mix(primary, WHITE, 0.92),
      secondary: mix(primary, WHITE, 0.86),
      tertiary: mix(secondary, WHITE, 0.94),
      card: 'rgba(255, 255, 255, 0.82)',
      cardSolid: WHITE,
    },
    gradient: {
      background: [mix(primary, WHITE, 0.8), mix(primary, WHITE, 0.9), mix(primary, WHITE, 0.96), mix(secondary, WHITE, 0.92)],
      card: [rgba(primary, 0.32), rgba(primary, 0.16), rgba(secondary, 0.06)],
      button: [primary, mix(primary, BLACK, 0.12)],
      accent: [accent, mix(accent, deep, 0.6)],
    },
    cardGradient: { start: rgba(primary, 0.32), via: rgba(primary, 0.16), end: rgba(secondary, 0.06) },
    text: { ...lightTheme.text, accent, purple: accent, onAccent: readableOn(accent) },
    border: { ...lightTheme.border, light: mix(primary, WHITE, 0.7) },
    nav: { ...lightTheme.nav, active: accent },
    button: { ...lightTheme.button, primary, text: readableOn(primary) },
  };
}

function buildDark({ primary, secondary }: SchoolPalette): AppTheme {
  const background = mix(primary, DARK_BASE, 0.93);
  const surface = mix(primary, DARK_SURFACE, 0.9);
  const accent = readableShade(primary, background, WHITE);
  // Icon backdrops carry white icons, so they use a deep shade of the brand color.
  const deepAccent = readableShade(primary, WHITE, BLACK);
  const line = mix(primary, '#2a2a2e', 0.85);
  return {
    ...darkTheme,
    background: {
      primary: background,
      secondary: mix(primary, DARK_BASE, 0.88),
      tertiary: DARK_BASE,
      card: rgba(surface, 0.85),
      cardSolid: surface,
    },
    gradient: {
      background: [mix(primary, DARK_BASE, 0.86), DARK_BASE, mix(primary, DARK_BASE, 0.92)],
      card: [rgba(primary, 0.22), rgba(primary, 0.1), rgba(mix(secondary, primary, 0.5), 0.06)],
      button: [primary, mix(primary, BLACK, 0.15)],
      accent: [deepAccent, mix(deepAccent, BLACK, 0.5)],
    },
    cardGradient: { start: rgba(primary, 0.22), via: rgba(primary, 0.1), end: rgba(primary, 0.05) },
    text: { ...darkTheme.text, accent, purple: accent, onAccent: readableOn(accent) },
    border: { light: mix(primary, DARK_BASE, 0.75), default: line },
    nav: { ...darkTheme.nav, active: accent, background: rgba(surface, 0.94) },
    button: { ...darkTheme.button, primary, text: readableOn(primary), secondary: rgba(line, 0.7) },
    input: { ...darkTheme.input, background: rgba(line, 0.6), border: line },
  };
}

const DEFAULT_LIGHT: AppTheme = { ...lightTheme, gradient: gradients.light };
const DEFAULT_DARK: AppTheme = { ...darkTheme, gradient: gradients.dark };
const cache = new Map<string, AppTheme>();

// Same inputs return the same object, so components can rely on reference equality.
export function getAppTheme(darkMode: boolean, palette: SchoolPalette | null): AppTheme {
  if (!palette) return darkMode ? DEFAULT_DARK : DEFAULT_LIGHT;
  const key = `${darkMode ? 'dark' : 'light'}:${palette.primary}:${palette.secondary}`;
  let theme = cache.get(key);
  if (!theme) {
    theme = darkMode ? buildDark(palette) : buildLight(palette);
    cache.set(key, theme);
  }
  return theme;
}
