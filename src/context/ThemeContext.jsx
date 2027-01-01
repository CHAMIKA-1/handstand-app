import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const THEME_MODE_STORAGE_KEY = 'v8_theme_mode';
const LEGACY_THEME_STORAGE_KEY = 'v8_theme';
const SPLASH_NAVY = '#070D1D';
const LIGHT_BG = '#F5F7FA';
const DARK_BG = '#0B1120';

function isAutoDarkNow() {
  if (typeof window === 'undefined') return false;
  const hour = new Date().getHours();
  if (hour >= 19 || hour < 6) return true;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

function readInitialThemeMode() {
  if (typeof window === 'undefined') return 'light';
  try {
    const savedMode = window.localStorage.getItem(THEME_MODE_STORAGE_KEY);
    if (savedMode === 'light' || savedMode === 'dark' || savedMode === 'auto') {
      return savedMode;
    }
    const legacy = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (legacy === 'dark' || legacy === 'light') {
      return legacy;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

export function resolveEffectiveTheme(mode) {
  if (mode === 'dark') return 'dark';
  if (mode === 'auto') return isAutoDarkNow() ? 'dark' : 'light';
  return 'light';
}

export function applyDocumentTheme(themeOrMode, { splashActive = false } = {}) {
  if (typeof document === 'undefined') return;
  const resolved =
    themeOrMode === 'auto'
      ? resolveEffectiveTheme('auto')
      : themeOrMode === 'dark'
        ? 'dark'
        : 'light';
  const root = document.documentElement;
  const isDark = resolved === 'dark';

  root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const chromeColor = splashActive ? SPLASH_NAVY : isDark ? DARK_BG : LIGHT_BG;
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
  themeMode: 'light',
  isDark: false,
  setTheme: () => {},
  setThemeMode: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [themeMode, setThemeModeState] = useState(readInitialThemeMode);
  const [autoDark, setAutoDark] = useState(isAutoDarkNow);
  const [splashActive, setSplashActive] = useState(() =>
    typeof window !== 'undefined' ? window.__v8SplashEnded !== true : false
  );

  // Sync splash transition event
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

  // Live auto-night & OS prefers-color-scheme listener when mode === 'auto'
  useEffect(() => {
    if (typeof window === 'undefined' || themeMode !== 'auto') return undefined;
    const syncAuto = () => setAutoDark(isAutoDarkNow());
    syncAuto();

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    mq?.addEventListener?.('change', syncAuto);
    const intervalId = window.setInterval(syncAuto, 60000);

    return () => {
      mq?.removeEventListener?.('change', syncAuto);
      window.clearInterval(intervalId);
    };
  }, [themeMode]);

  const effectiveTheme = themeMode === 'auto' ? (autoDark ? 'dark' : 'light') : themeMode;

  useEffect(() => {
    applyDocumentTheme(effectiveTheme, { splashActive });
    try {
      window.localStorage.setItem(THEME_MODE_STORAGE_KEY, themeMode);
      window.localStorage.setItem(LEGACY_THEME_STORAGE_KEY, effectiveTheme);
    } catch {
      // Ignore storage quota errors
    }
  }, [effectiveTheme, themeMode, splashActive]);

  const setThemeMode = useCallback((next) => {
    if (next === 'dark' || next === 'light' || next === 'auto') {
      setThemeModeState(next);
    }
  }, []);

  const setTheme = useCallback((next) => {
    setThemeModeState(next === 'dark' ? 'dark' : next === 'auto' ? 'auto' : 'light');
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeModeState((prev) => {
      const currentEffective = prev === 'auto' ? (isAutoDarkNow() ? 'dark' : 'light') : prev;
      return currentEffective === 'dark' ? 'light' : 'dark';
    });
  }, []);

  const value = useMemo(
    () => ({
      theme: effectiveTheme,
      themeMode,
      isDark: effectiveTheme === 'dark',
      setTheme,
      setThemeMode,
      toggleTheme,
    }),
    [effectiveTheme, themeMode, setTheme, setThemeMode, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
