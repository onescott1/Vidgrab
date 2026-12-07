import { useColorScheme } from 'react-native';

const palette = {
  light: {
    primary: '#FF6A00',
    onPrimary: '#FFFFFF',
    background: '#F4F5F8',
    card: '#FFFFFF',
    text: '#14171F',
    muted: '#6B7280',
    border: '#E3E6EE',
    danger: '#D93F3F',
    success: '#1E9E5A',
    warning: '#B26A00',
    surfaceAlt: '#EEF0F5',
    header: '#1B1D24',
    onHeader: '#FFFFFF',
    onHeaderMuted: '#A9AFBD',
  },
  dark: {
    primary: '#FF8A3D',
    onPrimary: '#1A1206',
    background: '#0E1016',
    card: '#181B24',
    text: '#F2F4F8',
    muted: '#9AA3B2',
    border: '#2A2F3B',
    danger: '#FF6B6B',
    success: '#4ADE80',
    warning: '#FBBF24',
    surfaceAlt: '#20242F',
    header: '#0A0C11',
    onHeader: '#FFFFFF',
    onHeaderMuted: '#8B93A3',
  },
};

export type Colors = typeof palette.light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? palette.dark : palette.light;
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const radius = { sm: 8, md: 12, lg: 16, xl: 22 };
