// AuraWheel Color Palette
// Matches the existing Tailwind design

export const colors = {
  // Primary gradient colors
  pink: {
    50: '#fdf2f8',
    100: '#fce7f3',
    200: '#fbcfe8',
    300: '#f9a8d4',
    400: '#f472b6',
    500: '#ec4899',
    600: '#db2777',
  },
  purple: {
    50: '#faf5ff',
    100: '#f3e8ff',
    200: '#e9d5ff',
    300: '#d8b4fe',
    400: '#c084fc',
    500: '#a855f7',
    600: '#9333ea',
    700: '#7e22ce',
  },
  blue: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
  },
  green: {
    50: '#f0fdf4',
    100: '#dcfce7',
    200: '#bbf7d0',
    300: '#86efac',
    400: '#4ade80',
    500: '#22c55e',
    600: '#16a34a',
  },
  yellow: {
    200: '#fef08a',
    300: '#fde047',
    400: '#facc15',
    500: '#eab308',
  },
  orange: {
    300: '#fdba74',
    400: '#fb923c',
    500: '#f97316',
  },
  red: {
    100: '#fee2e2',
    200: '#fecaca',
    300: '#fca5a5',
    400: '#f87171',
    500: '#ef4444',
    600: '#dc2626',
  },
  indigo: {
    200: '#c7d2fe',
    300: '#a5b4fc',
    400: '#818cf8',
    500: '#6366f1',
    900: '#312e81',
    950: '#1e1b4b',
  },
  slate: {
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
  },
  gray: {
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
  },
  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',
};

// Theme colors
export const lightTheme = {
  background: {
    primary: colors.pink[50],
    secondary: colors.purple[50],
    tertiary: colors.blue[50],
    card: 'rgba(255, 255, 255, 0.8)',
    cardSolid: colors.white,
  },
  gradient: {
    start: colors.pink[100],
    via1: colors.purple[100],
    via2: colors.blue[100],
    end: colors.green[50],
  },
  cardGradient: {
    start: 'rgba(251, 207, 232, 0.6)', // pink-200/60
    via: 'rgba(233, 213, 255, 0.6)', // purple-200/60
    end: 'rgba(191, 219, 254, 0.6)', // blue-200/60
  },
  text: {
    primary: colors.gray[700],
    secondary: colors.gray[600],
    muted: colors.gray[400],
    accent: colors.purple[600],
    purple: colors.purple[700],
    white: colors.white,
  },
  border: {
    light: colors.purple[100],
    default: colors.gray[200],
  },
  nav: {
    active: colors.purple[500],
    inactive: colors.gray[400],
    background: 'rgba(255, 255, 255, 0.9)',
  },
  button: {
    primary: colors.purple[500],
    secondary: 'rgba(255, 255, 255, 0.8)',
    disabled: colors.gray[300],
  },
  input: {
    background: colors.white,
    border: colors.gray[200],
    placeholder: colors.gray[400],
  },
};

export const darkTheme = {
  background: {
    primary: colors.slate[900],
    secondary: colors.indigo[950],
    tertiary: colors.slate[900],
    card: 'rgba(30, 41, 59, 0.8)', // slate-800/80
    cardSolid: colors.slate[800],
  },
  gradient: {
    start: colors.slate[900],
    via1: colors.indigo[950],
    via2: colors.slate[900],
    end: colors.slate[900],
  },
  cardGradient: {
    start: 'rgba(79, 70, 229, 0.4)', // indigo-600/40
    via: 'rgba(147, 51, 234, 0.4)', // purple-600/40
    end: 'rgba(219, 39, 119, 0.4)', // pink-600/40
  },
  text: {
    primary: colors.gray[100],
    secondary: colors.gray[300],
    muted: colors.gray[500],
    accent: colors.purple[400],
    purple: colors.purple[300],
    white: colors.white,
  },
  border: {
    light: colors.indigo[900],
    default: colors.slate[700],
  },
  nav: {
    active: colors.purple[400],
    inactive: colors.gray[500],
    background: 'rgba(30, 41, 59, 0.9)',
  },
  button: {
    primary: colors.purple[500],
    secondary: 'rgba(51, 65, 85, 0.6)', // slate-700/60
    disabled: colors.gray[600],
  },
  input: {
    background: 'rgba(51, 65, 85, 0.6)',
    border: colors.slate[700],
    placeholder: colors.gray[500],
  },
};

