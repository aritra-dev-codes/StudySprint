import { FormEvent, useEffect, useState } from 'react';
import { Check, Plus, Target } from 'lucide-react';
import {
  DailyActivityPoint,
  NavSection,
  SubjectStats,
  WeeklyGoalSummary,
} from '../types/study';
import {
  formatDisplayDate,
  formatGoalHours,
  formatHoursDecimal,
  formatMinutesToHoursMins,
  formatShortMonthDay,
} from '../utils/dateUtils';
import { StudyStreakSummary } from '../utils/analytics';
import { DailyActivityChart } from '../components/Charts/DailyActivityChart';
import { GoalProgressRing } from '../components/Charts/GoalProgressRing';
import { SubjectBarChart } from '../components/Charts/SubjectBarChart';
import { RevisionStreakCard } from '../components/Streak/RevisionStreakCard';

interface GoalsPageProps {
  weeklyGoalHours: number;
  goalSummary: WeeklyGoalSummary;
  weeklySubjectStats: SubjectStats[];
  dailyActivity: DailyActivityPoint[];
  studyStreak: StudyStreakSummary;
  onUpdateGoal: (rawHours: string | number) => { ok: boolean; error?: string; hours?: number };
  onClearGoal: () => void;
  onNavigate: (section: NavSection) => void;
}

const GOAL_PRESETS = [5, 10, 15, 20];

