import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'studysprint_v1_theme';
const ONBOARDING_STORAGE_KEY = 'studysprint_v1_onboarding_seen';

function readStoredTheme(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
  } catch {
    // Ignore storage read error
  }
  return 'light';
}

function readOnboardingSeen(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function resolveDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

/**
 * Manages browser-local appearance preference (Light Editorial, Dark Focus, System)
 * and skippable Opening Experience completion without altering existing study data keys.
 */
export function useAppearance() {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => readStoredTheme());
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    resolveDark(readStoredTheme()) ? 'dark' : 'light',
  );
  const [showOpening, setShowOpening] = useState<boolean>(() => !readOnboardingSeen());

  useEffect(() => {
    const applyTheme = () => {
      const isDark = resolveDark(themeMode);
      setResolvedTheme(isDark ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', isDark);
    };

    applyTheme();

    if (themeMode !== 'system' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => applyTheme();
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [themeMode]);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Ignore quota errors
    }
  }, []);

  const cycleThemeQuick = useCallback(() => {
    setThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setThemeMode]);

  const completeOpening = useCallback(() => {
    setShowOpening(false);
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // Ignore quota errors
    }
  }, []);

  const reopenOpening = useCallback(() => {
    setShowOpening(true);
  }, []);

  return {
    themeMode,
    resolvedTheme,
    setThemeMode,
    cycleThemeQuick,
    showOpening,
    completeOpening,
    reopenOpening,
  };
}
