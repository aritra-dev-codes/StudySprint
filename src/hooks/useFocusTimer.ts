import { useCallback, useEffect, useRef, useState } from 'react';
import { FocusTimerMode, FocusTimerSettings, FocusTimerState } from '../types/study';
import {
  DEFAULT_FOCUS_TIMER_SETTINGS,
  FOCUS_MODE_META,
  FocusSettingsValidationErrors,
  loadFocusTimerSettings,
  loadFocusTimerState,
  pauseFocusTimer,
  playCompletionChime,
  resetFocusTimer,
  resumeFocusTimer,
  saveFocusTimerSettings,
  saveFocusTimerState,
  startFocusTimer,
  switchFocusTimerMode,
  tickFocusTimer,
  validateFocusTimerSettings,
} from '../utils/focusTimer';

interface UseFocusTimerOptions {
  onComplete?: (mode: FocusTimerMode, completedFocusMinutes: number | null) => void;
}

/**
 * App-level Focus Timer hook.
 * - Uses absolute end timestamps so browser tab throttling never drifts countdowns.
 * - Persists settings and state in separate localStorage keys (never mutates StudyEntry history).
 * - Cleans up intervals and visibility listeners reliably.
 */
export function useFocusTimer(options: UseFocusTimerOptions = {}) {
  const [settings, setSettings] = useState<FocusTimerSettings>(() => loadFocusTimerSettings());
  const [timerState, setTimerState] = useState<FocusTimerState>(() =>
    loadFocusTimerState(loadFocusTimerSettings(), Date.now()),
  );

  const onCompleteRef = useRef(options.onComplete);
  onCompleteRef.current = options.onComplete;

  const prevStatusRef = useRef(timerState.status);
  const soundEnabledRef = useRef(settings.soundEnabled);
  soundEnabledRef.current = settings.soundEnabled;

  // Persist timer state changes
  useEffect(() => {
    saveFocusTimerState(timerState);
  }, [timerState]);

  // Trigger optional chime & callback once on transition into 'completed'
  useEffect(() => {
    if (prevStatusRef.current !== 'completed' && timerState.status === 'completed') {
      if (soundEnabledRef.current) {
        playCompletionChime();
      }
      onCompleteRef.current?.(timerState.mode, timerState.completedFocusMinutes);
    }
    prevStatusRef.current = timerState.status;
  }, [timerState.completedFocusMinutes, timerState.mode, timerState.status]);

  // Single timestamp-driven interval + visibilitychange sync while running
  useEffect(() => {
    if (timerState.status !== 'running') return;

    const syncNow = () => {
      setTimerState((prev) => tickFocusTimer(prev, Date.now()));
    };

    syncNow();
    const intervalId = window.setInterval(syncNow, 250);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [timerState.status]);

  const start = useCallback(() => {
    setTimerState((prev) => startFocusTimer(prev, Date.now()));
  }, []);

  const pause = useCallback(() => {
    setTimerState((prev) => pauseFocusTimer(prev, Date.now()));
  }, []);

  const resume = useCallback(() => {
    setTimerState((prev) => resumeFocusTimer(prev, Date.now()));
  }, []);

  const reset = useCallback(() => {
    setTimerState((prev) => resetFocusTimer(prev, settings));
  }, [settings]);

  const selectMode = useCallback(
    (nextMode: FocusTimerMode) => {
      setTimerState((prev) => switchFocusTimerMode(prev, settings, nextMode));
    },
    [settings],
  );

  const dismissCompletion = useCallback(() => {
    setTimerState((prev) => resetFocusTimer(prev, settings, prev.mode));
  }, [settings]);

  const toggleSound = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      saveFocusTimerSettings(next);
      return next;
    });
  }, []);

  const updateSettings = useCallback(
    (raw: {
      focusMinutes: string | number;
      shortBreakMinutes: string | number;
      longBreakMinutes: string | number;
      soundEnabled: boolean;
    }): { ok: boolean; errors?: FocusSettingsValidationErrors; settings?: FocusTimerSettings } => {
      const check = validateFocusTimerSettings(raw);
      if (!check.isValid || !check.sanitized) {
        return { ok: false, errors: check.errors };
      }
      const next = check.sanitized;
      setSettings(next);
      saveFocusTimerSettings(next);

      // Update idle/completed timer immediately to reflect new custom duration
      setTimerState((prev) =>
        prev.status === 'idle' || prev.status === 'completed'
          ? resetFocusTimer(prev, next, prev.mode)
          : prev,
      );

      return { ok: true, settings: next };
    },
    [],
  );

  const resetDefaultSettings = useCallback(() => {
    const defaults = { ...DEFAULT_FOCUS_TIMER_SETTINGS };
    setSettings(defaults);
    saveFocusTimerSettings(defaults);
    setTimerState((prev) =>
      prev.status === 'idle' || prev.status === 'completed'
        ? resetFocusTimer(prev, defaults, prev.mode)
        : prev,
    );
  }, []);

  return {
    settings,
    timerState,
    modeMeta: FOCUS_MODE_META[timerState.mode],
    start,
    pause,
    resume,
    reset,
    selectMode,
    dismissCompletion,
    toggleSound,
    updateSettings,
    resetDefaultSettings,
  };
}
