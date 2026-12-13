import {
  FocusTimerMode,
  FocusTimerSettings,
  FocusTimerState,
  FocusTimerStatus,
} from '../types/study';
import { StorageLike } from './storage';

export const FOCUS_TIMER_STORAGE_KEYS = {
  SETTINGS: 'studysprint_v1_focus_settings',
  STATE: 'studysprint_v1_focus_state',
} as const;

export const DEFAULT_FOCUS_TIMER_SETTINGS: FocusTimerSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  soundEnabled: true,
};

export const FOCUS_MODE_META: Record<
  FocusTimerMode,
  { label: string; shortLabel: string; description: string }
> = {
  focus: {
    label: 'Focus Session',
    shortLabel: 'Focus',
    description: 'Deep, distraction-free study sprint.',
  },
  shortBreak: {
    label: 'Short Break',
    shortLabel: 'Short Break',
    description: 'Brief recharge between focus blocks.',
  },
  longBreak: {
    label: 'Long Break',
    shortLabel: 'Long Break',
    description: 'Extended reset after multiple focus blocks.',
  },
};

export interface FocusSettingsValidationErrors {
  focusMinutes?: string;
  shortBreakMinutes?: string;
  longBreakMinutes?: string;
}

export function getModeDurationMs(mode: FocusTimerMode, settings: FocusTimerSettings): number {
  const minutes =
    mode === 'focus'
      ? settings.focusMinutes
      : mode === 'shortBreak'
        ? settings.shortBreakMinutes
        : settings.longBreakMinutes;
  return Math.max(1, Math.round(minutes)) * 60_000;
}

export function createInitialFocusTimerState(
  settings: FocusTimerSettings = DEFAULT_FOCUS_TIMER_SETTINGS,
  mode: FocusTimerMode = 'focus',
): FocusTimerState {
  const durationMs = getModeDurationMs(mode, settings);
  return {
    mode,
    status: 'idle',
    totalDurationMs: durationMs,
    remainingMs: durationMs,
    endTimestampMs: null,
    completedFocusMinutes: null,
    completedAt: null,
  };
}

/**
 * Validates custom focus & break durations (whole positive integers within sensible bounds).
 */
export function validateFocusTimerSettings(input: {
  focusMinutes: string | number;
  shortBreakMinutes: string | number;
  longBreakMinutes: string | number;
  soundEnabled: boolean;
}): {
  isValid: boolean;
  errors: FocusSettingsValidationErrors;
  sanitized?: FocusTimerSettings;
} {
  const errors: FocusSettingsValidationErrors = {};

  const parseDuration = (
    raw: string | number,
    min: number,
    max: number,
    label: string,
  ): { value: number; error?: string } => {
    const str = String(raw ?? '').trim();
    if (!str || !/^\d+$/.test(str)) {
      return { value: NaN, error: `${label} must be a whole number of minutes.` };
    }
    const parsed = Number.parseInt(str, 10);
    if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
      return { value: NaN, error: `${label} must be between ${min} and ${max} minutes.` };
    }
    return { value: parsed };
  };

  const focus = parseDuration(input.focusMinutes, 1, 180, 'Focus duration');
  if (focus.error) errors.focusMinutes = focus.error;

  const shortBreak = parseDuration(input.shortBreakMinutes, 1, 60, 'Short break');
  if (shortBreak.error) errors.shortBreakMinutes = shortBreak.error;

  const longBreak = parseDuration(input.longBreakMinutes, 1, 90, 'Long break');
  if (longBreak.error) errors.longBreakMinutes = longBreak.error;

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors: {},
    sanitized: {
      focusMinutes: focus.value,
      shortBreakMinutes: shortBreak.value,
      longBreakMinutes: longBreak.value,
      soundEnabled: Boolean(input.soundEnabled),
    },
  };
}

/**
 * Starts or restarts a timer using an absolute end timestamp (prevents setInterval drift).
 * Idempotent when already running so multiple timers cannot run simultaneously.
 */
