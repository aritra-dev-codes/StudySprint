import { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  action,
  secondaryAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'px-4 py-8' : 'px-6 py-12'
      }`}
    >
      {/* Bespoke geometric study notebook & clock emblem */}
      <svg
        width={compact ? 56 : 70}
        height={compact ? 56 : 70}
        viewBox="0 0 72 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-4"
      >
        <rect
          x="12"
          y="10"
          width="46"
          height="50"
          rx="12"
          fill="var(--ss-bg-elevated)"
          stroke="var(--ss-border-strong)"
          strokeWidth="1.5"
        />
        <line
          x1="22"
          y1="24"
          x2="48"
          y2="24"
          stroke="var(--ss-cobalt)"
          strokeOpacity="0.65"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="22"
          y1="34"
          x2="42"
          y2="34"
          stroke="var(--ss-text-muted)"
          strokeOpacity="0.4"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="22"
          y1="44"
          x2="35"
          y2="44"
          stroke="var(--ss-text-muted)"
          strokeOpacity="0.3"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle
          cx="50"
          cy="48"
          r="10"
          fill="var(--ss-bg-surface)"
          stroke="var(--ss-cobalt)"
          strokeWidth="1.8"
        />
        <path
          d="M50 43.5V48.5L53.5 50.5"
          stroke="var(--ss-lime)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <h3 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--ss-text-secondary)]">
        {description}
      </p>

      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
