import { SubjectStats } from '../../types/study';
import { EmptyState } from '../UI/EmptyState';

interface ConfidenceChartProps {
  stats: SubjectStats[];
  periodLabel?: string;
}

function getConfidenceDescriptor(avg: number): { label: string; color: string } {
  if (avg >= 4.2) return { label: 'Strong', color: 'var(--ss-lime)' };
  if (avg >= 3.2) return { label: 'Steady', color: 'var(--ss-cobalt)' };
  if (avg >= 2.3) return { label: 'Needs practice', color: 'var(--ss-clay)' };
  return { label: 'Priority review', color: 'var(--ss-danger)' };
}

export function ConfidenceChart({ stats, periodLabel = 'Last 7 days' }: ConfidenceChartProps) {
  if (stats.length === 0) {
    return (
      <EmptyState
        compact
        title="No confidence ratings yet"
        description={`Confidence ratings from your ${periodLabel.toLowerCase()} study sessions will appear here by subject.`}
      />
    );
  }

  const sortedByConfidence = [...stats].sort((a, b) => a.averageConfidence - b.averageConfidence);

  return (
    <div className="space-y-4" role="list" aria-label={`Average confidence by subject for ${periodLabel}`}>
      {sortedByConfidence.map((item) => {
        const pct = Math.min(100, Math.max(0, (item.averageConfidence / 5) * 100));
        const descriptor = getConfidenceDescriptor(item.averageConfidence);

        return (
          <div key={item.subject} role="listitem" className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate font-semibold text-[var(--ss-text-primary)]">
                  {item.subject}
                </span>
                <span className="text-xs tabular-nums text-[var(--ss-text-muted)] whitespace-nowrap">
                  {item.sessionCount} {item.sessionCount === 1 ? 'session' : 'sessions'}
                </span>
              </div>

              <div className="flex items-baseline gap-2 text-xs whitespace-nowrap">
                <span style={{ color: descriptor.color }} className="font-semibold">
                  {descriptor.label}
                </span>
                <span className="text-[var(--ss-text-muted)]" aria-hidden="true">·</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--ss-text-primary)]">
                  {item.averageConfidence.toFixed(1)} / 5.0
                </span>
              </div>
            </div>

            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--ss-bg-track)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pct}%`,
                  backgroundColor: descriptor.color,
                }}
              />
              {[20, 40, 60, 80].map((mark) => (
                <span
                  key={mark}
                  aria-hidden="true"
                  style={{ left: `${mark}%` }}
                  className="pointer-events-none absolute top-0 h-full w-px bg-[var(--ss-bg-surface)] opacity-80"
                />
              ))}
            </div>
          </div>
        );
      })}

      <div className="flex items-center justify-between pt-1 font-mono text-[11px] tabular-nums text-[var(--ss-text-muted)]">
        <span>1.0 Very low</span>
        <span>3.0 Moderate</span>
        <span>5.0 Very high</span>
      </div>
    </div>
  );
}
