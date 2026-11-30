import { useEffect, useState } from 'react';
import { GARAGE_THEMES, type GarageThemeId } from '../types/diecast';

export type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'diecastsenpai_theme';
const PRESET_STORAGE_KEY = 'diecastsenpai_theme_preset';

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  const [themePreset, setThemePreset] = useState<GarageThemeId>(() => {
    if (typeof window === 'undefined') return 'collector-garage';
    const saved = window.localStorage.getItem(PRESET_STORAGE_KEY) as GarageThemeId | null;
    return GARAGE_THEMES.some((t) => t.id === saved) ? saved! : 'collector-garage';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B0D10' : '#F5F6F8');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-garage-theme', themePreset);
    window.localStorage.setItem(PRESET_STORAGE_KEY, themePreset);
  }, [themePreset]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return { theme, setTheme, toggleTheme, themePreset, setThemePreset };
}
