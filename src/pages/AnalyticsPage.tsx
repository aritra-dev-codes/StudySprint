import { useState } from 'react';
import { BarChart3, Plus } from 'lucide-react';
import {
  DailyActivityPoint,
  NavSection,
  StudyEntry,
  SubjectStats,
  WeeklyGoalSummary,
} from '../types/study';
import { calculateTotalMinutes } from '../utils/analytics';
import {
  formatGoalHours,
  formatHoursDecimal,
  formatMinutesToHoursMins,
  formatShortMonthDay,
} from '../utils/dateUtils';
import { ConfidenceChart } from '../components/Charts/ConfidenceChart';
import { DailyActivityChart } from '../components/Charts/DailyActivityChart';
import { GoalProgressRing } from '../components/Charts/GoalProgressRing';
import { SubjectBarChart } from '../components/Charts/SubjectBarChart';
import { EmptyState } from '../components/UI/EmptyState';

interface AnalyticsPageProps {
  entries: StudyEntry[];
  weeklyEntries: StudyEntry[];
  weeklyMinutes: number;
  weeklySubjectStats: SubjectStats[];
  allTimeSubjectStats: SubjectStats[];
  dailyActivity: DailyActivityPoint[];
  goalSummary: WeeklyGoalSummary;
  onNavigate: (section: NavSection) => void;
}

