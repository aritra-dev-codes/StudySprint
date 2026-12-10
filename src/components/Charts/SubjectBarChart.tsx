import { SubjectStats } from '../../types/study';
import { formatHoursDecimal, formatMinutesToHoursMins } from '../../utils/dateUtils';
import { EmptyState } from '../UI/EmptyState';

interface SubjectBarChartProps {
  stats: SubjectStats[];
  emptyAction?: React.ReactNode;
  periodLabel?: string;
}

const BAR_COLORS = [
  '#2563EB', // Electric Cobalt
  '#84CC16', // Editorial Lime
  '#C45A3B', // Muted Clay
  '#0EA5E9', // Sky Blue
  '#6366F1', // Deep Indigo
  '#14B8A6', // Mineral Teal
  '#D97706', // Warm Ochre
];

export function SubjectBarChart({
  stats,
  emptyAction,
  periodLabel = 'Last 7 days',
}: SubjectBarChartProps) {
  if (stats.length === 0) {
    return (
      <EmptyState
        compact
        title="No study time recorded yet"
        description={`Log a session within the ${periodLabel.toLowerCase()} window to see how your study time is distributed across subjects.`}
        action={emptyAction}
      />
    );
  }

  const maxMinutes = Math.max(...stats.map((item) => item.totalMinutes), 1);

  return (
    <div className="space-y-4" role="list" aria-label={`Subject distribution for ${periodLabel}`}>
      {stats.map((item, index) => {
        const widthPct = Math.max(5, Math.round((item.totalMinutes / maxMinutes) * 100));
        const barColor = BAR_COLORS[index % BAR_COLORS.length];

        return (
          <div key={item.subject} role="listitem" className="group space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: barColor }}
                  aria-hidden="true"
                />
                <span className="truncate font-semibold text-[var(--ss-text-primary)]">
                  {item.subject}
                </span>
                <span className="text-xs tabular-nums text-[var(--ss-text-muted)] whitespace-nowrap">
                  {item.sessionCount} {item.sessionCount === 1 ? 'session' : 'sessions'}
                </span>
              </div>

              <div className="flex items-baseline gap-2 font-mono text-xs tabular-nums whitespace-nowrap">
                <span className="font-semibold text-[var(--ss-text-primary)]">
                  {formatMinutesToHoursMins(item.totalMinutes)}
                </span>
                <span className="text-[var(--ss-text-muted)]">
                  ({formatHoursDecimal(item.totalMinutes)})
                </span>
                <span className="text-[var(--ss-text-muted)]" aria-hidden="true">·</span>
                <span className="font-medium text-[var(--ss-text-secondary)]">
                  {item.percentage}%
                </span>
              </div>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--ss-bg-track)]">
              <div
                className="h-full rounded-full transition-all duration-300 group-hover:brightness-110"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: barColor,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
