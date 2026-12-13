import { FormEvent, useEffect, useId, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Coffee,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FocusTimerMode, FocusTimerSettings, FocusTimerState } from '../types/study';
import {
  FOCUS_MODE_META,
  FocusSettingsValidationErrors,
  calculateTimerProgressPercent,
  formatCountdownMs,
} from '../utils/focusTimer';

interface FocusTimerPageProps {
  settings: FocusTimerSettings;
  timerState: FocusTimerState;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onSelectMode: (mode: FocusTimerMode) => void;
  onToggleSound: () => void;
  onUpdateSettings: (raw: {
    focusMinutes: string | number;
    shortBreakMinutes: string | number;
    longBreakMinutes: string | number;
    soundEnabled: boolean;
  }) => { ok: boolean; errors?: FocusSettingsValidationErrors };
  onResetDefaultSettings: () => void;
  onRecordCompletedFocus: (minutes: number) => void;
  onDismissCompletion: () => void;
}

const MODES: FocusTimerMode[] = ['focus', 'shortBreak', 'longBreak'];

export function FocusTimerPage({
  settings,
  timerState,
  onStart,
  onPause,
  onResume,
  onReset,
  onSelectMode,
  onToggleSound,
  onUpdateSettings,
  onResetDefaultSettings,
  onRecordCompletedFocus,
  onDismissCompletion,
}: FocusTimerPageProps) {
  const gradId = useId().replace(/:/g, '');

  const [focusInput, setFocusInput] = useState(String(settings.focusMinutes));
  const [shortBreakInput, setShortBreakInput] = useState(String(settings.shortBreakMinutes));
  const [longBreakInput, setLongBreakInput] = useState(String(settings.longBreakMinutes));
  const [errors, setErrors] = useState<FocusSettingsValidationErrors>({});
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    setFocusInput(String(settings.focusMinutes));
    setShortBreakInput(String(settings.shortBreakMinutes));
    setLongBreakInput(String(settings.longBreakMinutes));
  }, [settings.focusMinutes, settings.longBreakMinutes, settings.shortBreakMinutes]);

  const progressPct = calculateTimerProgressPercent(timerState);
  const formattedTime = formatCountdownMs(timerState.remainingMs);
  const isFocusMode = timerState.mode === 'focus';
  const modeMeta = FOCUS_MODE_META[timerState.mode];

  // SVG Ring Geometry
  const size = 256;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressPct / 100);

  const handleSaveDurations = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const res = onUpdateSettings({
      focusMinutes: focusInput,
      shortBreakMinutes: shortBreakInput,
      longBreakMinutes: longBreakInput,
      soundEnabled: settings.soundEnabled,
    });
    if (!res.ok) {
      setErrors(res.errors ?? {});
      return;
    }
    setErrors({});
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <div className="ss-animate-page space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[var(--ss-cyan)]">
            Timestamp-accurate Pomodoro timer · Runs safely across tabs
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold tracking-tight text-[var(--ss-text-primary)] sm:text-[2.1rem]">
            Focus timer
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--ss-text-secondary)]">
            Run focused study blocks with short or long breaks. Timer usage stays completely separate from your study history until you explicitly record a completed session.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={settings.soundEnabled}
          className="ss-btn-secondary inline-flex min-h-[42px] items-center justify-center gap-2 self-start px-4 py-2 text-xs font-semibold whitespace-nowrap sm:self-auto"
        >
          {settings.soundEnabled ? (
            <>
              <Volume2 className="h-4 w-4 text-[var(--ss-cyan)]" aria-hidden="true" />
              Completion chime: On
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4 text-[var(--ss-text-muted)]" aria-hidden="true" />
              Completion chime: Muted
            </>
          )}
        </button>
      </section>

      {/* Completion Action Banner (Explicit opt-in to record study session — never auto-creates fake entries) */}
      {timerState.status === 'completed' && (
        <section
          role="status"
          aria-live="polite"
          className="ss-glass ss-glow-streak flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ss-success)]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                {isFocusMode
                  ? `Focus session complete (${timerState.completedFocusMinutes ?? settings.focusMinutes} min)`
                  : `${modeMeta.label} finished`}
              </h2>
              <p className="text-xs leading-relaxed text-[var(--ss-text-secondary)]">
                {isFocusMode
                  ? 'No study entry was created automatically. Record this session using the validated study form if you want it counted in your history, analytics, and revision streak.'
                  : 'Ready to return to your study plan? Switch back to Focus mode whenever you are ready.'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {isFocusMode && timerState.completedFocusMinutes ? (
              <button
                type="button"
                onClick={() => onRecordCompletedFocus(timerState.completedFocusMinutes!)}
                className="ss-btn-primary inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-xs font-semibold whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Record {timerState.completedFocusMinutes}m as study entry
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectMode('focus')}
                className="ss-btn-primary inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-xs font-semibold whitespace-nowrap"
              >
                <Timer className="h-4 w-4" aria-hidden="true" />
                Back to focus
              </button>
            )}

            {isFocusMode && (
              <button
                type="button"
                onClick={() => onSelectMode('shortBreak')}
                className="ss-btn-secondary inline-flex min-h-[42px] items-center gap-1.5 px-3.5 py-2 text-xs font-medium whitespace-nowrap"
              >
                <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
                Take short break
              </button>
            )}

            <button
              type="button"
              onClick={onDismissCompletion}
              className="ss-btn-secondary min-h-[42px] px-3 py-2 text-xs font-medium whitespace-nowrap"
            >
              Reset
            </button>
          </div>
        </section>
      )}

      {/* Main Split Studio: Timer Observatory (7 cols) + Custom Durations Panel (5 cols) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Timer Dial & Controls */}
        <section className="ss-ink-panel flex flex-col items-center justify-between p-6 sm:p-8 xl:col-span-7">
          {/* Mode Switcher */}
          <div
            className="flex w-full max-w-md flex-wrap justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5"
            role="tablist"
            aria-label="Focus timer mode"
          >
            {MODES.map((mode) => {
              const active = timerState.mode === mode;
              const mins =
                mode === 'focus'
                  ? settings.focusMinutes
                  : mode === 'shortBreak'
                    ? settings.shortBreakMinutes
                    : settings.longBreakMinutes;
              return (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectMode(mode)}
                  className={`flex-1 min-h-[38px] rounded-xl px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#0891B2] text-white shadow-sm'
                      : 'text-[#A5B4D4] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {FOCUS_MODE_META[mode].shortLabel}{' '}
                  <span className="font-mono opacity-80">({mins}m)</span>
                </button>
              );
            })}
          </div>

          {/* Circular Progress Dial */}
          <div className="my-8 flex flex-col items-center">
            <div
              role="progressbar"
              aria-label={`${modeMeta.label}: ${formattedTime} remaining (${progressPct}% elapsed)`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              className="relative inline-flex items-center justify-center"
              style={{ width: size, height: size }}
            >
              <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                className="-rotate-90"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`timer-focus-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#A78BFA" />
                    <stop offset="50%" stopColor="#8B5CF6" />
                    <stop offset="100%" stopColor="#22D3EE" />
                  </linearGradient>
                  <linearGradient id={`timer-break-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#34D399" />
                    <stop offset="100%" stopColor="#22D3EE" />
                  </linearGradient>
                </defs>

                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="rgba(167, 139, 250, 0.16)"
                  strokeWidth={strokeWidth}
                />
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={
                    isFocusMode
                      ? `url(#timer-focus-${gradId})`
                      : `url(#timer-break-${gradId})`
                  }
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  style={
                    progressPct > 0
                      ? { filter: 'drop-shadow(0 0 8px rgba(139, 92, 246, 0.5))' }
                      : undefined
                  }
                  className="transition-[stroke-dashoffset] duration-200"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-xs font-medium uppercase tracking-widest text-[#22D3EE]">
                  {timerState.status === 'running'
                    ? isFocusMode
                      ? 'Focusing'
                      : 'On break'
                    : timerState.status === 'paused'
                      ? 'Paused'
                      : timerState.status === 'completed'
                        ? 'Complete'
                        : modeMeta.shortLabel}
                </span>
                <span
                  aria-live="off"
                  className="mt-2 font-mono text-5xl font-semibold tracking-tight tabular-nums text-white sm:text-[3.5rem]"
                >
                  {formattedTime}
                </span>
                <span className="mt-2 font-mono text-xs tabular-nums text-[#A5B4D4]">
                  {progressPct}% elapsed
                </span>
              </div>
            </div>

            <p className="mt-4 text-center text-xs text-[#A5B4D4]">{modeMeta.description}</p>
          </div>

          {/* Primary Controls */}
          <div className="flex w-full max-w-sm flex-wrap items-center justify-center gap-3">
            {timerState.status === 'running' ? (
              <button
                type="button"
                onClick={onPause}
                className="ss-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <Pause className="h-4 w-4" aria-hidden="true" />
                Pause
              </button>
            ) : timerState.status === 'paused' ? (
              <button
                type="button"
                onClick={onResume}
                className="ss-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Resume
              </button>
            ) : (
              <button
                type="button"
                onClick={onStart}
                className="ss-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                {timerState.status === 'completed' ? 'Start again' : 'Start timer'}
              </button>
            )}

            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white/25 hover:bg-white/[0.12] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          </div>
        </section>

        {/* Right Column: Custom Duration Settings & Rules */}
        <div className="flex flex-col gap-6 xl:col-span-5">
          <section className="ss-glass p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--ss-border)] pb-3.5">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                  Custom durations
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ss-text-secondary)]">
                  Saved locally in your browser
                </p>
              </div>
              <SlidersHorizontal className="h-4 w-4 text-[var(--ss-cobalt)]" aria-hidden="true" />
            </div>

            <form onSubmit={handleSaveDurations} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="focus-duration-input"
                  className="block text-xs font-medium text-[var(--ss-text-secondary)]"
                >
                  Focus session (minutes, 1–180)
                </label>
                <input
                  id="focus-duration-input"
                  type="text"
                  inputMode="numeric"
                  value={focusInput}
                  onChange={(e) => {
                    setFocusInput(e.target.value);
                    setErrors((prev) => ({ ...prev, focusMinutes: undefined }));
                  }}
                  aria-invalid={Boolean(errors.focusMinutes)}
                  className={`ss-input min-h-[42px] w-full px-3.5 py-2 font-mono text-sm tabular-nums ${
                    errors.focusMinutes ? 'ss-input-error' : ''
                  }`}
                />
                {errors.focusMinutes && (
                  <p role="alert" className="text-xs font-medium text-[var(--ss-danger)]">
                    {errors.focusMinutes}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="short-break-input"
                    className="block text-xs font-medium text-[var(--ss-text-secondary)]"
                  >
                    Short break (1–60m)
                  </label>
                  <input
                    id="short-break-input"
                    type="text"
                    inputMode="numeric"
                    value={shortBreakInput}
                    onChange={(e) => {
                      setShortBreakInput(e.target.value);
                      setErrors((prev) => ({ ...prev, shortBreakMinutes: undefined }));
                    }}
                    aria-invalid={Boolean(errors.shortBreakMinutes)}
                    className={`ss-input min-h-[42px] w-full px-3.5 py-2 font-mono text-sm tabular-nums ${
                      errors.shortBreakMinutes ? 'ss-input-error' : ''
                    }`}
                  />
                  {errors.shortBreakMinutes && (
                    <p role="alert" className="text-xs font-medium text-[var(--ss-danger)]">
                      {errors.shortBreakMinutes}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="long-break-input"
                    className="block text-xs font-medium text-[var(--ss-text-secondary)]"
                  >
                    Long break (1–90m)
                  </label>
                  <input
                    id="long-break-input"
                    type="text"
                    inputMode="numeric"
                    value={longBreakInput}
                    onChange={(e) => {
                      setLongBreakInput(e.target.value);
                      setErrors((prev) => ({ ...prev, longBreakMinutes: undefined }));
                    }}
                    aria-invalid={Boolean(errors.longBreakMinutes)}
                    className={`ss-input min-h-[42px] w-full px-3.5 py-2 font-mono text-sm tabular-nums ${
                      errors.longBreakMinutes ? 'ss-input-error' : ''
                    }`}
                  />
                  {errors.longBreakMinutes && (
                    <p role="alert" className="text-xs font-medium text-[var(--ss-danger)]">
                      {errors.longBreakMinutes}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="submit"
                  className="ss-btn-primary inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 px-4 py-2 text-xs font-semibold whitespace-nowrap"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  {savedFeedback ? 'Durations saved' : 'Save durations'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetDefaultSettings();
                    setErrors({});
                  }}
                  className="ss-btn-secondary min-h-[42px] px-3.5 py-2 text-xs font-medium whitespace-nowrap"
                >
                  25 / 5 / 15 defaults
                </button>
              </div>
            </form>
          </section>

          <section className="ss-card p-6">
            <h2 className="font-editorial text-base font-semibold text-[var(--ss-text-primary)]">
              How this timer protects data integrity
            </h2>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[var(--ss-text-secondary)]">
              <li>
                • <strong className="text-[var(--ss-text-primary)]">Timestamp-accurate:</strong>{' '}
                Remaining time is calculated from an absolute end timestamp, so background tabs and browser throttling never skew your countdown.
              </li>
              <li>
                • <strong className="text-[var(--ss-text-primary)]">No fake study logs:</strong>{' '}
                Finishing a timer never auto-inserts entries or inflates your revision streak or analytics.
              </li>
              <li>
                • <strong className="text-[var(--ss-text-primary)]">Explicit logging:</strong>{' '}
                When a focus block ends, choose <em>Record as study entry</em> to prefill the validated study form with your completed minutes.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