export function startFocusTimer(state: FocusTimerState, nowMs: number = Date.now()): FocusTimerState {
  if (state.status === 'running' && state.endTimestampMs !== null) {
    return tickFocusTimer(state, nowMs);
  }
  const durationToRun =
    state.status === 'completed' || state.remainingMs <= 0
      ? state.totalDurationMs
      : state.remainingMs;

  return {
    ...state,
    status: 'running',
    remainingMs: durationToRun,
    endTimestampMs: nowMs + durationToRun,
    completedFocusMinutes: null,
    completedAt: null,
  };
}

/**
 * Pauses a running timer and freezes exact remaining milliseconds derived from endTimestampMs.
 */
export function pauseFocusTimer(state: FocusTimerState, nowMs: number = Date.now()): FocusTimerState {
  if (state.status !== 'running' || state.endTimestampMs === null) {
    return state;
  }
  const remainingMs = Math.max(0, state.endTimestampMs - nowMs);
  if (remainingMs === 0) {
    return tickFocusTimer(state, nowMs);
  }
  return {
    ...state,
    status: 'paused',
    remainingMs,
    endTimestampMs: null,
  };
}

/**
 * Resumes a paused timer by setting a fresh endTimestampMs from remainingMs.
 */
export function resumeFocusTimer(state: FocusTimerState, nowMs: number = Date.now()): FocusTimerState {
  if (state.status !== 'paused' || state.remainingMs <= 0) {
    return state;
  }
  return {
    ...state,
    status: 'running',
    endTimestampMs: nowMs + state.remainingMs,
  };
}

/**
 * Resets timer to idle for the current (or newly chosen) mode using current settings.
 */
export function resetFocusTimer(
  state: FocusTimerState,
  settings: FocusTimerSettings,
  nextMode?: FocusTimerMode,
): FocusTimerState {
  return createInitialFocusTimerState(settings, nextMode ?? state.mode);
}

/**
 * Switches mode cleanly, stopping any running countdown so only one timer mode can ever run.
 */
export function switchFocusTimerMode(
  _state: FocusTimerState,
  settings: FocusTimerSettings,
  nextMode: FocusTimerMode,
): FocusTimerState {
  return createInitialFocusTimerState(settings, nextMode);
}

/**
 * Pure timestamp tick calculation. Accurate across tab throttling, background tabs, and reloads.
 */
export function tickFocusTimer(state: FocusTimerState, nowMs: number = Date.now()): FocusTimerState {
  if (state.status !== 'running' || state.endTimestampMs === null) {
    return state;
  }
  const remainingMs = Math.max(0, state.endTimestampMs - nowMs);
  if (remainingMs > 0) {
    return {
      ...state,
      remainingMs,
    };
  }

  const completedFocusMinutes =
    state.mode === 'focus' ? Math.max(1, Math.round(state.totalDurationMs / 60_000)) : null;

  return {
    ...state,
    status: 'completed',
    remainingMs: 0,
    endTimestampMs: null,
    completedFocusMinutes,
    completedAt: new Date(nowMs).toISOString(),
  };
}

