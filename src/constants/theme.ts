import { ThemeMode } from '@/types/file';

export interface ThemePalette {
  mode: ThemeMode;
  isDark: boolean;
  accent: string;
  background: string;
  groupedBackground: string;
  card: string;
  cardPressed: string;
  elevated: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  separator: string;
  tintPill: string;
  codeBackground: string;
  gutterBackground: string;
  searchHighlight: string;
  activeSearchHighlight: string;
  blurTint: 'light' | 'dark';
  danger: string;
  warning: string;
  success: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  isDark: false,
  accent: '#007AFF',
  background: '#F2F2F7',
  groupedBackground: '#F2F2F7',
  card: '#FFFFFF',
  cardPressed: '#E5E5EA',
  elevated: '#FFFFFF',
  textPrimary: '#000000',
  textSecondary: '#6C6C70',
  textTertiary: '#AEAEB2',
  separator: 'rgba(60, 60, 67, 0.14)',
  tintPill: 'rgba(118, 118, 128, 0.12)',
  codeBackground: '#FFFFFF',
  gutterBackground: '#F9F9FB',
  searchHighlight: 'rgba(255, 204, 0, 0.35)',
  activeSearchHighlight: 'rgba(255, 149, 0, 0.65)',
  blurTint: 'light',
  danger: '#FF3B30',
  warning: '#FF9500',
  success: '#34C759',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  isDark: true,
  accent: '#007AFF',
  background: '#000000',
  groupedBackground: '#000000',
  card: '#1C1C1E',
  cardPressed: '#2C2C2E',
  elevated: '#2C2C2E',
  textPrimary: '#FFFFFF',
  textSecondary: '#98989F',
  textTertiary: '#636366',
  separator: 'rgba(84, 84, 88, 0.45)',
  tintPill: 'rgba(118, 118, 128, 0.24)',
  codeBackground: '#0A0A0C',
  gutterBackground: '#141416',
  searchHighlight: 'rgba(255, 214, 10, 0.28)',
  activeSearchHighlight: 'rgba(255, 159, 10, 0.6)',
  blurTint: 'dark',
  danger: '#FF453A',
  warning: '#FF9F0A',
  success: '#30D158',
};

export const SEPIA_THEME: ThemePalette = {
  mode: 'sepia',
  isDark: false,
  accent: '#007AFF',
  background: '#F4ECD8',
  groupedBackground: '#EFE4CC',
  card: '#FBF6E9',
  cardPressed: '#EAE0CA',
  elevated: '#FBF6E9',
  textPrimary: '#3B2F23',
  textSecondary: '#73604B',
  textTertiary: '#A39079',
  separator: 'rgba(92, 71, 46, 0.16)',
  tintPill: 'rgba(120, 96, 65, 0.14)',
  codeBackground: '#FBF6E9',
  gutterBackground: '#F2E8D2',
  searchHighlight: 'rgba(217, 155, 38, 0.35)',
  activeSearchHighlight: 'rgba(204, 112, 0, 0.55)',
  blurTint: 'light',
  danger: '#D73A2F',
  warning: '#C87600',
  success: '#2A9D49',
};

export const THEMES: Record<ThemeMode, ThemePalette> = {
  light: LIGHT_THEME,
  sepia: SEPIA_THEME,
  dark: DARK_THEME,
};

export const HIG_RADII = {
  card: 14,
  pill: 18,
  sheet: 20,
  badge: 8,
};

export const HIG_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};
