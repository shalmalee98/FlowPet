export const colors = {
  background: '#0A0A0F',
  surface: '#13131A',
  surfaceElevated: '#1A1A24',
  border: '#2A2A38',
  borderSubtle: '#1E1E2A',

  text: '#F4F4F8',
  textSecondary: '#8B8B9E',
  textMuted: '#5C5C6E',

  primary: '#7C6FF7',
  primaryLight: '#9B91FF',
  primaryDark: '#5B4FD4',
  primaryMuted: 'rgba(124, 111, 247, 0.15)',

  success: '#4ADE80',
  successMuted: 'rgba(74, 222, 128, 0.15)',
  warning: '#FBBF24',
  warningMuted: 'rgba(251, 191, 36, 0.15)',
  error: '#F87171',
  errorMuted: 'rgba(248, 113, 113, 0.15)',

  streak: '#FF8C42',
  streakMuted: 'rgba(255, 140, 66, 0.15)',
  xp: '#60A5FA',
  xpMuted: 'rgba(96, 165, 250, 0.15)',

  companion: {
    fox: '#FF8C42',
    robot: '#60A5FA',
    dragon: '#A78BFA',
    dog: '#FBBF24',
  },
} as const;

export type ColorKey = keyof typeof colors;
