export type Theme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'give-me-aideia-theme';

export function getSystemTheme(): Theme {
  if (typeof window === 'undefined') {
    return 'dark';
  }
  
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function getSavedTheme(): Theme | null {
  if (typeof window === 'undefined') {
    return null;
  }
  
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }
  
  return null;
}

export function getInitialTheme(): Theme {
  const saved = getSavedTheme();
  if (saved) {
    return saved;
  }
  
  return getSystemTheme();
}

export function applyTheme(theme: Theme): void {
  const html = document.documentElement;
  
  if (theme === 'dark') {
    html.classList.add('dark');
  } else {
    html.classList.remove('dark');
  }
  
  localStorage.setItem(THEME_STORAGE_KEY, theme);
}

export function getThemeFromDOM(): Theme {
  if (typeof document === 'undefined') {
    return 'dark';
  }
  
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export const themeScript = `
  (function() {
    try {
      const saved = localStorage.getItem('give-me-aideia-theme');
      const theme = saved === 'light' || saved === 'dark' 
        ? saved 
        : window.matchMedia('(prefers-color-scheme: dark)').matches 
          ? 'dark' 
          : 'light';
      
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {}
  })();
`;
