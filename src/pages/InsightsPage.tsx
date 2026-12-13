import { AlertCircle, ArrowRight, CheckCircle2, Clock, Info, Sparkles, Target } from 'lucide-react';
import { NavSection, SmartAlert, StudyEntry, WeakestSubjectResult } from '../types/study';
import { RecentSubjectStatus } from '../utils/analytics';
import { formatDisplayDate, formatMinutesToHoursMins } from '../utils/dateUtils';
import { EmptyState } from '../components/UI/EmptyState';

interface InsightsPageProps {
  entries: StudyEntry[];
  smartAlerts: SmartAlert[];
  recentlyStudiedSubjects: RecentSubjectStatus[];
  weakestSubjects: WeakestSubjectResult | null;
  onNavigate: (section: NavSection, prefillSubject?: string) => void;
}

export function InsightsPage({
  entries,
  smartAlerts,
  recentlyStudiedSubjects,
  weakestSubjects,
  onNavigate,
}: InsightsPageProps) {
  const goalAlerts = smartAlerts.filter((a) => a.category === 'goal');
  const revisionAlerts = smartAlerts.filter((a) => a.category === 'revision');

  const getPriorityMeta = (priority: SmartAlert['priority']) => {
    switch (priority) {
      case 'high':
        return { text: 'High priority', color: 'text-[var(--ss-clay)]', Icon: AlertCircle };
      case 'medium':
        return { text: 'Action needed', color: 'text-[var(--ss-warning)]', Icon: Clock };
      case 'positive':
        return { text: 'Goal met', color: 'text-[var(--ss-lime)]', Icon: CheckCircle2 };
      default:
        return { text: 'Information', color: 'text-[var(--ss-cobalt)]', Icon: Info };
    }
  };

  return (
    <div className="ss-animate-page space-y-6">
      {/* Editorial Briefing Header */}
      <section>
        <p className="font-mono text-xs text-[var(--ss-cobalt)]">
          Deterministic browser-local rules
        </p>
        <h1 className="font-editorial mt-1 text-3xl font-semibold tracking-tight text-[var(--ss-text-primary)] sm:text-[2.1rem]">
          Smart insights &amp; alerts
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--ss-text-secondary)]">
          Every alert below is computed directly in your browser from your recorded study dates, durations, and weekly goal using transparent rule-based logic.
        </p>
      </section>

      {/* Alert Category 2: Weekly Goal Progress (Featured Deep Ink Briefing) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-[var(--ss-cobalt)]" aria-hidden="true" />
          <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
            Weekly goal progress
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {goalAlerts.map((alert) => {
            const Icon =
              alert.priority === 'positive'
                ? CheckCircle2
                : alert.priority === 'high'
                  ? AlertCircle
                  : alert.priority === 'medium'
                    ? Clock
                    : Info;
            const inkTone =
              alert.priority === 'positive'
                ? 'text-[#34D399]'
                : alert.priority === 'high'
                  ? 'text-[#FB7185]'
                  : alert.priority === 'medium'
                    ? 'text-[#FBBF24]'
                    : 'text-[#22D3EE]';
            const priorityLabel =
              alert.priority === 'positive'
                ? 'Goal met'
                : alert.priority === 'high'
                  ? 'High priority'
                  : alert.priority === 'medium'
                    ? 'Action needed'
                    : 'Information';

            return (
              <article key={alert.id} className="ss-ink-panel p-6 sm:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Icon className={`h-4 w-4 ${inkTone}`} aria-hidden="true" />
                      <span className={`font-semibold ${inkTone}`}>{priorityLabel}</span>
                      <span className="text-white/30" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-[#9EB0CF]">Rolling 7-day goal check</span>
                    </div>
                    <h3 className="font-editorial text-xl font-semibold text-white">
                      {alert.message}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate(alert.actionTarget)}
                    className="ss-btn-primary inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 px-4 py-2 text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
                  >
                    {alert.actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-white/10 pt-4 text-xs md:grid-cols-3">
                  <div>
                    <dt className="font-medium text-[#9EB0CF]">What was detected</dt>
                    <dd className="mt-1 leading-relaxed text-white">{alert.detectedFact}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-[#9EB0CF]">Supporting data</dt>
                    <dd className="mt-1 leading-relaxed text-[#CBD5E1] tabular-nums">
                      {alert.supportingData}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-[#9EB0CF]">Suggested next step</dt>
                    <dd className="mt-1 leading-relaxed text-[#CBD5E1]">{alert.suggestedAction}</dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      </section>

      {/* Alert Category 1: Subject Revision Reminders */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--ss-clay)]" aria-hidden="true" />
            <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
              Subject revision reminders
            </h2>
          </div>
          <p className="text-xs text-[var(--ss-text-muted)]">
            Rule: flags recorded subjects not studied for 3 or more local calendar days
          </p>
        </div>

        {revisionAlerts.length === 0 ? (
          <div className="ss-card">
            <EmptyState
              compact
              title={
                entries.length === 0
                  ? 'No recorded subjects to monitor yet'
                  : 'All recorded subjects are up to date'
              }
              description={
                entries.length === 0
                  ? 'Revision reminders only trigger for subjects that already have saved study history. Log a session to start tracking.'
                  : 'Every subject in your study history has been studied within the last 2 calendar days.'
              }
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('sessions')}
                  className="ss-btn-primary inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold"
                >
                  Log study session
                </button>
              }
            />
          </div>
        ) : (
          <div className="space-y-4">
            {revisionAlerts.map((alert) => {
              const meta = getPriorityMeta(alert.priority);
              const Icon = meta.Icon;

              return (
                <article key={alert.id} className="ss-card p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Icon className={`h-4 w-4 ${meta.color}`} aria-hidden="true" />
                        <span className={`font-semibold ${meta.color}`}>{meta.text}</span>
                        <span className="text-[var(--ss-text-muted)]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-[var(--ss-text-secondary)]">
                          {alert.daysSinceLastStudy} days since last session
                        </span>
                      </div>
                      <h3 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)] break-words">
                        {alert.message}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate(alert.actionTarget, alert.actionSubject)}
                      className="ss-btn-secondary inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 px-4 py-2 text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
                    >
                      {alert.actionLabel}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-[var(--ss-border)] pt-4 text-xs md:grid-cols-3">
                    <div>
                      <dt className="font-medium text-[var(--ss-text-muted)]">What was detected</dt>
                      <dd className="mt-1 leading-relaxed text-[var(--ss-text-primary)]">
                        {alert.detectedFact}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-[var(--ss-text-muted)]">Supporting data</dt>
                      <dd className="mt-1 leading-relaxed text-[var(--ss-text-secondary)] tabular-nums break-words">
                        {alert.supportingData}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-medium text-[var(--ss-text-muted)]">Suggested next step</dt>
                      <dd className="mt-1 leading-relaxed text-[var(--ss-text-secondary)]">
                        {alert.suggestedAction}
                      </dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Supportive Reflection Aid: Lowest Average Confidence (Rolling 7 Days) */}
      {weakestSubjects && (
        <section className="ss-glass p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Sparkles className="h-4 w-4 text-[var(--ss-cobalt)]" aria-hidden="true" />
                <span className="font-semibold text-[var(--ss-cobalt)]">
                  Confidence reflection aid
                </span>
                <span className="text-[var(--ss-text-muted)]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[var(--ss-text-secondary)]">Rolling 7-day average</span>
              </div>
              <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                Lowest self-rated confidence:{' '}
                {weakestSubjects.subjects.map((s) => s.subject).join(' & ')} (
                {weakestSubjects.lowestConfidence.toFixed(1)} / 5.0)
              </h2>
              <p className="max-w-2xl text-xs leading-relaxed text-[var(--ss-text-secondary)]">
                This is a simple reflection aid based on your own 1–5 confidence ratings over the last seven days—not a grade or authoritative judgement. It can help you pick which topic to revisit next.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sessions', weakestSubjects.subjects[0].subject)}
              className="ss-btn-secondary inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 px-4 py-2 text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
            >
              Review {weakestSubjects.subjects[0].subject}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-[var(--ss-border)] pt-3 font-mono text-xs tabular-nums text-[var(--ss-text-muted)]">
            {weakestSubjects.subjects.map((sub) => (
              <span key={sub.subject}>
                {sub.subject}: {sub.sessionCount} {sub.sessionCount === 1 ? 'session' : 'sessions'} ·{' '}
                {formatMinutesToHoursMins(sub.totalMinutes)}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Recently Studied Subjects (Transparent confirmation of non-alerted subjects) */}
      {recentlyStudiedSubjects.length > 0 && (
        <section className="ss-card p-6">
          <div className="mb-4 border-b border-[var(--ss-border)] pb-3">
            <h2 className="font-editorial text-base font-semibold text-[var(--ss-text-primary)]">
              Recently studied subjects (no revision reminder needed)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ss-text-muted)]">
              Subjects studied within the last 2 calendar days stay clear of the 3-day threshold.
            </p>
          </div>
          <div className="divide-y divide-[var(--ss-border)]">
            {recentlyStudiedSubjects.map((item) => (
              <div
                key={item.subject}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <span className="font-medium text-[var(--ss-text-primary)] break-words">
                    {item.subject}
                  </span>
                  <span className="mx-2 text-[var(--ss-text-muted)]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[var(--ss-text-secondary)] break-words">{item.topic}</span>
                </div>
                <span className="font-mono font-medium tabular-nums text-[var(--ss-lime)] whitespace-nowrap">
                  {item.daysSince === 0
                    ? 'Studied today'
                    : item.daysSince === 1
                      ? 'Studied yesterday'
                      : `Studied ${item.daysSince} days ago`}{' '}
                  ({formatDisplayDate(item.latestDate)})
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
