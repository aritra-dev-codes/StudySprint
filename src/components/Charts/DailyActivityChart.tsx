import { useId, useState } from 'react';
import { DailyActivityPoint } from '../../types/study';
import { formatMinutesToHoursMins } from '../../utils/dateUtils';
import { EmptyState } from '../UI/EmptyState';

interface DailyActivityChartProps {
  data: DailyActivityPoint[];
  emptyAction?: React.ReactNode;
}

export function DailyActivityChart({ data, emptyAction }: DailyActivityChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const gradId = useId().replace(/:/g, '');

  const totalMinutes = data.reduce((sum, d) => sum + d.totalMinutes, 0);

  if (totalMinutes === 0) {
    return (
      <EmptyState
        compact
        title="No study activity in the last 7 days"
        description="Log a study session dated within the last seven days to reveal your daily rhythm across the rolling week."
        action={emptyAction}
      />
    );
  }

  const maxMinutes = Math.max(...data.map((d) => d.totalMinutes), 60);
  const axisMax = Math.ceil(maxMinutes / 30) * 30;
  const activePoint = hoveredIndex !== null ? data[hoveredIndex] : null;
  const activeDays = data.filter((d) => d.totalMinutes > 0).length;

  const chartWidth = 560;
  const chartHeight = 204;
  const leftAxisX = 46;
  const rightEdgeX = 548;
  const topPad = 24;
  const bottomPad = 40;
  const usableHeight = chartHeight - topPad - bottomPad;
  const ticks = [axisMax, Math.round(axisMax / 2), 0];

  const accessibleSummary = data
    .map(
      (d) =>
        `${d.isToday ? 'Today' : d.shortLabel} (${d.dateLabel}): ${formatMinutesToHoursMins(d.totalMinutes)}`,
    )
    .join(', ');

  return (
    <div className="space-y-3.5">
      {/* Interactive tooltip readout bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] px-3.5 py-2 text-xs">
        <span aria-live="polite" className="text-[var(--ss-text-secondary)]">
          {activePoint ? (
            <>
              <span className="font-semibold text-[var(--ss-text-primary)]">
                {activePoint.isToday ? 'Today' : activePoint.shortLabel}, {activePoint.dateLabel}
              </span>
              <span className="mx-1.5 text-[var(--ss-text-muted)]" aria-hidden="true">·</span>
              <span className="font-mono font-semibold tabular-nums text-[var(--ss-cobalt)]">
                {formatMinutesToHoursMins(activePoint.totalMinutes)}
              </span>
              <span className="mx-1.5 text-[var(--ss-text-muted)]" aria-hidden="true">·</span>
              <span className="tabular-nums">
                {activePoint.sessionCount} {activePoint.sessionCount === 1 ? 'session' : 'sessions'}
              </span>
            </>
          ) : (
            <span>Hover or focus any day bar to inspect session details</span>
          )}
        </span>

        <span className="font-mono tabular-nums text-[var(--ss-text-muted)]">
          {activeDays}/7 active days ·{' '}
          <strong className="font-semibold text-[var(--ss-text-primary)]">
            {formatMinutesToHoursMins(totalMinutes)}
          </strong>
        </span>
      </div>

      {/* Responsive SVG Bar Visualization */}
      <div className="w-full">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Daily study duration over the last seven days. ${accessibleSummary}`}
        >
          <title>Daily study activity over the last seven days</title>
          <desc>{accessibleSummary}</desc>

          <defs>
            <linearGradient id={`bar-today-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A3E635" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
            <linearGradient id={`bar-cobalt-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id={`bar-hover-${gradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>

          {/* Horizontal reference gridlines & Y-axis ticks */}
          {ticks.map((tick) => {
            const y = topPad + usableHeight - (tick / axisMax) * usableHeight;
            return (
              <g key={tick}>
                <line
                  x1={leftAxisX}
                  x2={rightEdgeX}
                  y1={y}
                  y2={y}
                  stroke="var(--ss-border-strong)"
                  strokeOpacity={tick === 0 ? 0.9 : 0.45}
                  strokeDasharray={tick === 0 ? undefined : '3 5'}
                />
                <text
                  x={leftAxisX - 9}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="var(--ss-text-muted)"
                  fontSize="10.5"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {tick === 0 ? '0m' : formatMinutesToHoursMins(tick)}
                </text>
              </g>
            );
          })}

          {/* 7 chronological day columns */}
          {data.map((day, index) => {
            const plotWidth = rightEdgeX - (leftAxisX + 8);
            const slotWidth = plotWidth / data.length;
            const barWidth = Math.min(38, slotWidth * 0.52);
            const x = leftAxisX + 8 + index * slotWidth + (slotWidth - barWidth) / 2;
            const rawBarHeight = (day.totalMinutes / axisMax) * usableHeight;
            const barHeight = day.totalMinutes > 0 ? Math.max(8, rawBarHeight) : 4;
            const y = topPad + usableHeight - barHeight;
            const isHovered = hoveredIndex === index;

            const fillValue =
              day.totalMinutes === 0
                ? 'var(--ss-bg-track)'
                : day.isToday
                  ? `url(#bar-today-${gradId})`
                  : isHovered
                    ? `url(#bar-hover-${gradId})`
                    : `url(#bar-cobalt-${gradId})`;

            return (
              <g
                key={day.date}
                tabIndex={0}
                role="button"
                aria-label={`${day.isToday ? 'Today' : day.shortLabel} ${day.dateLabel}: ${formatMinutesToHoursMins(day.totalMinutes)}, ${day.sessionCount} ${day.sessionCount === 1 ? 'session' : 'sessions'}`}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                onFocus={() => setHoveredIndex(index)}
                onBlur={() => setHoveredIndex(null)}
                className="cursor-pointer outline-none"
              >
                <rect
                  x={leftAxisX + 8 + index * slotWidth}
                  y={topPad}
                  width={slotWidth}
                  height={usableHeight + bottomPad}
                  fill="transparent"
                />

                {isHovered && (
                  <rect
                    x={leftAxisX + 12 + index * slotWidth}
                    y={topPad - 4}
                    width={slotWidth - 8}
                    height={usableHeight + 4}
                    rx={8}
                    fill="var(--ss-cobalt-soft)"
                  />
                )}

                {day.totalMinutes > 0 && (
                  <text
                    x={x + barWidth / 2}
                    y={Math.max(13, y - 7)}
                    textAnchor="middle"
                    fill={isHovered || day.isToday ? 'var(--ss-text-primary)' : 'var(--ss-text-secondary)'}
                    fontSize="10.5"
                    fontWeight={isHovered || day.isToday ? 600 : 500}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {formatMinutesToHoursMins(day.totalMinutes)}
                  </text>
                )}

                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx={6}
                  fill={fillValue}
                  style={{ transition: 'all 260ms var(--ss-ease)' }}
                />

                <text
                  x={x + barWidth / 2}
                  y={chartHeight - 20}
                  textAnchor="middle"
                  fill={day.isToday ? 'var(--ss-cobalt)' : 'var(--ss-text-primary)'}
                  fontSize="11.5"
                  fontWeight={day.isToday ? 700 : 500}
                >
                  {day.isToday ? 'Today' : day.shortLabel}
                </text>
                <text
                  x={x + barWidth / 2}
                  y={chartHeight - 5}
                  textAnchor="middle"
                  fill="var(--ss-text-muted)"
                  fontSize="9.5"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {day.dateLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
