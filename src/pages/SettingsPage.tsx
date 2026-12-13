import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  Database,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { StorageStatus, StudySettings } from '../types/study';
import { STORAGE_KEYS } from '../utils/storage';
import { ThemeMode } from '../hooks/useAppearance';
import { StudySprintLogo } from '../components/UI/StudySprintLogo';

interface SettingsPageProps {
  settings: StudySettings;
  entryCount: number;
  sampleEntryCount: number;
  storageStatus: StorageStatus;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  onReplayOpening: () => void;
  onUpdateGoal: (rawHours: string | number) => { ok: boolean; error?: string };
  onAddSubjectSuggestion: (raw: string) => { ok: boolean; error?: string };
  onRemoveSubjectSuggestion: (subject: string) => void;
  onRestoreDefaultSubjects: () => void;
  onRequestResetDemo: () => void;
  onRequestClearAll: () => void;
}

const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  description: string;
  Icon: typeof Sun;
}[] = [
  {
    id: 'dark',
    label: 'Midnight dark',
    description: 'Deep navy & midnight-purple glass surfaces with violet and cyan accents.',
    Icon: Moon,
  },
  {
    id: 'light',
    label: 'Light editorial',
    description: 'Crisp high-contrast light surfaces harmonized with violet and teal accents.',
    Icon: Sun,
  },
  {
    id: 'system',
    label: 'System preference',
    description: 'Automatically follows your operating system appearance.',
    Icon: Monitor,
  },
];