// Gradient presets for LinearGradient (as tuples for expo-linear-gradient)
export const gradients = {
  light: {
    background: [colors.pink[100], colors.purple[100], colors.blue[100], colors.green[50]] as const,
    card: ['rgba(251, 207, 232, 0.6)', 'rgba(233, 213, 255, 0.6)', 'rgba(191, 219, 254, 0.6)'] as const,
    button: [colors.purple[300], colors.blue[300]] as const,
    accent: [colors.pink[400], colors.purple[400], colors.blue[400], colors.green[400]] as const,
  },
  dark: {
    background: [colors.slate[900], colors.indigo[950], colors.slate[900]] as const,
    card: ['rgba(79, 70, 229, 0.4)', 'rgba(147, 51, 234, 0.4)', 'rgba(219, 39, 119, 0.4)'] as const,
    button: ['rgba(99, 102, 241, 0.8)', 'rgba(147, 51, 234, 0.8)', 'rgba(59, 130, 246, 0.8)'] as const,
    accent: [colors.pink[300], colors.purple[300], colors.blue[300], colors.green[300]] as const,
  },
  // Emotion colors
  emotions: {
    joy: {
      light: [colors.yellow[200], colors.yellow[300]] as const,
      dark: ['rgba(250, 204, 21, 0.6)', 'rgba(234, 179, 8, 0.6)'] as const,
    },
    love: {
      light: [colors.pink[200], colors.pink[300]] as const,
      dark: ['rgba(244, 114, 182, 0.6)', 'rgba(236, 72, 153, 0.6)'] as const,
    },
    surprise: {
      light: [colors.purple[200], colors.purple[300]] as const,
      dark: ['rgba(192, 132, 252, 0.6)', 'rgba(168, 85, 247, 0.6)'] as const,
    },
    sadness: {
      light: [colors.blue[200], colors.blue[300]] as const,
      dark: ['rgba(96, 165, 250, 0.6)', 'rgba(59, 130, 246, 0.6)'] as const,
    },
    fear: {
      light: [colors.indigo[200], colors.indigo[300]] as const,
      dark: ['rgba(129, 140, 248, 0.6)', 'rgba(99, 102, 241, 0.6)'] as const,
    },
    anger: {
      light: [colors.red[200], colors.red[300]] as const,
      dark: ['rgba(248, 113, 113, 0.6)', 'rgba(239, 68, 68, 0.6)'] as const,
    },
  },
  // Wellness wheel colors
  wellness: {
    mood: {
      light: [colors.pink[300], colors.pink[400]] as const,
      dark: ['rgba(244, 114, 182, 0.6)', 'rgba(236, 72, 153, 0.6)'] as const,
    },
    sleep: {
      light: [colors.purple[300], colors.purple[400]] as const,
      dark: ['rgba(192, 132, 252, 0.6)', 'rgba(168, 85, 247, 0.6)'] as const,
    },
    social: {
      light: [colors.blue[300], colors.blue[400]] as const,
      dark: ['rgba(96, 165, 250, 0.6)', 'rgba(59, 130, 246, 0.6)'] as const,
    },
    energy: {
      light: [colors.green[300], colors.green[400]] as const,
      dark: ['rgba(74, 222, 128, 0.6)', 'rgba(34, 197, 94, 0.6)'] as const,
    },
    focus: {
      light: [colors.yellow[300], colors.yellow[400]] as const,
      dark: ['rgba(253, 224, 71, 0.6)', 'rgba(250, 204, 21, 0.6)'] as const,
    },
    stress: {
      light: [colors.orange[300], colors.orange[400]] as const,
      dark: ['rgba(253, 186, 116, 0.6)', 'rgba(251, 146, 60, 0.6)'] as const,
    },
    balance: {
      light: [colors.red[300], colors.red[400]] as const,
      dark: ['rgba(252, 165, 165, 0.6)', 'rgba(248, 113, 113, 0.6)'] as const,
    },
  },
};