export function GoalsPage({
  weeklyGoalHours,
  goalSummary,
  weeklySubjectStats,
  dailyActivity,
  studyStreak,
  onUpdateGoal,
  onClearGoal,
  onNavigate,
}: GoalsPageProps) {
  const [goalInput, setGoalInput] = useState<string>(
    weeklyGoalHours > 0 ? String(weeklyGoalHours) : '',
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setGoalInput(weeklyGoalHours > 0 ? String(weeklyGoalHours) : '');
  }, [weeklyGoalHours]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onUpdateGoal(goalInput);
    if (!result.ok) {
      setError(result.error ?? 'Please enter a valid positive number of hours.');
      return;
    }
    setError(null);
  };

  const windowLabel = `${formatShortMonthDay(goalSummary.windowStart)} – ${formatShortMonthDay(goalSummary.windowEnd)}`;
  const dailyAverageMinutes = Math.round(goalSummary.completedMinutes / 7);
  const isGoalMet = goalSummary.status === 'achieved' || goalSummary.status === 'exceeded';

  return (
    <div className="ss-animate-page space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[var(--ss-cobalt)]">
            Rolling 7-day target · {windowLabel}
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold tracking-tight text-[var(--ss-text-primary)] sm:text-[2.1rem]">
            Weekly study goals
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--ss-text-secondary)]">
            Track your study target over today and the six preceding local calendar days (
            {formatDisplayDate(goalSummary.windowStart)} through{' '}
            {formatDisplayDate(goalSummary.windowEnd)}).
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('sessions')}
          className="ss-btn-primary inline-flex min-h-[42px] items-center justify-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Log study time
        </button>
      </section>

      {/* Split Studio: Deep Ink Goal Pace Observatory (7 cols) + Frosted Target Editor (5 cols) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="ss-ink-panel p-6 sm:p-7 xl:col-span-7">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-white">
                Rolling 7-day progress
              </h2>
              <p className="mt-0.5 text-xs text-[#9EB0CF]">
                Today and the six calendar days before today ({windowLabel})
              </p>
            </div>
            <span
              className={`font-mono text-xs font-semibold ${
                isGoalMet
                  ? 'text-[#34D399]'
                  : goalSummary.status === 'unset'
                    ? 'text-[#A78BFA]'
                    : 'text-[#22D3EE]'
              }`}
            >
              {goalSummary.status === 'unset'
                ? 'Target not set'
                : goalSummary.status === 'exceeded'
                  ? 'Target exceeded'
                  : goalSummary.status === 'achieved'
                    ? 'Target achieved'
                    : 'In progress'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-7 sm:flex-row">
            <GoalProgressRing summary={goalSummary} size={160} tone="ink" />

            <div className="w-full flex-1 space-y-5">
              {goalSummary.status === 'unset' ? (
                <p className="text-sm leading-relaxed text-[#B6C5DC]">
                  Set a weekly hour target on the right to see your remaining hours, completion percentage, and pace alerts.
                </p>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="text-[#A5B4D4]">Completion progress</span>
                      <span className="font-mono font-semibold tabular-nums text-white">
                        {goalSummary.percentage}%
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`Weekly study goal completion: ${goalSummary.percentage}%`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={goalSummary.barPercentage}
                      className="h-2.5 w-full overflow-hidden rounded-full bg-white/10"
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${goalSummary.barPercentage}%`,
                          background: isGoalMet
                            ? 'linear-gradient(90deg, #10B981 0%, #22D3EE 100%)'
                            : 'linear-gradient(90deg, #8B5CF6 0%, #22D3EE 100%)',
                        }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div>
                      <p className="text-xs text-[#A5B4D4]">Weekly target</p>
                      <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
                        {formatGoalHours(goalSummary.targetHours)}{' '}
                        <span className="font-normal text-[#A5B4D4]">
                          ({goalSummary.targetMinutes}m)
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A5B4D4]">Completed</p>
                      <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
                        {formatMinutesToHoursMins(goalSummary.completedMinutes)}{' '}
                        <span className="font-normal text-[#A5B4D4]">
                          ({formatHoursDecimal(goalSummary.completedMinutes)})
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A5B4D4]">
                        {goalSummary.status === 'exceeded' ? 'Ahead of target' : 'Remaining'}
                      </p>
                      <p
                        className={`mt-1 font-mono text-sm font-semibold tabular-nums ${
                          goalSummary.status === 'exceeded' ? 'text-[#34D399]' : 'text-white'
                        }`}
                      >
                        {goalSummary.status === 'exceeded'
                          ? `+${formatMinutesToHoursMins(goalSummary.exceededMinutes)}`
                          : formatMinutesToHoursMins(goalSummary.remainingMinutes)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A5B4D4]">7-day daily average</p>
                      <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-white">
                        {formatMinutesToHoursMins(dailyAverageMinutes)} / day
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Frosted Glass Weekly Target Editor (5 cols) */}
        <section className="ss-glass p-6 sm:p-7 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between border-b border-[var(--ss-border)] pb-3.5">
            <div>
              <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                Set weekly target
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ss-text-secondary)]">
                Stored locally in your browser
              </p>
            </div>
            <Target className="h-4 w-4 text-[var(--ss-cobalt)]" aria-hidden="true" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="weekly-goal-input"
                className="block text-sm font-medium text-[var(--ss-text-primary)]"
              >
                Target hours per rolling 7 days
              </label>
              <input
                id="weekly-goal-input"
                type="text"
                inputMode="decimal"
                placeholder="e.g. 10"
                value={goalInput}
                onChange={(e) => {
                  setGoalInput(e.target.value);
                  setError(null);
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'weekly-goal-error' : 'weekly-goal-hint'}
                className={`ss-input min-h-[44px] w-full px-3.5 py-2.5 font-mono text-sm tabular-nums ${
                  error ? 'ss-input-error' : ''
                }`}
              />
              {error ? (
                <p
                  id="weekly-goal-error"
                  role="alert"
                  className="text-xs font-medium text-[var(--ss-danger)]"
                >
                  {error}
                </p>
              ) : (
                <p id="weekly-goal-hint" className="text-xs text-[var(--ss-text-muted)]">
                  Enter a positive number of hours (for example, 10 or 12.5). Converted internally into minutes for accuracy.
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Quick weekly goal presets">
              {GOAL_PRESETS.map((preset) => {
                const isSelected = goalInput === String(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setGoalInput(String(preset));
                      setError(null);
                    }}
                    className={`min-h-[36px] rounded-lg border px-3 py-1.5 font-mono text-xs font-medium tabular-nums transition-all ${
                      isSelected
                        ? 'border-[var(--ss-cobalt)] bg-[var(--ss-cobalt)] text-white shadow-sm'
                        : 'border-[var(--ss-border)] bg-[var(--ss-bg-surface)] text-[var(--ss-text-secondary)] hover:border-[var(--ss-border-strong)] hover:text-[var(--ss-text-primary)]'
                    }`}
                  >
                    {preset}h / wk
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="submit"
                className="ss-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Save goal
              </button>
              {weeklyGoalHours > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClearGoal();
                    setGoalInput('');
                    setError(null);
                  }}
                  className="ss-btn-secondary min-h-[44px] px-3.5 py-2 text-xs font-medium whitespace-nowrap"
                >
                  Clear target
                </button>
              )}
            </div>
          </form>
        </section>
      </div>

      {/* Revision Streak alongside Weekly Goal */}
      <RevisionStreakCard
        streak={studyStreak}
        onLogSession={() => onNavigate('sessions')}
        compact
      />

      {/* Supporting Weekly Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="ss-card p-6">
          <div className="mb-4 border-b border-[var(--ss-border)] pb-3.5">
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              Weekly activity chart
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ss-text-secondary)]">
              Daily minutes logged ({windowLabel})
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
                Log study time
              </button>
            }
          />
        </section>

        <section className="ss-card p-6">
          <div className="mb-4 border-b border-[var(--ss-border)] pb-3.5">
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              Subject-wise distribution
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ss-text-secondary)]">
              Contributions toward this week&apos;s target ({windowLabel})
            </p>
          </div>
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
                Log study time
              </button>
            }
          />
        </section>
      </div>
    </div>
  );
}
