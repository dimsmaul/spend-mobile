import { DarkTheme, DefaultTheme, type Theme } from 'expo-router/react-navigation';

// Mirrors the CSS variables in global.css, for the places that need raw values (navigation).
export const THEME = {
  light: {
    background: 'hsl(0 0% 98%)',
    foreground: 'hsl(0 0% 11%)',
    card: 'hsl(0 0% 100%)',
    primary: 'hsl(72.65 94.32% 65.49%)',
    destructive: 'hsl(0 72% 55%)',
    border: 'hsl(0 0% 91%)',
  },
  dark: {
    background: 'hsl(0 0% 8%)',
    foreground: 'hsl(0 0% 98%)',
    card: 'hsl(0 0% 12%)',
    primary: 'hsl(72.65 94.32% 65.49%)',
    destructive: 'hsl(0 70.9% 59.4%)',
    border: 'hsl(0 0% 18%)',
  },
};

export const NAV_THEME: Record<'light' | 'dark', Theme> = {
  light: {
    ...DefaultTheme,
    colors: {
      background: THEME.light.background,
      border: THEME.light.border,
      card: THEME.light.card,
      notification: THEME.light.destructive,
      primary: THEME.light.primary,
      text: THEME.light.foreground,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      background: THEME.dark.background,
      border: THEME.dark.border,
      card: THEME.dark.card,
      notification: THEME.dark.destructive,
      primary: THEME.dark.primary,
      text: THEME.dark.foreground,
    },
  },
};
