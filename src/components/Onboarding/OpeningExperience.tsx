import { useState } from 'react';
import { ArrowRight, BarChart3, Clock, Flame, ShieldCheck, Sparkles } from 'lucide-react';
import { DailyActivityPoint, SubjectStats, WeeklyGoalSummary } from '../../types/study';
import { StudyStreakSummary } from '../../utils/analytics';
import {
  formatGoalHours,
  formatMinutesToHoursMins,
  formatShortMonthDay,
} from '../../utils/dateUtils';
import { StudySprintLogo } from '../UI/StudySprintLogo';

interface OpeningExperienceProps {
  goalSummary: WeeklyGoalSummary;
  dailyActivity: DailyActivityPoint[];
  weeklySubjectStats: SubjectStats[];
  studyStreak: StudyStreakSummary;
  entryCount: number;
  activeReminderCount: number;
  onEnterWorkspace: () => void;
  onExploreFreshOrSample: () => void;
}

export function OpeningExperience({
  goalSummary,
  dailyActivity,
  weeklySubjectStats,
  studyStreak,
  entryCount,
  activeReminderCount,
  onEnterWorkspace,
  onExploreFreshOrSample,
}: OpeningExperienceProps) {
  const [exiting, setExiting] = useState(false);

  const handleEnter = (callback: () => void) => {
    setExiting(true);
    window.setTimeout(() => {
      callback();
    }, 220);
  };

  const maxDayMinutes = Math.max(...dailyActivity.map((d) => d.totalMinutes), 60);
  const windowLabel = `${formatShortMonthDay(goalSummary.windowStart)} – ${formatShortMonthDay(goalSummary.windowEnd)}`;
  const activeDays = dailyActivity.filter((d) => d.totalMinutes > 0).length;

  return (
    <div
      className={`relative min-h-screen w-full overflow-hidden bg-[#060916] text-[#F8FAFC] transition-all duration-200 ${
        exiting ? 'scale-[1.01] opacity-0' : 'opacity-100'
      }`}
    >
      {/* Layered Midnight-Purple, Electric Violet & Cyan atmospheric light fields */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 62% 52% at 14% 10%, rgba(124, 58, 237, 0.34), transparent 64%), radial-gradient(ellipse 48% 44% at 88% 16%, rgba(6, 182, 212, 0.22), transparent 62%), radial-gradient(ellipse 54% 46% at 68% 96%, rgba(79, 70, 229, 0.20), transparent 66%)',
        }}
      />
      <div className="ss-grain" aria-hidden="true" />

      {/* Top minimal chrome */}
      <header className="relative z-10 mx-auto flex w-full max-w-[1240px] items-center justify-between px-5 pt-6 sm:px-8 sm:pt-8">
        <div className="flex items-center gap-3">
          <StudySprintLogo size={38} />
          <span className="font-editorial text-xl font-semibold tracking-tight text-white">
            StudySprint
          </span>
        </div>

        <button
          type="button"
          onClick={() => handleEnter(onEnterWorkspace)}
          className="min-h-[40px] rounded-xl border border-violet-300/20 bg-white/[0.06] px-4 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-cyan-300/35 hover:bg-white/[0.11] hover:text-white whitespace-nowrap"
        >
          Skip intro
        </button>
      </header>

      {/* Main Asymmetric Split Hero */}
      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-96px)] w-full max-w-[1240px] grid-cols-1 items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-12">
        {/* Left: Editorial Manifesto & Primary CTA */}
        <div className="space-y-7 lg:col-span-6">
          <div className="ss-animate-stagger-1 space-y-4">
            <p className="font-mono text-xs tracking-wide text-[#22D3EE]">
              Browser-local study intelligence · No account required
            </p>
            <h1 className="font-editorial text-4xl font-semibold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.75rem]">
              Make every hour count.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#B6C5DC] sm:text-lg">
              Record study sessions in seconds, build your daily revision streak, measure rolling seven-day focus against your goal, and spot neglected subjects early.
            </p>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="ss-animate-stagger-2 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => handleEnter(onEnterWorkspace)}
              className="ss-btn-primary inline-flex min-h-[50px] items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold whitespace-nowrap"
            >
              <span>Enter your workspace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleEnter(onExploreFreshOrSample)}
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-violet-300/20 bg-white/[0.06] px-5 py-3 text-sm font-medium text-[#E2E8F0] backdrop-blur-md transition-all duration-150 hover:border-cyan-300/35 hover:bg-white/[0.11] hover:text-white whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
              <span>{entryCount > 0 ? 'Start with a clean slate' : 'Explore with sample data'}</span>
            </button>
          </div>

          {/* Honest capability summary */}
          <div className="ss-animate-stagger-3 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 text-xs text-[#A5B4D4] sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#A78BFA]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-white">Rolling 7-day math</p>
                <p className="mt-0.5 leading-relaxed">Today plus the six prior local calendar days.</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-white">Streaks &amp; reminders</p>
                <p className="mt-0.5 leading-relaxed">Live daily streak plus 3-day revision alerts.</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
              <div>
                <p className="font-semibold text-white">Private in-browser</p>
                <p className="mt-0.5 leading-relaxed">Saved in browser localStorage. Fictional demo data.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Refined Frosted-Glass Live Preview of Weekly Study Progress + Streak */}
        <div className="ss-animate-stagger-4 lg:col-span-6">
          <div className="relative rounded-[26px] border border-violet-400/25 bg-[#0F142E]/78 p-6 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.82),0_0_46px_-22px_rgba(124,58,237,0.45)] backdrop-blur-xl sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <p className="font-mono text-xs text-[#A5B4D4]">
                  Live workspace preview · {windowLabel}
                </p>
                <p className="mt-2 font-mono text-4xl font-semibold tabular-nums tracking-tight text-white sm:text-5xl">
                  {formatMinutesToHoursMins(goalSummary.completedMinutes)}
                </p>
                <p className="mt-1 text-xs text-[#A5B4D4] tabular-nums">
                  {goalSummary.status === 'unset'
                    ? 'Set a weekly target inside your workspace'
                    : `${goalSummary.percentage}% of ${formatGoalHours(goalSummary.targetHours)} weekly goal · ${activeDays}/7 active days`}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <StudySprintLogo size={46} className="hidden sm:block" />
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-[#22D3EE]">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  {studyStreak.currentStreakDays}{' '}
                  {studyStreak.currentStreakDays === 1 ? 'day' : 'days'} streak
                </span>
              </div>
            </div>

            {/* Live 7-day bar silhouette */}
            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between text-xs text-[#A5B4D4]">
                <span>7-day study rhythm</span>
                <span className="font-mono tabular-nums text-[#A78BFA]">
                  {activeReminderCount} active {activeReminderCount === 1 ? 'reminder' : 'reminders'}
                </span>
              </div>

              <div
                className="grid h-36 grid-cols-7 items-end gap-2.5 rounded-2xl border border-violet-300/15 bg-[#060916]/70 px-3.5 pb-3 pt-5"
                aria-label="Preview of seven-day daily study activity"
              >
                {dailyActivity.map((day) => {
                  const pct =
                    day.totalMinutes > 0
                      ? Math.max(14, Math.round((day.totalMinutes / maxDayMinutes) * 100))
                      : 6;
                  return (
                    <div key={day.date} className="flex h-full flex-col items-center justify-end gap-2">
                      <div className="flex w-full flex-1 items-end justify-center">
                        <div
                          className="w-full max-w-[26px] rounded-t-md transition-all duration-500"
                          style={{
                            height: `${pct}%`,
                            background:
                              day.totalMinutes === 0
                                ? 'rgba(167, 139, 250, 0.16)'
                                : day.isToday
                                  ? 'linear-gradient(180deg, #22D3EE 0%, #7C3AED 100%)'
                                  : 'linear-gradient(180deg, #A78BFA 0%, #4F46E5 100%)',
                          }}
                        />
                      </div>
                      <span
                        className={`font-mono text-[10px] ${
                          day.isToday ? 'font-semibold text-[#22D3EE]' : 'text-[#94A3B8]'
                        }`}
                      >
                        {day.isToday ? 'Now' : day.shortLabel.slice(0, 2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top subjects preview */}
            <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between text-xs text-[#A5B4D4]">
                <span>Active subjects this week</span>
                <span className="font-mono tabular-nums text-white">
                  {weeklySubjectStats.length}{' '}
                  {weeklySubjectStats.length === 1 ? 'subject' : 'subjects'}
                </span>
              </div>

              {weeklySubjectStats.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">
                  Enter your workspace to log your first study session or explore fictional sample records.
                </p>
              ) : (
                <div className="space-y-2">
                  {weeklySubjectStats.slice(0, 3).map((sub, idx) => (
                    <div key={sub.subject} className="flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-medium text-[#E2E8F0]">{sub.subject}</span>
                      <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                        <span className="text-[#94A3B8]">
                          {formatMinutesToHoursMins(sub.totalMinutes)}
                        </span>
                        <span
                          className="w-10 text-right font-semibold"
                          style={{
                            color: idx === 0 ? '#22D3EE' : idx === 1 ? '#A78BFA' : '#34D399',
                          }}
                        >
                          {sub.percentage}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <p className="mt-3 text-center text-[11px] text-[#8292B8]">
            Demo application — fictional study data shown for preview. Stored strictly in your browser.
          </p>
        </div>
      </main>
    </div>
  );
}
