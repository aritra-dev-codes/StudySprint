import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Pencil,
  Plus,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  CONFIDENCE_LABELS,
  DailyActivityPoint,
  ExamCountdownView,
  NavSection,
  SmartAlert,
  StudyEntry,
  SubjectStats,
  WeakestSubjectResult,
  WeeklyGoalSummary,
} from '../types/study';
import { StudyStreakSummary } from '../utils/analytics';
import {
  formatDisplayDate,
  formatGoalHours,
  formatHoursDecimal,
  formatLongLocalDate,
  formatMinutesToHoursMins,
  formatShortMonthDay,
} from '../utils/dateUtils';
import { DailyActivityChart } from '../components/Charts/DailyActivityChart';
import { GoalProgressRing } from '../components/Charts/GoalProgressRing';
import { SubjectBarChart } from '../components/Charts/SubjectBarChart';
import { RevisionStreakCard } from '../components/Streak/RevisionStreakCard';
import { ExamCountdownCard } from '../components/Exams/ExamCountdownCard';
import { EmptyState } from '../components/UI/EmptyState';

interface OverviewPageProps {
  todayStr: string;
  entries: StudyEntry[];
  weeklyEntries: StudyEntry[];
  weeklyMinutes: number;
  weeklyAverageConfidence: number | null;
  weeklySubjectStats: SubjectStats[];
  dailyActivity: DailyActivityPoint[];
  weakestSubjects: WeakestSubjectResult | null;
  goalSummary: WeeklyGoalSummary;
  smartAlerts: SmartAlert[];
  studyStreak: StudyStreakSummary;
  nearestExam: ExamCountdownView | null;
  upcomingExamCountdowns: ExamCountdownView[];
  passedExamCount: number;
  isFirstRunPromptVisible: boolean;
  onDismissFirstRun: () => void;
  onClearAllRequest: () => void;
  onLoadSampleData: () => void;
  onEditEntry: (entry: StudyEntry) => void;
  onRequestDeleteEntry: (entry: StudyEntry) => void;
  onNavigate: (section: NavSection, prefillSubject?: string) => void;
}

