import { KeyboardEvent, useRef } from 'react';
import { CONFIDENCE_LABELS, ConfidenceLevel } from '../../types/study';

interface ConfidenceControlProps {
  value: ConfidenceLevel;
  onChange: (value: ConfidenceLevel) => void;
  error?: string;
  idPrefix?: string;
}

const LEVELS: ConfidenceLevel[] = [1, 2, 3, 4, 5];

export function ConfidenceControl({
  value,
  onChange,
  error,
  idPrefix = 'confidence',
}: ConfidenceControlProps) {
  const activeMeta = CONFIDENCE_LABELS[value];
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % LEVELS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + LEVELS.length) % LEVELS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = LEVELS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextLevel = LEVELS[nextIndex];
      onChange(nextLevel);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <fieldset className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <legend className="text-sm font-medium text-[var(--ss-text-primary)]">
          Confidence rating <span className="text-[var(--ss-danger)]" aria-hidden="true">*</span>
        </legend>
        <span className="text-xs text-[var(--ss-text-secondary)]">
          <span className="font-mono font-semibold tabular-nums text-[var(--ss-text-primary)]">
            {value}/5
          </span>
          <span className="mx-1.5 text-[var(--ss-text-muted)]" aria-hidden="true">·</span>
          <span>{activeMeta.label}</span>
        </span>
      </div>

      <div
        className="grid grid-cols-5 gap-1.5 sm:gap-2"
        role="radiogroup"
        aria-label="Confidence rating from 1 to 5"
      >
        {LEVELS.map((level, index) => {
          const isSelected = value === level;
          const meta = CONFIDENCE_LABELS[level];
          return (
            <button
              key={level}
              ref={(el) => {
                buttonRefs.current[index] = el;
              }}
              id={`${idPrefix}-${level}`}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onChange(level)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition-all duration-150 sm:px-1.5 ${
                isSelected
                  ? 'border-[var(--ss-cobalt)] bg-[var(--ss-cobalt-soft)] text-[var(--ss-text-primary)] shadow-sm'
                  : 'border-[var(--ss-border)] bg-[var(--ss-bg-input)] text-[var(--ss-text-secondary)] hover:border-[var(--ss-border-strong)] hover:text-[var(--ss-text-primary)]'
              }`}
            >
              <span
                className={`font-mono text-base font-semibold leading-none tabular-nums ${
                  isSelected ? 'text-[var(--ss-cobalt)]' : ''
                }`}
              >
                {level}
              </span>
              <span className="mt-1.5 max-w-full truncate text-[11px] leading-tight opacity-85">
                {meta.short}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[var(--ss-text-muted)]">
        {activeMeta.label} — {activeMeta.description}.
      </p>

      {error && (
        <p role="alert" className="text-xs font-medium text-[var(--ss-danger)]">
          {error}
        </p>
      )}
    </fieldset>
  );
}