export function AnalyticsPage({
  entries,
  weeklyEntries,
  weeklyMinutes,
  weeklySubjectStats,
  allTimeSubjectStats,
  dailyActivity,
  goalSummary,
  onNavigate,
}: AnalyticsPageProps) {
  const [subjectScope, setSubjectScope] = useState<'week' | 'all'>('week');

  const activeSubjectStats = subjectScope === 'week' ? weeklySubjectStats : allTimeSubjectStats;
  const scopeLabel = subjectScope === 'week' ? 'Last 7 days' : 'All recorded sessions';
  const windowLabel = `${formatShortMonthDay(goalSummary.windowStart)} – ${formatShortMonthDay(goalSummary.windowEnd)}`;
  const allTimeMinutes = calculateTotalMinutes(entries);
  const activeDaysCount = dailyActivity.filter((day) => day.totalMinutes > 0).length;

  return (
    <div className="ss-animate-page space-y-6">
      {/* Editorial Header & Scope Switcher */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[var(--ss-cobalt)]">
            Performance observatory · {windowLabel}
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold tracking-tight text-[var(--ss-text-primary)] sm:text-[2.1rem]">
            Study analytics
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--ss-text-secondary)]">
            Visual breakdown of your recorded study time, daily rhythm, subject confidence, and rolling weekly target.
          </p>
        </div>

        <div
          className="inline-flex self-start rounded-xl border border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] p-1 sm:self-auto"
          role="group"
          aria-label="Subject breakdown time window"
        >
          <button
            type="button"
            onClick={() => setSubjectScope('week')}
            aria-pressed={subjectScope === 'week'}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
              subjectScope === 'week'
                ? 'bg-[var(--ss-cobalt)] text-white shadow-sm'
                : 'text-[var(--ss-text-secondary)] hover:text-[var(--ss-text-primary)]'
            }`}
          >
            Last 7 days
          </button>
          <button
            type="button"
            onClick={() => setSubjectScope('all')}
            aria-pressed={subjectScope === 'all'}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
              subjectScope === 'all'
                ? 'bg-[var(--ss-cobalt)] text-white shadow-sm'
                : 'text-[var(--ss-text-secondary)] hover:text-[var(--ss-text-primary)]'
            }`}
          >
            All time
          </button>
        </div>
      </section>

      {/* Deep Ink Key Metric Band */}
      <section className="ss-ink-panel p-6 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Recorded study metrics</h2>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#9EB0CF]">
            {activeDaysCount} / 7 active days this week
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 sm:divide-x sm:divide-white/10">
          <div className="sm:pr-6">
            <p className="text-xs text-[#9EB0CF]">Rolling 7-day sessions</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white sm:text-4xl">
              {weeklyEntries.length}
            </p>
            <p className="mt-1.5 font-mono text-xs tabular-nums text-[#A3E635]">
              {formatMinutesToHoursMins(weeklyMinutes)} ({formatHoursDecimal(weeklyMinutes)})
            </p>
          </div>

          <div className="sm:px-6">
            <p className="text-xs text-[#9EB0CF]">All-time sessions</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white sm:text-4xl">
              {entries.length}
            </p>
            <p className="mt-1.5 text-xs tabular-nums text-[#9EB0CF]">
              {formatMinutesToHoursMins(allTimeMinutes)} across {allTimeSubjectStats.length}{' '}
              {allTimeSubjectStats.length === 1 ? 'subject' : 'subjects'}
            </p>
          </div>

          <div className="sm:pl-6">
            <p className="text-xs text-[#9EB0CF]">Average session length (7 days)</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white sm:text-4xl">
              {weeklyEntries.length > 0
                ? formatMinutesToHoursMins(Math.round(weeklyMinutes / weeklyEntries.length))
                : '—'}
            </p>
            <p className="mt-1.5 text-xs text-[#9EB0CF]">
              {weeklyEntries.length > 0
                ? 'Calculated from rolling 7-day entries'
                : 'No sessions logged this week'}
            </p>
          </div>
        </div>
      </section>

      {/* Asymmetric Primary Charts: Daily Activity (8 cols) + Target Completion (4 cols) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="ss-card p-6 xl:col-span-8">
          <div className="mb-4 border-b border-[var(--ss-border)] pb-3.5">
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              Daily study activity
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ss-text-secondary)]">
              Rolling 7-day window ({windowLabel}, local browser dates)
            </p>
          </div>
          <DailyActivityChart
            data={dailyActivity}
            emptyAction={
              <button
                type="button"
                onClick={() => onNavigate('sessions')}
                className="ss-btn-primary inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add study session
              </button>
            }
          />
        </section>

        <section className="ss-glass flex flex-col justify-between p-6 xl:col-span-4">
          <div className="border-b border-[var(--ss-border)] pb-3.5">
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              Weekly target completion
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ss-text-secondary)]">
              Rolling 7-day window ({windowLabel})
            </p>
          </div>

          <div className="my-5 flex justify-center">
            <GoalProgressRing summary={goalSummary} size={156} />
          </div>

          <div className="space-y-2 border-t border-[var(--ss-border)] pt-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--ss-text-secondary)]">Target</span>
              <span className="font-mono font-medium tabular-nums text-[var(--ss-text-primary)]">
                {goalSummary.status === 'unset' ? 'Not set' : formatGoalHours(goalSummary.targetHours)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--ss-text-secondary)]">Completed</span>
              <span className="font-mono font-medium tabular-nums text-[var(--ss-text-primary)]">
                {formatMinutesToHoursMins(goalSummary.completedMinutes)} (
                {formatHoursDecimal(goalSummary.completedMinutes)})
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Study Time by Subject & Average Confidence by Subject */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="ss-card p-6">
          <div className="mb-5 border-b border-[var(--ss-border)] pb-3.5">
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              Study time by subject
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ss-text-secondary)]">{scopeLabel}</p>
          </div>
          <SubjectBarChart
            stats={activeSubjectStats}
            periodLabel={scopeLabel}
            emptyAction={
              <button
                type="button"
                onClick={() => onNavigate('sessions')}
                className="ss-btn-primary inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add study session
              </button>
            }
          />
        </section>

        <section className="ss-card p-6">
          <div className="mb-5 border-b border-[var(--ss-border)] pb-3.5">
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              Average confidence by subject
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ss-text-secondary)]">
              {scopeLabel} · Ordered from lowest to highest confidence
            </p>
          </div>
          <ConfidenceChart stats={activeSubjectStats} periodLabel={scopeLabel} />
        </section>
      </div>

      {/* Editorial Subject Summary Ledger (desktop table + mobile list) */}
      <section className="ss-card p-6">
        <div className="mb-4 border-b border-[var(--ss-border)] pb-3.5">
          <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
            Subject summary
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ss-text-secondary)]">
            {scopeLabel} · Session count, total study duration, share, and average confidence
          </p>
        </div>

        {activeSubjectStats.length === 0 ? (
          <EmptyState
            compact
            title="No subject data to tabulate"
            description="Once you log sessions in this period, your subject-by-subject totals will appear here."
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--ss-border)] text-xs font-medium text-[var(--ss-text-muted)]">
                    <th className="pb-3 pr-4 font-medium">Subject</th>
                    <th className="pb-3 pr-4 text-right font-medium">Sessions</th>
                    <th className="pb-3 pr-4 text-right font-medium">Total time</th>
                    <th className="pb-3 pr-4 text-right font-medium">Share</th>
                    <th className="pb-3 text-right font-medium">Avg confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ss-border)]">
                  {activeSubjectStats.map((row) => (
                    <tr
                      key={row.subject}
                      className="transition-colors hover:bg-[var(--ss-bg-elevated)]/65"
                    >
                      <td className="py-3.5 pr-4 font-medium text-[var(--ss-text-primary)]">
                        {row.subject}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono text-xs tabular-nums text-[var(--ss-text-secondary)]">
                        {row.sessionCount}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono text-xs font-semibold tabular-nums text-[var(--ss-text-primary)]">
                        {formatMinutesToHoursMins(row.totalMinutes)} ({row.totalMinutes}m)
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono text-xs tabular-nums text-[var(--ss-text-secondary)]">
                        {row.percentage}%
                      </td>
                      <td className="py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-[var(--ss-cobalt)]">
                        {row.averageConfidence.toFixed(1)} / 5.0
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-[var(--ss-border)] md:hidden">
              {activeSubjectStats.map((row) => (
                <li key={row.subject} className="space-y-1.5 py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--ss-text-primary)]">
                      {row.subject}
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ss-text-primary)]">
                      {formatMinutesToHoursMins(row.totalMinutes)} ({row.percentage}%)
                    </span>
                  </div>
                  <p className="font-mono text-xs tabular-nums text-[var(--ss-text-muted)]">
                    {row.sessionCount} {row.sessionCount === 1 ? 'session' : 'sessions'} · Avg confidence{' '}
                    {row.averageConfidence.toFixed(1)} / 5.0
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
