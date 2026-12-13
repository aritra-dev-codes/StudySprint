import { ArrowRight, BellRing, CalendarClock, Plus } from 'lucide-react';
import { ExamCountdownView } from '../../types/study';
import { formatDisplayDate, formatShortMonthDay } from '../../utils/dateUtils';

interface ExamCountdownCardProps {
  nearestExam: ExamCountdownView | null;
  upcomingCountdowns: ExamCountdownView[];
  passedCount: number;
  onOpenExams: () => void;
}

export function ExamCountdownCard({
  nearestExam,
  upcomingCountdowns,
  passedCount,
  onOpenExams,
}: ExamCountdownCardProps) {
  const nextExams = upcomingCountdowns.slice(1, 3);
  const isUrgent =
    nearestExam !== null && (nearestExam.status === 'today' || nearestExam.status === 'reminder');

  return (
    <section
      aria-label="Exam countdown overview"
      className={`ss-glass relative overflow-hidden p-5 sm:p-6 ${
        isUrgent ? 'ss-glow-goal' : ''
      }`}
    >
      {/* Top hairline glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{
          background: isUrgent
            ? 'linear-gradient(90deg, transparent 0%, rgba(34, 211, 238, 0.85) 35%, rgba(139, 92, 246, 0.8) 65%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, var(--ss-border-strong) 50%, transparent 100%)',
        }}
      />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
              isUrgent
                ? 'border-[var(--ss-cyan)]/45 bg-gradient-to-br from-[#06B6D4]/25 via-[#8B5CF6]/15 to-[#7C3AED]/25 text-[var(--ss-cyan)] shadow-[0_0_24px_-6px_rgba(34,211,238,0.5)]'
                : 'border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] text-[var(--ss-cobalt)]'
            }`}
          >
            <CalendarClock className="h-5 w-5" />
          </div>
          <div>
            <p className="ss-kicker text-[var(--ss-text-muted)]">Exam countdown</p>
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              {nearestExam ? 'Nearest upcoming exam' : 'No upcoming exams'}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenExams}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ss-text-primary)] transition hover:border-[var(--ss-cobalt)]/50 hover:text-[var(--ss-cyan)]"
        >
          {nearestExam ? 'Manage exams' : 'Add exam'}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {nearestExam ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center">
          {/* Primary Nearest Exam Spotlight */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--ss-border)] bg-[var(--ss-bg-elevated)]/85 p-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--ss-cyan)]">
                  {nearestExam.exam.subject}
                </span>
                <span aria-hidden="true" className="text-[var(--ss-text-muted)]">
                  ·
                </span>
                <span className="font-mono text-[var(--ss-text-secondary)]">
                  {formatDisplayDate(nearestExam.exam.date)}
                </span>
              </div>

              <p className="truncate font-editorial text-xl font-semibold text-[var(--ss-text-primary)]">
                {nearestExam.exam.name}
              </p>

              <p className="flex items-center gap-1.5 text-xs text-[var(--ss-text-secondary)]">
                {isUrgent && (
                  <BellRing
                    className="h-3.5 w-3.5 shrink-0 text-[var(--ss-cyan)]"
                    aria-hidden="true"
                  />
                )}
                <span>{nearestExam.urgencyMessage}</span>
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end justify-center rounded-xl border border-[var(--ss-border-strong)] bg-[var(--ss-bg-surface)] px-4 py-3 text-right">
              <span
                className={`font-mono text-3xl font-semibold leading-none tabular-nums ${
                  nearestExam.status === 'today'
                    ? 'text-[var(--ss-cyan)]'
                    : nearestExam.status === 'reminder'
                      ? 'text-[var(--ss-warning)]'
                      : 'text-[var(--ss-text-primary)]'
                }`}
              >
                {nearestExam.daysRemaining === 0 ? 'TODAY' : nearestExam.daysRemaining}
              </span>
              <span className="mt-1 font-mono text-[11px] font-medium text-[var(--ss-text-muted)]">
                {nearestExam.daysRemaining === 0
                  ? 'Exam day'
                  : nearestExam.daysRemaining === 1
                    ? 'day left'
                    : 'days left'}
              </span>
            </div>
          </div>

          {/* Secondary Chronological Upcoming Queue */}
          <div className="space-y-2.5">
            {nextExams.length > 0 ? (
              <>
                <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--ss-text-muted)]">
                  Next on your schedule
                </p>
                <ul className="space-y-2">
                  {nextExams.map((item) => (
                    <li
                      key={item.exam.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--ss-border)] bg-[var(--ss-bg-surface)]/65 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--ss-text-primary)]">
                          {item.exam.name}
                        </p>
                        <p className="text-xs text-[var(--ss-text-muted)]">
                          {item.exam.subject} · {formatShortMonthDay(item.exam.date)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                          item.status === 'reminder'
                            ? 'text-[var(--ss-warning)]'
                            : 'text-[var(--ss-text-secondary)]'
                        }`}
                      >
                        {item.daysRemaining === 1 ? '1 day' : `${item.daysRemaining}d`}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--ss-border-strong)] bg-[var(--ss-bg-surface)]/45 p-4 text-xs text-[var(--ss-text-secondary)]">
                <p className="font-medium text-[var(--ss-text-primary)]">
                  1 upcoming exam tracked
                </p>
                <p className="mt-1">
                  Add additional quizzes, midterms, or finals to keep a chronological revision queue.
                  {passedCount > 0 ? ` (${passedCount} passed archived)` : ''}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-[var(--ss-border-strong)] bg-[var(--ss-bg-elevated)]/55 p-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-sm font-medium text-[var(--ss-text-primary)]">
              {passedCount > 0
                ? 'All scheduled exams have passed.'
                : 'Track upcoming tests, midterms, and deadlines.'}
            </p>
            <p className="text-xs text-[var(--ss-text-secondary)]">
              Set custom reminder windows to highlight exams as they get closer.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenExams}
            className="ss-btn-primary inline-flex min-h-[40px] shrink-0 items-center gap-1.5 px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add exam
          </button>
        </div>
      )}
    </section>
  );
}