export function OverviewPage({
  todayStr,
  entries,
  weeklyEntries,
  weeklyMinutes,
  weeklyAverageConfidence,
  weeklySubjectStats,
  dailyActivity,
  weakestSubjects,
  goalSummary,
  smartAlerts,
  studyStreak,
  nearestExam,
  upcomingExamCountdowns,
  passedExamCount,
  isFirstRunPromptVisible,
  onDismissFirstRun,
  onClearAllRequest,
  onLoadSampleData,
  onEditEntry,
  onRequestDeleteEntry,
  onNavigate,
}: OverviewPageProps) {
  const [chartTab, setChartTab] = useState<'subject' | 'daily'>('subject');

  const recentFive = entries.slice(0, 5);
  const windowLabel = `${formatShortMonthDay(goalSummary.windowStart)} – ${formatShortMonthDay(goalSummary.windowEnd)}`;
  const activeAttentionAlerts = smartAlerts.filter((a) => a.priority !== 'positive');
  const topSubject = weeklySubjectStats[0] ?? null;
  const activeDaysCount = dailyActivity.filter((day) => day.totalMinutes > 0).length;

  return (
    <div className="ss-animate-page space-y-7">
      {/* Subtle first-run demonstration data notice */}
      {isFirstRunPromptVisible && (
        <section
          aria-label="Demonstration data notice"
          className="ss-glass flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[var(--ss-text-primary)]">
              Fictional sample records loaded
            </p>
            <p className="text-xs leading-relaxed text-[var(--ss-text-secondary)]">
              Demo application — fictional study data is preloaded so you can explore charts and rule-based reminders immediately, edit or delete entries, or start empty.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClearAllRequest}
              className="ss-btn-secondary min-h-[36px] px-3 py-1.5 text-xs font-medium whitespace-nowrap"
            >
              Start empty
            </button>
            <button
              type="button"
              onClick={onDismissFirstRun}
              aria-label="Dismiss demonstration notice"
              className="min-h-[36px] rounded-lg p-2 text-[var(--ss-text-muted)] transition-colors hover:bg-[var(--ss-bg-elevated)] hover:text-[var(--ss-text-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* A. SIGNATURE HERO BAND — Asymmetric 7/5 Split: Deep Ink Study Hero + Frosted Goal Panel */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Dominant Deep Ink Hero Panel (7 cols) */}
        <article className="ss-ink-panel flex flex-col justify-between p-6 sm:p-8 xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="font-mono text-xs tabular-nums text-[#9EB0CF]">
                {formatLongLocalDate(todayStr)} · Rolling 7 days ({windowLabel})
              </p>
              <h1 className="font-editorial text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Your weekly focus ledger.
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('focus')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition hover:border-[#22D3EE]/50 hover:bg-white/[0.12] whitespace-nowrap"
              >
                <Timer className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
                Focus timer
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sessions')}
                className="ss-btn-primary inline-flex min-h-[44px] items-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add study session
              </button>
            </div>
          </div>

          {/* Dominant Oversized Study-Time Metric */}
          <div className="my-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#9EB0CF]">Total study time (last 7 days)</p>
              <p className="mt-1.5 font-mono text-5xl font-semibold tracking-tight tabular-nums text-white sm:text-6xl">
                {formatMinutesToHoursMins(weeklyMinutes)}
              </p>
            </div>
            <p className="font-mono text-sm tabular-nums text-[#22D3EE]">
              {formatHoursDecimal(weeklyMinutes)} logged
            </p>
          </div>

          {/* Focus Intelligence Inline Strip (unboxed clean editorial columns) */}
          <dl className="grid grid-cols-2 gap-4 border-t border-white/10 pt-5 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-[#A5B4D4]">Sessions (7 days)</dt>
              <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">
                {weeklyEntries.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#A5B4D4]">Active days</dt>
              <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">
                {activeDaysCount}{' '}
                <span className="text-xs font-normal text-[#A5B4D4]">/ 7</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#A5B4D4]">Study streak</dt>
              <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#22D3EE]">
                {studyStreak.currentStreakDays}{' '}
                <span className="text-xs font-normal text-[#A5B4D4]">
                  {studyStreak.currentStreakDays === 1 ? 'day' : 'days'}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#A5B4D4]">Avg confidence</dt>
              <dd className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">
                {weeklyAverageConfidence !== null ? `${weeklyAverageConfidence.toFixed(1)} / 5` : '—'}
              </dd>
            </div>
          </dl>
        </article>

        {/* Weekly Goal Progress Glass Panel (5 cols) */}
        <section className="ss-glass ss-glow-goal flex flex-col justify-between p-6 xl:col-span-5">
          <div className="flex items-baseline justify-between gap-2 border-b border-[var(--ss-border)] pb-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                Weekly goal progress
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ss-text-muted)]">
                Rolling 7-day window ({windowLabel})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="text-xs font-semibold text-[var(--ss-cobalt)] transition-opacity hover:opacity-80 whitespace-nowrap"
            >
              Adjust goal
            </button>
          </div>

          {goalSummary.status === 'unset' ? (
            <div className="my-auto space-y-4 py-6">
              <p className="text-sm leading-relaxed text-[var(--ss-text-secondary)]">
                No weekly study target is set yet. Choose a realistic goal in hours to track your rolling 7-day pace.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="ss-btn-primary inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-xs font-semibold"
              >
                Set weekly goal
              </button>
            </div>
          ) : (
            <div className="my-auto flex flex-col items-center gap-5 py-4 sm:flex-row">
              <GoalProgressRing summary={goalSummary} size={146} tone="surface" />

              <div className="w-full flex-1 space-y-3 text-sm">
                <div className="flex items-center justify-between border-b border-[var(--ss-border)] pb-2.5">
                  <span className="text-xs text-[var(--ss-text-secondary)]">Target</span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ss-text-primary)]">
                    {formatGoalHours(goalSummary.targetHours)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-[var(--ss-border)] pb-2.5">
                  <span className="text-xs text-[var(--ss-text-secondary)]">Completed</span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ss-text-primary)]">
                    {formatMinutesToHoursMins(goalSummary.completedMinutes)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--ss-text-secondary)]">
                    {goalSummary.status === 'exceeded' ? 'Ahead by' : 'Remaining'}
                  </span>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      goalSummary.status === 'achieved' || goalSummary.status === 'exceeded'
                        ? 'text-[var(--ss-success)]'
                        : 'text-[var(--ss-clay)]'
                    }`}
                  >
                    {goalSummary.status === 'achieved'
                      ? '0m (Complete)'
                      : goalSummary.status === 'exceeded'
                        ? `+${formatMinutesToHoursMins(goalSummary.exceededMinutes)}`
                        : formatMinutesToHoursMins(goalSummary.remainingMinutes)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Top Subject Footer Line */}
          <div className="flex items-center justify-between gap-2 border-t border-[var(--ss-border)] pt-3.5 text-xs">
            <span className="text-[var(--ss-text-muted)]">Most studied this week</span>
            <span className="truncate font-semibold text-[var(--ss-text-primary)]">
              {topSubject
                ? `${topSubject.subject} · ${formatMinutesToHoursMins(topSubject.totalMinutes)} (${topSubject.percentage}%)`
                : 'No sessions logged'}
            </span>
          </div>
        </section>
      </section>

      {/* B. DEDICATED REVISION STREAK + EXAM COUNTDOWN BONUS CARDS */}
      <RevisionStreakCard
        streak={studyStreak}
        onLogSession={() => onNavigate('sessions')}
      />

      <ExamCountdownCard
        nearestExam={nearestExam}
        upcomingCountdowns={upcomingExamCountdowns}
        passedCount={passedExamCount}
        onOpenExams={() => onNavigate('exams')}
      />

      {/* C & D. CUSTOM ACTIVITY VISUALISATION + SUBJECT INTELLIGENCE (Asymmetric 8/4 Split) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Primary Activity / Distribution Visualization (8 cols) */}
        <section className="ss-card p-6 xl:col-span-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ss-border)] pb-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                {chartTab === 'subject' ? 'Hours by subject' : 'Seven-day study rhythm'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ss-text-muted)]">
                Rolling 7-day window ({windowLabel})
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div
                className="inline-flex rounded-xl border border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] p-1"
                role="tablist"
                aria-label="Overview chart view"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartTab === 'subject'}
                  onClick={() => setChartTab('subject')}
                  className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium transition-all whitespace-nowrap ${
                    chartTab === 'subject'
                      ? 'bg-[var(--ss-bg-surface)] text-[var(--ss-text-primary)] shadow-sm'
                      : 'text-[var(--ss-text-muted)] hover:text-[var(--ss-text-primary)]'
                  }`}
                >
                  Hours by subject
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartTab === 'daily'}
                  onClick={() => setChartTab('daily')}
                  className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium transition-all whitespace-nowrap ${
                    chartTab === 'daily'
                      ? 'bg-[var(--ss-bg-surface)] text-[var(--ss-text-primary)] shadow-sm'
                      : 'text-[var(--ss-text-muted)] hover:text-[var(--ss-text-primary)]'
                  }`}
                >
                  Daily rhythm
                </button>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="hidden items-center gap-1 text-xs font-semibold text-[var(--ss-cobalt)] transition-opacity hover:opacity-80 sm:inline-flex whitespace-nowrap"
              >
                Full analytics
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {chartTab === 'daily' ? (
            <DailyActivityChart
              data={dailyActivity}
              emptyAction={
                <button
                  type="button"
                  onClick={() => onNavigate('sessions')}
                  className="ss-btn-primary inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Log first session
                </button>
              }
            />
          ) : (
            <SubjectBarChart
              stats={weeklySubjectStats}
              periodLabel="Last 7 days"
              emptyAction={
                <button
                  type="button"
                  onClick={() => onNavigate('sessions')}
                  className="ss-btn-primary inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Log first session
                </button>
              }
            />
          )}
        </section>

        {/* Subject Intelligence & Revision Priority Column (4 cols) */}
        <section className="ss-card flex flex-col justify-between p-6 xl:col-span-4">
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-[var(--ss-border)] pb-4">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                  Revision priority
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ss-text-muted)]">
                  Lowest average confidence (last 7 days)
                </p>
              </div>
              <AlertTriangle
                className="h-4 w-4 shrink-0 text-[var(--ss-clay)]"
                aria-hidden="true"
              />
            </div>

            {!weakestSubjects ? (
              <p className="mt-5 text-sm leading-relaxed text-[var(--ss-text-secondary)]">
                No confidence ratings have been logged in the rolling seven-day window yet. Add a session to identify which subject would benefit most from a focused review.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                <div>
                  <p className="font-editorial break-words text-2xl font-semibold text-[var(--ss-text-primary)]">
                    {weakestSubjects.subjects.map((s) => s.subject).join(' & ')}
                  </p>
                  <p className="mt-1.5 text-xs tabular-nums text-[var(--ss-text-secondary)]">
                    Mean confidence{' '}
                    <strong className="font-mono font-semibold text-[var(--ss-clay)]">
                      {weakestSubjects.lowestConfidence.toFixed(1)} / 5.0
                    </strong>
                    {weakestSubjects.subjects.length > 1 && (
                      <span> · Tied across {weakestSubjects.subjects.length} subjects</span>
                    )}
                  </p>
                </div>

                <div className="divide-y divide-[var(--ss-border)] border-t border-[var(--ss-border)]">
                  {weakestSubjects.subjects.map((sub) => (
                    <div
                      key={sub.subject}
                      className="flex items-center justify-between gap-2 py-3 text-xs"
                    >
                      <span className="min-w-0 truncate text-[var(--ss-text-secondary)]">
                        {sub.subject} · {sub.sessionCount}{' '}
                        {sub.sessionCount === 1 ? 'session' : 'sessions'} (
                        {formatMinutesToHoursMins(sub.totalMinutes)})
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('sessions', sub.subject)}
                        className="shrink-0 font-semibold text-[var(--ss-cobalt)] transition-opacity hover:opacity-80 whitespace-nowrap"
                      >
                        Log review
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Compact subject comparison preview */}
          {weeklySubjectStats.length > 0 && (
            <div className="mt-5 border-t border-[var(--ss-border)] pt-4">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--ss-text-muted)]">Top time share</span>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="font-semibold text-[var(--ss-cobalt)] hover:opacity-80"
                >
                  Compare all
                </button>
              </div>
              <div className="space-y-2">
                {weeklySubjectStats.slice(0, 3).map((sub) => (
                  <div key={sub.subject} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-[var(--ss-text-primary)]">
                      {sub.subject}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--ss-text-secondary)] whitespace-nowrap">
                      {formatMinutesToHoursMins(sub.totalMinutes)} · {sub.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* E. RECENT ACTIVITY TIMELINE + LIVE SMART ALERTS (Asymmetric 7/5 Split) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Activity Timeline with Edit & Delete actions (7 cols) */}
        <section className="ss-card p-6 xl:col-span-7">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--ss-border)] pb-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                Recent activity
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ss-text-muted)]">
                Latest five recorded study sessions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ss-cobalt)] transition-opacity hover:opacity-80 whitespace-nowrap"
            >
              Open full history
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentFive.length === 0 ? (
            <EmptyState
              compact
              title="No study sessions recorded"
              description="Log your first fictional study session or load the sample dataset to populate your dashboard."
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('sessions')}
                  className="ss-btn-primary inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Log first session
                </button>
              }
              secondaryAction={
                <button
                  type="button"
                  onClick={onLoadSampleData}
                  className="ss-btn-secondary inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-medium"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Load sample data
                </button>
              }
            />
          ) : (
            <ol className="relative space-y-1">
              {recentFive.map((entry, idx) => (
                <li
                  key={entry.id}
                  className="group relative flex gap-4 rounded-xl px-2 py-3 transition-colors hover:bg-[var(--ss-bg-elevated)]"
                >
                  {/* Editorial timeline spine */}
                  <div className="flex flex-col items-center pt-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[var(--ss-cobalt)] bg-[var(--ss-bg-surface)]" />
                    {idx < recentFive.length - 1 && (
                      <span className="mt-1.5 w-px flex-1 bg-[var(--ss-border-strong)]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <div className="min-w-0">
                        <span className="break-words text-sm font-semibold text-[var(--ss-text-primary)]">
                          {entry.subject}
                        </span>
                        <span className="mx-2 text-[var(--ss-text-muted)]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[var(--ss-text-muted)]">
                          {formatDisplayDate(entry.date)}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--ss-cobalt)]">
                        {formatMinutesToHoursMins(entry.minutes)}
                      </span>
                    </div>

                    <p className="break-words text-sm text-[var(--ss-text-secondary)]">
                      {entry.topic}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs text-[var(--ss-text-muted)]">
                      <span className="tabular-nums">
                        Confidence {entry.confidence}/5 ({CONFIDENCE_LABELS[entry.confidence].short})
                        {entry.isSample ? ' · Fictional sample' : ''}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditEntry(entry)}
                          aria-label={`Edit ${entry.subject} session on ${entry.date}`}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--ss-text-secondary)] transition-colors hover:bg-[var(--ss-bg-surface)] hover:text-[var(--ss-text-primary)]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteEntry(entry)}
                          aria-label={`Delete ${entry.subject} session on ${entry.date}`}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--ss-danger)] transition-colors hover:bg-[var(--ss-danger-soft)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Live Rule-Based Smart Alerts Panel (5 cols) */}
        <section className="ss-glass flex flex-col justify-between p-6 xl:col-span-5">
          <div>
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--ss-border)] pb-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[var(--ss-cobalt)]" aria-hidden="true" />
                <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                  Smart alerts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('insights')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ss-cobalt)] transition-opacity hover:opacity-80 whitespace-nowrap"
              >
                All insights ({activeAttentionAlerts.length})
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="divide-y divide-[var(--ss-border)]">
              {smartAlerts.slice(0, 3).map((alert) => {
                const labelColor =
                  alert.priority === 'high'
                    ? 'text-[var(--ss-danger)]'
                    : alert.priority === 'medium'
                      ? 'text-[var(--ss-clay)]'
                      : alert.priority === 'positive'
                        ? 'text-[var(--ss-success)]'
                        : 'text-[var(--ss-cobalt)]';

                const priorityText =
                  alert.priority === 'high'
                    ? 'Priority'
                    : alert.priority === 'medium'
                      ? 'Reminder'
                      : alert.priority === 'positive'
                        ? 'On track'
                        : 'Setup';

                return (
                  <div key={alert.id} className="space-y-2.5 py-4 first:pt-1 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-semibold ${labelColor}`}>{priorityText}</span>
                      <span className="text-[var(--ss-text-muted)]" aria-hidden="true">·</span>
                      <span className="text-[var(--ss-text-muted)]">
                        {alert.category === 'revision' ? 'Revision reminder' : 'Weekly goal check'}
                      </span>
                    </div>
                    <p className="break-words text-sm font-medium leading-snug text-[var(--ss-text-primary)]">
                      {alert.message}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate(alert.actionTarget, alert.actionSubject)}
                      className="ss-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap"
                    >
                      {alert.actionLabel}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="mt-5 border-t border-[var(--ss-border)] pt-3.5 text-[11px] text-[var(--ss-text-muted)]">
            Rule-based insights calculated directly from your local study dates and weekly goal.
          </p>
        </section>
      </div>
    </div>
  );
}
