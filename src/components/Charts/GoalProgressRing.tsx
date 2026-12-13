import { useId } from 'react';
import { WeeklyGoalSummary } from '../../types/study';
import { formatGoalHours, formatMinutesToHoursMins } from '../../utils/dateUtils';

interface GoalProgressRingProps {
  summary: WeeklyGoalSummary;
  size?: number;
  tone?: 'surface' | 'ink';
}

export function GoalProgressRing({
  summary,
  size = 152,
  tone = 'surface',
}: GoalProgressRingProps) {
  const gradId = useId().replace(/:/g, '');
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progressFraction = summary.status === 'unset' ? 0 : summary.barPercentage / 100;
  const dashOffset = circumference * (1 - progressFraction);

  const isInk = tone === 'ink';
  const trackStroke = isInk ? 'rgba(148, 178, 255, 0.16)' : 'var(--ss-bg-track)';
  const strokePaint =
    summary.status === 'unset'
      ? trackStroke
      : summary.status === 'achieved' || summary.status === 'exceeded'
        ? `url(#ring-lime-${gradId})`
        : `url(#ring-cobalt-${gradId})`;

  const ariaLabel =
    summary.status === 'unset'
      ? 'Weekly study goal is not set'
      : `Weekly study goal ${summary.percentage}% complete: ${formatMinutesToHoursMins(summary.completedMinutes)} studied out of ${formatGoalHours(summary.targetHours)}`;

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={summary.status === 'unset' ? 0 : summary.barPercentage}
      className="relative inline-flex shrink-0 items-center justify-center"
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
          <linearGradient id={`ring-cobalt-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="52%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
          <linearGradient id={`ring-lime-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackStroke}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokePaint}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={
            summary.status !== 'unset' && summary.barPercentage > 0
              ? { filter: 'drop-shadow(0 0 6px rgba(139, 92, 246, 0.42))' }
              : undefined
          }
          className="transition-all duration-500"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
        {summary.status === 'unset' ? (
          <>
            <span
              className={`font-mono text-base font-semibold ${
                isInk ? 'text-[#CBD5E1]' : 'text-[var(--ss-text-secondary)]'
              }`}
            >
              Not set
            </span>
            <span
              className={`mt-0.5 text-[11px] ${
                isInk ? 'text-[#94A3B8]' : 'text-[var(--ss-text-muted)]'
              }`}
            >
              Weekly goal
            </span>
          </>
        ) : (
          <>
            <span
              className={`font-mono text-2xl font-semibold tracking-tight tabular-nums ${
                isInk ? 'text-white' : 'text-[var(--ss-text-primary)]'
              }`}
            >
              {summary.percentage}%
            </span>
            <span
              className={`mt-0.5 font-mono text-[11px] tabular-nums ${
                isInk ? 'text-[#9EB0CF]' : 'text-[var(--ss-text-muted)]'
              }`}
            >
              {formatMinutesToHoursMins(summary.completedMinutes)} /{' '}
              {formatGoalHours(summary.targetHours)}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
