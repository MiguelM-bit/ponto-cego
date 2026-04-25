'use client';

import { useCallback, useEffect, useState } from 'react';
import { applyTheme, getInitialTheme, getThemeFromDOM, type Theme } from '@/lib/theme';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Get theme from DOM or storage on mount
    const initialTheme = getThemeFromDOM() || getInitialTheme();
    setTheme(initialTheme);
    setMounted(true);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const newTheme = prev === 'dark' ? 'light' : 'dark';
      applyTheme(newTheme);
      return newTheme;
    });
  }, []);

  const setThemeByName = useCallback((newTheme: Theme) => {
    setTheme(newTheme);
    applyTheme(newTheme);
  }, []);

  return {
    theme,
    toggleTheme,
    setTheme: setThemeByName,
    mounted,
  };
}