export function SettingsPage({
  settings,
  entryCount,
  sampleEntryCount,
  storageStatus,
  themeMode,
  onChangeTheme,
  onReplayOpening,
  onUpdateGoal,
  onAddSubjectSuggestion,
  onRemoveSubjectSuggestion,
  onRestoreDefaultSubjects,
  onRequestResetDemo,
  onRequestClearAll,
}: SettingsPageProps) {
  const [goalInput, setGoalInput] = useState<string>(
    settings.weeklyGoalHours > 0 ? String(settings.weeklyGoalHours) : '',
  );
  const [goalError, setGoalError] = useState<string | null>(null);

  const [newSubject, setNewSubject] = useState('');
  const [subjectError, setSubjectError] = useState<string | null>(null);

  useEffect(() => {
    setGoalInput(settings.weeklyGoalHours > 0 ? String(settings.weeklyGoalHours) : '');
  }, [settings.weeklyGoalHours]);

  const handleGoalSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onUpdateGoal(goalInput);
    if (!res.ok) {
      setGoalError(res.error ?? 'Invalid goal.');
      return;
    }
    setGoalError(null);
  };

  const handleAddSubject = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddSubjectSuggestion(newSubject);
    if (!res.ok) {
      setSubjectError(res.error ?? 'Invalid subject.');
      return;
    }
    setNewSubject('');
    setSubjectError(null);
  };

  return (
    <div className="ss-animate-page space-y-6">
      <section>
        <p className="font-mono text-xs text-[var(--ss-cobalt)]">Workspace configuration</p>
        <h1 className="font-editorial mt-1 text-3xl font-semibold tracking-tight text-[var(--ss-text-primary)] sm:text-[2.1rem]">
          Settings
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--ss-text-secondary)]">
          Choose your appearance mode, configure your weekly target, manage quick subject suggestions, and control browser-stored demonstration data.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Column: Appearance + Study Preferences + Data Controls */}
        <div className="space-y-6 xl:col-span-7">
          {/* Appearance Section */}
          <section className="ss-glass p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ss-border)] pb-4">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                  Appearance
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ss-text-secondary)]">
                  Switch between warm ivory editorial and deep midnight focus modes. Saved locally.
                </p>
              </div>
              <button
                type="button"
                onClick={onReplayOpening}
                className="ss-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--ss-cobalt)]" aria-hidden="true" />
                Replay opening experience
              </button>
            </div>

            <div
              className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
              role="radiogroup"
              aria-label="Workspace color theme"
            >
              {THEME_OPTIONS.map((option) => {
                const Icon = option.Icon;
                const isActive = themeMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => onChangeTheme(option.id)}
                    className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all ${
                      isActive
                        ? 'border-[var(--ss-cobalt)] bg-[var(--ss-cobalt-soft)] shadow-sm'
                        : 'border-[var(--ss-border)] bg-[var(--ss-bg-surface)] hover:border-[var(--ss-border-strong)]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Icon
                        className={`h-4 w-4 ${
                          isActive ? 'text-[var(--ss-cobalt)]' : 'text-[var(--ss-text-secondary)]'
                        }`}
                        aria-hidden="true"
                      />
                      {isActive && (
                        <Check
                          className="h-4 w-4 text-[var(--ss-cobalt)]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span className="text-sm font-semibold text-[var(--ss-text-primary)]">
                      {option.label}
                    </span>
                    <span className="text-xs leading-relaxed text-[var(--ss-text-secondary)]">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Weekly Study Goal */}
          <section className="ss-card p-6">
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              Weekly study goal
            </h2>
            <p className="mt-1 text-xs text-[var(--ss-text-secondary)]">
              Target study hours over the rolling 7-day window (today and the 6 previous local days).
            </p>

            <form onSubmit={handleGoalSubmit} noValidate className="mt-4 space-y-2">
              <label
                htmlFor="settings-goal-hours"
                className="block text-xs font-medium text-[var(--ss-text-secondary)]"
              >
                Target hours per 7 days
              </label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="flex-1 space-y-1.5">
                  <input
                    id="settings-goal-hours"
                    type="text"
                    inputMode="decimal"
                    value={goalInput}
                    onChange={(e) => {
                      setGoalInput(e.target.value);
                      setGoalError(null);
                    }}
                    placeholder="e.g. 10"
                    aria-invalid={Boolean(goalError)}
                    className={`ss-input min-h-[42px] w-full px-3.5 py-2 font-mono text-sm tabular-nums ${
                      goalError ? 'ss-input-error' : ''
                    }`}
                  />
                  {goalError && (
                    <p role="alert" className="text-xs font-medium text-[var(--ss-danger)]">
                      {goalError}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  className="ss-btn-primary inline-flex min-h-[42px] items-center justify-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Save target
                </button>
              </div>
            </form>
          </section>

          {/* Subject Suggestions */}
          <section className="ss-card p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                  Subject suggestions
                </h2>
                <p className="mt-1 text-xs text-[var(--ss-text-secondary)]">
                  Quick-select buttons shown in the study-session form. You can still type custom subjects anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={onRestoreDefaultSubjects}
                className="inline-flex min-h-[34px] items-center gap-1.5 text-xs font-semibold text-[var(--ss-cobalt)] transition-colors hover:underline whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restore defaults
              </button>
            </div>

            <form onSubmit={handleAddSubject} noValidate className="mt-4 space-y-2">
              <label
                htmlFor="settings-new-subject"
                className="block text-xs font-medium text-[var(--ss-text-secondary)]"
              >
                New subject suggestion
              </label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="flex-1 space-y-1.5">
                  <input
                    id="settings-new-subject"
                    type="text"
                    maxLength={60}
                    placeholder="Add subject (e.g. Economics, Geography)"
                    value={newSubject}
                    onChange={(e) => {
                      setNewSubject(e.target.value);
                      setSubjectError(null);
                    }}
                    aria-invalid={Boolean(subjectError)}
                    className={`ss-input min-h-[42px] w-full px-3.5 py-2 text-sm ${
                      subjectError ? 'ss-input-error' : ''
                    }`}
                  />
                  {subjectError && (
                    <p role="alert" className="text-xs font-medium text-[var(--ss-danger)]">
                      {subjectError}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  className="ss-btn-secondary inline-flex min-h-[42px] items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add
                </button>
              </div>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              {settings.subjectSuggestions.map((subject) => (
                <div
                  key={subject}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] py-1.5 pl-3 pr-2 text-xs text-[var(--ss-text-primary)]"
                >
                  <span className="truncate font-medium">{subject}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveSubjectSuggestion(subject)}
                    aria-label={`Remove ${subject} from suggestions`}
                    className="rounded p-1 text-[var(--ss-text-muted)] transition-colors hover:bg-[var(--ss-danger-soft)] hover:text-[var(--ss-danger)]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Data Management */}
          <section className="ss-card p-6">
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              Demonstration data controls
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ss-text-secondary)]">
              Reset to the fictional demonstration dataset or clear all records saved in your browser. Both actions require confirmation.
            </p>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onRequestResetDemo}
                className="ss-btn-secondary inline-flex min-h-[42px] items-center justify-center gap-2 px-4 py-2 text-sm font-medium whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset demo data
              </button>

              <button
                type="button"
                onClick={onRequestClearAll}
                className="ss-btn-danger inline-flex min-h-[42px] items-center justify-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear all stored data
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Storage Info + Privacy & App Info */}
        <div className="space-y-6 xl:col-span-5">
          <section className="ss-card p-6">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[var(--ss-cobalt)]" aria-hidden="true" />
              <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                Local browser storage
              </h2>
            </div>

            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ss-border)] pb-2.5">
                <dt className="text-[var(--ss-text-secondary)]">Storage engine</dt>
                <dd className="font-mono font-medium text-[var(--ss-text-primary)]">
                  {storageStatus.available ? 'window.localStorage' : 'Unavailable (in-memory)'}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--ss-border)] pb-2.5">
                <dt className="text-[var(--ss-text-secondary)]">Total saved sessions</dt>
                <dd className="font-mono font-semibold tabular-nums text-[var(--ss-text-primary)]">
                  {entryCount}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--ss-border)] pb-2.5">
                <dt className="text-[var(--ss-text-secondary)]">Fictional sample records</dt>
                <dd className="font-mono font-semibold tabular-nums text-[var(--ss-text-primary)]">
                  {sampleEntryCount}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--ss-border)] pb-2.5">
                <dt className="text-[var(--ss-text-secondary)]">User-entered records</dt>
                <dd className="font-mono font-semibold tabular-nums text-[var(--ss-text-primary)]">
                  {Math.max(0, entryCount - sampleEntryCount)}
                </dd>
              </div>
              <div className="pt-1">
                <dt className="text-[var(--ss-text-muted)]">Versioned storage keys</dt>
                <dd className="mt-1 break-all font-mono text-[11px] leading-relaxed text-[var(--ss-text-secondary)]">
                  {STORAGE_KEYS.ENTRIES}
                  <br />
                  {STORAGE_KEYS.SETTINGS}
                </dd>
              </div>
            </dl>
          </section>

          <section className="ss-card p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--ss-lime)]" aria-hidden="true" />
              <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                Privacy &amp; application info
              </h2>
            </div>

            <div className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--ss-text-secondary)]">
              <p className="font-semibold text-[var(--ss-text-primary)]">
                Demo application — use fictional study data only.
              </p>
              <p>
                StudySprint runs entirely inside your browser. It requires no login, no account registration, no backend server, and no external database or AI API calls.
              </p>
              <p>
                Your study records never leave your browser and are never transmitted to any third-party service. Insights and reminders are computed locally using deterministic rule-based calculations.
              </p>
              <div className="flex items-center gap-3 border-t border-[var(--ss-border)] pt-4">
                <StudySprintLogo size={40} />
                <div className="min-w-0">
                  <p className="font-editorial text-sm font-semibold text-[var(--ss-text-primary)]">
                    StudySprint
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ss-text-muted)]">
                    Smart Student Study Planner &amp; Performance Tracker · Study smarter. Track progress. Improve consistently.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
