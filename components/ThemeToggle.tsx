'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

export function ThemeToggle() {
  const { theme, toggleTheme, mounted } = useTheme();

  if (!mounted) {
    return (
      <button
        type="button"
        className="h-8 w-8 rounded-lg border border-border-default bg-surface-primary text-text-secondary hover:bg-surface-hover"
        aria-label="Toggle theme"
        disabled
      >
        <Sun size={16} className="m-auto" />
      </button>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-default bg-surface-primary text-text-secondary transition-colors duration-200 hover:bg-surface-hover hover:text-text-primary"
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
