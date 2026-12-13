import { useState } from 'react';
import { CalendarDays, Flame, Plus, Trophy } from 'lucide-react';
import { StudyStreakSummary } from '../../utils/analytics';
import { formatMinutesToHoursMins } from '../../utils/dateUtils';

interface RevisionStreakCardProps {
  streak: StudyStreakSummary;
  onLogSession: () => void;
  compact?: boolean;
}

export function RevisionStreakCard({
  streak,
  onLogSession,
  compact = false,
}: RevisionStreakCardProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const inspectedDay =
    selectedIndex !== null ? streak.recentCalendar[selectedIndex] ?? null : null;

  const isActive = streak.currentStreakDays > 0;
  const isAtRisk = isActive && !streak.studiedToday;

  return (
    <section
      aria-label="Revision streak tracker"
      className={`ss-glass relative overflow-hidden ${
        isActive ? 'ss-glow-streak' : ''
      } ${compact ? 'p-5' : 'p-6'}`}
    >
      {/* Subtle selective top ambient accent line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background: isActive
            ? 'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.75) 35%, rgba(34, 211, 238, 0.85) 65%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, var(--ss-border-strong) 50%, transparent 100%)',
        }}
      />

      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Flame emblem + Current Streak + Longest Streak + Motivation */}
        <div className="flex items-start gap-4">
          <div
            className={`relative flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border transition-all ${
              isActive
                ? 'border-[var(--ss-cobalt)]/45 bg-gradient-to-br from-[#7C3AED]/25 via-[#8B5CF6]/15 to-[#06B6D4]/25 text-[#22D3EE] shadow-[0_0_24px_-6px_rgba(139,92,246,0.55)]'
                : 'border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] text-[var(--ss-text-muted)]'
            }`}
            aria-hidden="true"
          >
            <Flame
              className={`h-6 w-6 ${
                isActive
                  ? isAtRisk
                    ? 'text-[#FBBF24]'
                    : 'text-[#22D3EE]'
                  : 'text-[var(--ss-text-muted)]'
              }`}
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                Revision streak
              </h2>
              <span
                className={`font-mono text-xs font-semibold ${
                  !isActive
                    ? 'text-[var(--ss-text-muted)]'
                    : isAtRisk
                      ? 'text-[var(--ss-warning)]'
                      : 'text-[var(--ss-cyan)]'
                }`}
              >
                {!isActive
                  ? 'Ready to start'
                  : isAtRisk
                    ? 'Active through yesterday'
                    : 'Logged today'}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <p className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-[var(--ss-text-primary)] sm:text-4xl">
                {streak.currentStreakDays}{' '}
                <span className="text-sm font-medium text-[var(--ss-text-secondary)]">
                  {streak.currentStreakDays === 1 ? 'day' : 'days'}
                </span>
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ss-text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Trophy className="h-3.5 w-3.5 text-[var(--ss-cobalt)]" aria-hidden="true" />
                  Best:{' '}
                  <strong className="font-semibold text-[var(--ss-text-primary)]">
                    {streak.longestStreakDays} {streak.longestStreakDays === 1 ? 'day' : 'days'}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <CalendarDays className="h-3.5 w-3.5 text-[var(--ss-cyan)]" aria-hidden="true" />
                  Total active:{' '}
                  <strong className="font-semibold text-[var(--ss-text-primary)]">
                    {streak.totalActiveDays}
                  </strong>
                </span>
              </div>
            </div>

            <p className="max-w-xl text-xs leading-relaxed text-[var(--ss-text-secondary)]">
              {streak.motivationalMessage}
            </p>
          </div>
        </div>

        {/* Right: 14-day compact local activity calendar + CTA */}
        <div className="flex flex-col gap-3 lg:items-end">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-[11px] text-[var(--ss-text-muted)]">
              <span className="font-medium">Last 14 local days</span>
              <span aria-live="polite" className="font-mono tabular-nums text-[var(--ss-text-secondary)]">
                {inspectedDay
                  ? `${inspectedDay.isToday ? 'Today' : inspectedDay.dateLabel} · ${
                      inspectedDay.active
                        ? `${formatMinutesToHoursMins(inspectedDay.totalMinutes)} (${inspectedDay.sessionCount})`
                        : 'Rest day'
                    }`
                  : 'Tap or hover a day'}
              </span>
            </div>

            <div
              className="grid grid-cols-7 gap-1.5 sm:grid-cols-14"
              role="list"
              aria-label="Last 14 calendar days study activity"
            >
              {streak.recentCalendar.map((day, index) => {
                const isInspected = selectedIndex === index;
                return (
                  <button
                    key={day.date}
                    type="button"
                    role="listitem"
                    onMouseEnter={() => setSelectedIndex(index)}
                    onMouseLeave={() => setSelectedIndex(null)}
                    onFocus={() => setSelectedIndex(index)}
                    onBlur={() => setSelectedIndex(null)}
                    onClick={() => setSelectedIndex(isInspected ? null : index)}
                    aria-label={`${day.isToday ? 'Today' : day.shortWeekday} ${day.dateLabel}: ${
                      day.active
                        ? `${formatMinutesToHoursMins(day.totalMinutes)}, ${day.sessionCount} ${
                            day.sessionCount === 1 ? 'session' : 'sessions'
                          }`
                        : 'No study sessions recorded'
                    }`}
                    className={`flex h-9 w-full min-w-[32px] flex-col items-center justify-center rounded-lg border font-mono text-[10px] tabular-nums transition-all duration-150 ${
                      day.active
                        ? 'border-[var(--ss-cyan)]/45 bg-gradient-to-b from-[#8B5CF6]/85 to-[#06B6D4]/85 font-semibold text-white shadow-[0_4px_14px_-4px_rgba(34,211,238,0.45)]'
                        : 'border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] text-[var(--ss-text-muted)] hover:border-[var(--ss-border-strong)]'
                    } ${day.isToday ? 'ring-2 ring-[var(--ss-cyan)] ring-offset-1 ring-offset-[var(--ss-bg-surface)]' : ''} ${
                      isInspected ? 'scale-105' : ''
                    }`}
                  >
                    <span>{day.dayNumber}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {!streak.studiedToday && (
            <button
              type="button"
              onClick={onLogSession}
              className="ss-btn-primary inline-flex min-h-[38px] items-center justify-center gap-1.5 self-start px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap lg:self-end"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Log today&apos;s session
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
