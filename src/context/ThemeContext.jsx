import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const THEME_STORAGE_KEY = 'v8_theme';
const SPLASH_NAVY = '#070D1D';

function readInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

export function applyDocumentTheme(theme, { splashActive = false } = {}) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark = theme === 'dark';

  root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const chromeColor = splashActive ? SPLASH_NAVY : isDark ? '#0F172A' : '#F5F7FA';
  root.style.backgroundColor = chromeColor;
  if (document.body) {
    document.body.style.backgroundColor = chromeColor;
  }

  const meta =
    document.getElementById('app-theme-color') ||
    document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', chromeColor);
  }
}

const ThemeContext = createContext({
  theme: 'light',
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readInitialTheme);
  const [splashActive, setSplashActive] = useState(() =>
    typeof window !== 'undefined' ? window.__v8SplashEnded !== true : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleSplashEnded = () => {
      window.__v8SplashEnded = true;
      setSplashActive(false);
    };
    window.addEventListener('v8-splash-ended', handleSplashEnded);
    return () => {
      window.removeEventListener('v8-splash-ended', handleSplashEnded);
    };
  }, []);

  useEffect(() => {
    applyDocumentTheme(theme, { splashActive });
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota errors
    }
  }, [theme, splashActive]);

  const setTheme = useCallback((next) => {
    setThemeState(next === 'dark' ? 'dark' : 'light');
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
