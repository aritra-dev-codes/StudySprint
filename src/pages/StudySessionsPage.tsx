import { ArrowRight, BookOpenCheck, Clock } from 'lucide-react';
import {
  CONFIDENCE_LABELS,
  NavSection,
  StudyEntry,
  StudyEntryInput,
  ValidationErrors,
  WeeklyGoalSummary,
} from '../types/study';
import { calculateTotalMinutes } from '../utils/analytics';
import {
  formatDisplayDate,
  formatGoalHours,
  formatMinutesToHoursMins,
} from '../utils/dateUtils';
import { StudyEntryForm } from '../components/Sessions/StudyEntryForm';

interface StudySessionsPageProps {
  todayStr: string;
  entries: StudyEntry[];
  subjectSuggestions: string[];
  allKnownSubjects: string[];
  prefillSubject?: string;
  prefillMinutes?: number;
  goalSummary: WeeklyGoalSummary;
  onAddEntry: (input: StudyEntryInput) => { ok: boolean; errors?: ValidationErrors };
  onNavigate: (section: NavSection) => void;
}

export function StudySessionsPage({
  todayStr,
  entries,
  subjectSuggestions,
  allKnownSubjects,
  prefillSubject,
  prefillMinutes,
  goalSummary,
  onAddEntry,
  onNavigate,
}: StudySessionsPageProps) {
  const todayEntries = entries.filter((e) => e.date === todayStr);
  const todayMinutes = calculateTotalMinutes(todayEntries);
  const latestEntries = entries.slice(0, 4);

  return (
    <div className="ss-animate-page space-y-6">
      <section className="max-w-2xl">
        <p className="font-mono text-xs text-[var(--ss-cobalt)]">
          Session composer · Instant local recalculation
        </p>
        <h1 className="font-editorial mt-1 text-2xl font-semibold tracking-tight text-[var(--ss-text-primary)] sm:text-3xl">
          Log a study session
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--ss-text-secondary)]">
          Record the date, subject, topic, minutes studied, and confidence rating. Every chart, goal metric, and smart alert recalculates immediately.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Primary F1 Form Studio (7 cols) */}
        <section className="ss-card p-6 sm:p-7 xl:col-span-7">
          <div className="mb-6 border-b border-[var(--ss-border)] pb-4">
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              Session details
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ss-text-muted)]">
              Demo application — use fictional study data only. Fields marked with * are required.
            </p>
            {prefillMinutes && prefillMinutes > 0 && (
              <p
                role="status"
                className="mt-3 rounded-xl border border-[var(--ss-cyan)]/35 bg-[var(--ss-cyan-soft)] px-3.5 py-2 text-xs text-[var(--ss-text-primary)]"
              >
                Prefilled <strong className="font-mono">{prefillMinutes} minutes</strong> from your completed Focus Timer block. Add your subject, topic, and confidence rating to save it to history.
              </p>
            )}
          </div>

          <StudyEntryForm
            subjectSuggestions={subjectSuggestions}
            allKnownSubjects={allKnownSubjects}
            todayStr={todayStr}
            prefillSubject={prefillSubject}
            prefillMinutes={prefillMinutes}
            submitLabel="Save study session"
            idPrefix="add-session"
            onSubmit={onAddEntry}
          />
        </section>

        {/* Live Context Column: Deep Ink Today's Focus Sheet + Recently Saved (5 cols) */}
        <div className="flex flex-col gap-6 xl:col-span-5">
          <section className="ss-ink-panel p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-lg font-semibold text-white">
                Today&apos;s focus sheet
              </h2>
              <Clock className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-b border-white/10 pb-5">
              <div>
                <p className="text-xs text-[#9EB0CF]">Logged today</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                  {formatMinutesToHoursMins(todayMinutes)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9EB0CF]">Today&apos;s sessions</p>
                <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                  {todayEntries.length}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#9EB0CF]">Rolling 7-day goal</span>
                <span className="font-mono tabular-nums text-white">
                  {goalSummary.status === 'unset'
                    ? 'Not set'
                    : `${formatMinutesToHoursMins(goalSummary.completedMinutes)} / ${formatGoalHours(goalSummary.targetHours)} (${goalSummary.percentage}%)`}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={
                  goalSummary.status === 'unset'
                    ? 'Weekly study goal is not set'
                    : `Rolling 7-day study goal ${goalSummary.percentage}% complete`
                }
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={goalSummary.barPercentage}
                className="h-2.5 w-full overflow-hidden rounded-full bg-white/10"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${goalSummary.barPercentage}%`,
                    background:
                      goalSummary.status === 'achieved' || goalSummary.status === 'exceeded'
                        ? 'linear-gradient(90deg, #10B981 0%, #22D3EE 100%)'
                        : 'linear-gradient(90deg, #8B5CF6 0%, #22D3EE 100%)',
                  }}
                />
              </div>
            </div>
          </section>

          <section className="ss-glass p-6">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--ss-border)] pb-3.5">
              <div className="flex items-center gap-2">
                <BookOpenCheck className="h-4 w-4 text-[var(--ss-cobalt)]" aria-hidden="true" />
                <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                  Recently saved
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ss-cobalt)] transition-opacity hover:opacity-80 whitespace-nowrap"
              >
                All history
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {latestEntries.length === 0 ? (
              <p className="text-sm text-[var(--ss-text-secondary)]">
                Your saved sessions will appear here immediately after you log one.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--ss-border)]">
                {latestEntries.map((entry) => (
                  <li key={entry.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-sm font-semibold text-[var(--ss-text-primary)]">
                        {entry.subject}
                      </p>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ss-cobalt)] whitespace-nowrap">
                        {formatMinutesToHoursMins(entry.minutes)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--ss-text-secondary)]">
                      {entry.topic}
                    </p>
                    <p className="mt-1 font-mono text-[11px] tabular-nums text-[var(--ss-text-muted)]">
                      {formatDisplayDate(entry.date)} · Confidence {entry.confidence}/5 (
                      {CONFIDENCE_LABELS[entry.confidence].short})
                      {entry.isSample ? ' · Fictional sample' : ' · Added record'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