export function formatCountdownMs(remainingMs: number): string {
  const safeMs = Math.max(0, remainingMs);
  const totalSeconds = Math.ceil(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function calculateTimerProgressPercent(state: FocusTimerState): number {
  if (state.totalDurationMs <= 0) return 0;
  const elapsed = Math.max(0, state.totalDurationMs - state.remainingMs);
  return Math.min(100, Math.max(0, Math.round((elapsed / state.totalDurationMs) * 100)));
}

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadFocusTimerSettings(storageOverride?: StorageLike | null): FocusTimerSettings {
  const storage = storageOverride !== undefined ? storageOverride : getBrowserStorage();
  if (!storage) return { ...DEFAULT_FOCUS_TIMER_SETTINGS };

  try {
    const raw = storage.getItem(FOCUS_TIMER_STORAGE_KEYS.SETTINGS);
    if (!raw) return { ...DEFAULT_FOCUS_TIMER_SETTINGS };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const check = validateFocusTimerSettings({
      focusMinutes: Number(parsed.focusMinutes),
      shortBreakMinutes: Number(parsed.shortBreakMinutes),
      longBreakMinutes: Number(parsed.longBreakMinutes),
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_FOCUS_TIMER_SETTINGS.soundEnabled,
    });
    return check.isValid && check.sanitized ? check.sanitized : { ...DEFAULT_FOCUS_TIMER_SETTINGS };
  } catch {
    return { ...DEFAULT_FOCUS_TIMER_SETTINGS };
  }
}

export function saveFocusTimerSettings(
  settings: FocusTimerSettings,
  storageOverride?: StorageLike | null,
): boolean {
  const storage = storageOverride !== undefined ? storageOverride : getBrowserStorage();
  if (!storage) return false;
  try {
    storage.setItem(FOCUS_TIMER_STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

function isValidMode(value: unknown): value is FocusTimerMode {
  return value === 'focus' || value === 'shortBreak' || value === 'longBreak';
}

function isValidStatus(value: unknown): value is FocusTimerStatus {
  return value === 'idle' || value === 'running' || value === 'paused' || value === 'completed';
}

export function loadFocusTimerState(
  settings: FocusTimerSettings,
  nowMs: number = Date.now(),
  storageOverride?: StorageLike | null,
): FocusTimerState {
  const storage = storageOverride !== undefined ? storageOverride : getBrowserStorage();
  if (!storage) return createInitialFocusTimerState(settings, 'focus');

  try {
    const raw = storage.getItem(FOCUS_TIMER_STORAGE_KEYS.STATE);
    if (!raw) return createInitialFocusTimerState(settings, 'focus');
    const parsed = JSON.parse(raw) as Record<string, unknown>;

    const mode: FocusTimerMode = isValidMode(parsed.mode) ? parsed.mode : 'focus';
    const status: FocusTimerStatus = isValidStatus(parsed.status) ? parsed.status : 'idle';
    const defaultDuration = getModeDurationMs(mode, settings);
    const totalDurationMs =
      typeof parsed.totalDurationMs === 'number' &&
      Number.isFinite(parsed.totalDurationMs) &&
      parsed.totalDurationMs >= 60_000 &&
      parsed.totalDurationMs <= 180 * 60_000
        ? parsed.totalDurationMs
        : defaultDuration;

    const remainingMs =
      typeof parsed.remainingMs === 'number' &&
      Number.isFinite(parsed.remainingMs) &&
      parsed.remainingMs >= 0 &&
      parsed.remainingMs <= totalDurationMs
        ? parsed.remainingMs
        : totalDurationMs;

    const endTimestampMs =
      status === 'running' &&
      typeof parsed.endTimestampMs === 'number' &&
      Number.isFinite(parsed.endTimestampMs)
        ? parsed.endTimestampMs
        : null;

    const hydrated: FocusTimerState = {
      mode,
      status: status === 'running' && endTimestampMs === null ? 'paused' : status,
      totalDurationMs,
      remainingMs,
      endTimestampMs,
      completedFocusMinutes:
        typeof parsed.completedFocusMinutes === 'number' &&
        Number.isFinite(parsed.completedFocusMinutes) &&
        parsed.completedFocusMinutes > 0
          ? parsed.completedFocusMinutes
          : null,
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : null,
    };

    return hydrated.status === 'running' ? tickFocusTimer(hydrated, nowMs) : hydrated;
  } catch {
    return createInitialFocusTimerState(settings, 'focus');
  }
}

export function saveFocusTimerState(
  state: FocusTimerState,
  storageOverride?: StorageLike | null,
): boolean {
  const storage = storageOverride !== undefined ? storageOverride : getBrowserStorage();
  if (!storage) return false;
  try {
    storage.setItem(FOCUS_TIMER_STORAGE_KEYS.STATE, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/**
 * Plays a gentle, optional two-tone chime via Web Audio API when a timer completes.
 * Zero external audio assets; fails silently if browser blocks audio.
 */
export function playCompletionChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.14, now + startOffset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    playTone(587.33, 0, 0.28); // D5
    playTone(880.0, 0.22, 0.42); // A5

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore audio context errors
  }
}
