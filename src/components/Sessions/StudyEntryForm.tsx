import { FormEvent, useEffect, useRef, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { ConfidenceLevel, StudyEntryInput, ValidationErrors } from '../../types/study';
import { validateStudyEntry } from '../../utils/validation';
import { ConfidenceControl } from '../UI/ConfidenceControl';

interface StudyEntryFormProps {
  subjectSuggestions: string[];
  allKnownSubjects: string[];
  todayStr: string;
  initialValues?: {
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceLevel;
  };
  prefillSubject?: string;
  prefillMinutes?: number;
  submitLabel?: string;
  onSubmit: (input: StudyEntryInput) => { ok: boolean; errors?: ValidationErrors };
  onCancel?: () => void;
  idPrefix?: string;
}

const MINUTE_PRESETS = [25, 45, 60, 90, 120];

export function StudyEntryForm({
  subjectSuggestions,
  allKnownSubjects,
  todayStr,
  initialValues,
  prefillSubject,
  prefillMinutes,
  submitLabel = 'Save study session',
  onSubmit,
  onCancel,
  idPrefix = 'study-form',
}: StudyEntryFormProps) {
  const [date, setDate] = useState<string>(initialValues?.date ?? todayStr);
  const [subject, setSubject] = useState<string>(initialValues?.subject ?? prefillSubject ?? '');
  const [topic, setTopic] = useState<string>(initialValues?.topic ?? '');
  const [minutes, setMinutes] = useState<string>(
    initialValues
      ? String(initialValues.minutes)
      : prefillMinutes
        ? String(prefillMinutes)
        : '',
  );
  const [confidence, setConfidence] = useState<ConfidenceLevel>(initialValues?.confidence ?? 3);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [justSaved, setJustSaved] = useState(false);

  const lastSubmittedAtRef = useRef<number>(0);

  const dateInputRef = useRef<HTMLInputElement | null>(null);
  const minutesInputRef = useRef<HTMLInputElement | null>(null);
  const subjectInputRef = useRef<HTMLInputElement | null>(null);
  const topicInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!initialValues && prefillSubject) {
      setSubject(prefillSubject);
    }
  }, [initialValues, prefillSubject]);

  useEffect(() => {
    if (!initialValues && prefillMinutes && prefillMinutes > 0) {
      setMinutes(String(prefillMinutes));
      setDate(todayStr);
    }
  }, [initialValues, prefillMinutes, todayStr]);

  const clearFieldError = (field: keyof ValidationErrors) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const focusFirstInvalidField = (validationErrors: ValidationErrors) => {
    if (validationErrors.date) {
      dateInputRef.current?.focus();
    } else if (validationErrors.minutes) {
      minutesInputRef.current?.focus();
    } else if (validationErrors.subject) {
      subjectInputRef.current?.focus();
    } else if (validationErrors.topic) {
      topicInputRef.current?.focus();
    }
  };

  const handleReset = () => {
    setDate(initialValues?.date ?? todayStr);
    setSubject(initialValues?.subject ?? '');
    setTopic(initialValues?.topic ?? '');
    setMinutes(initialValues ? String(initialValues.minutes) : '');
    setConfidence(initialValues?.confidence ?? 3);
    setErrors({});
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const now = Date.now();
    if (now - lastSubmittedAtRef.current < 250) {
      return;
    }

    const payload: StudyEntryInput = {
      date,
      subject,
      topic,
      minutes,
      confidence,
    };

    const clientCheck = validateStudyEntry(payload, allKnownSubjects, todayStr);
    if (!clientCheck.isValid) {
      setErrors(clientCheck.errors);
      focusFirstInvalidField(clientCheck.errors);
      return;
    }

    lastSubmittedAtRef.current = now;
    const result = onSubmit(payload);
    if (!result.ok) {
      const nextErrors = result.errors ?? {};
      setErrors(nextErrors);
      focusFirstInvalidField(nextErrors);
      return;
    }

    if (!initialValues) {
      setDate(todayStr);
      setSubject('');
      setTopic('');
      setMinutes('');
      setConfidence(3);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 1600);
    }
    setErrors({});
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Date field */}
        <div className="space-y-2">
          <label
            htmlFor={`${idPrefix}-date`}
            className="block text-sm font-medium text-[var(--ss-text-primary)]"
          >
            Study date <span className="text-[var(--ss-danger)]" aria-hidden="true">*</span>
          </label>
          <input
            ref={dateInputRef}
            id={`${idPrefix}-date`}
            name="date"
            type="date"
            max={todayStr}
            required
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              clearFieldError('date');
            }}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? `${idPrefix}-date-error` : `${idPrefix}-date-hint`}
            className={`ss-input min-h-[44px] w-full px-3.5 py-2.5 font-mono text-sm tabular-nums ${
              errors.date ? 'ss-input-error' : ''
            }`}
          />
          {errors.date ? (
            <p
              id={`${idPrefix}-date-error`}
              role="alert"
              className="text-xs font-medium text-[var(--ss-danger)]"
            >
              {errors.date}
            </p>
          ) : (
            <p id={`${idPrefix}-date-hint`} className="text-xs text-[var(--ss-text-muted)]">
              Today or an earlier local calendar date.
            </p>
          )}
        </div>

        {/* Minutes studied field */}
        <div className="space-y-2">
          <label
            htmlFor={`${idPrefix}-minutes`}
            className="block text-sm font-medium text-[var(--ss-text-primary)]"
          >
            Minutes studied <span className="text-[var(--ss-danger)]" aria-hidden="true">*</span>
          </label>
          <input
            ref={minutesInputRef}
            id={`${idPrefix}-minutes`}
            name="minutes"
            type="text"
            inputMode="numeric"
            required
            placeholder="e.g. 45"
            value={minutes}
            onChange={(e) => {
              setMinutes(e.target.value);
              clearFieldError('minutes');
            }}
            aria-invalid={Boolean(errors.minutes)}
            aria-describedby={errors.minutes ? `${idPrefix}-minutes-error` : undefined}
            className={`ss-input min-h-[44px] w-full px-3.5 py-2.5 font-mono text-sm tabular-nums ${
              errors.minutes ? 'ss-input-error' : ''
            }`}
          />
          <div
            className="flex flex-wrap items-center gap-1.5 pt-0.5"
            role="group"
            aria-label="Quick duration presets"
          >
            {MINUTE_PRESETS.map((preset) => {
              const active = minutes === String(preset);
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setMinutes(String(preset));
                    clearFieldError('minutes');
                  }}
                  className={`min-h-[32px] rounded-lg border px-2.5 py-1 font-mono text-xs tabular-nums transition-all ${
                    active
                      ? 'border-[var(--ss-cobalt)] bg-[var(--ss-cobalt-soft)] font-semibold text-[var(--ss-cobalt)]'
                      : 'border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] text-[var(--ss-text-secondary)] hover:border-[var(--ss-border-strong)] hover:text-[var(--ss-text-primary)]'
                  }`}
                >
                  {preset}m
                </button>
              );
            })}
          </div>
          {errors.minutes && (
            <p
              id={`${idPrefix}-minutes-error`}
              role="alert"
              className="text-xs font-medium text-[var(--ss-danger)]"
            >
              {errors.minutes}
            </p>
          )}
        </div>
      </div>

      {/* Subject selector + custom input */}
      <div className="space-y-2.5">
        <label
          htmlFor={`${idPrefix}-subject`}
          className="block text-sm font-medium text-[var(--ss-text-primary)]"
        >
          Subject <span className="text-[var(--ss-danger)]" aria-hidden="true">*</span>
        </label>
        <input
          ref={subjectInputRef}
          id={`${idPrefix}-subject`}
          name="subject"
          type="text"
          required
          maxLength={60}
          placeholder="Type any subject or pick one below"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            clearFieldError('subject');
          }}
          aria-invalid={Boolean(errors.subject)}
          aria-describedby={errors.subject ? `${idPrefix}-subject-error` : undefined}
          className={`ss-input min-h-[44px] w-full px-3.5 py-2.5 text-sm ${
            errors.subject ? 'ss-input-error' : ''
          }`}
        />

        {subjectSuggestions.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Suggested subjects">
            {subjectSuggestions.map((suggestion) => {
              const isSelected = subject.trim().toLowerCase() === suggestion.toLowerCase();
              return (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setSubject(suggestion);
                    clearFieldError('subject');
                  }}
                  className={`min-h-[34px] rounded-lg border px-3 py-1 text-xs font-medium transition-all whitespace-nowrap ${
                    isSelected
                      ? 'border-[var(--ss-cobalt)] bg-[var(--ss-cobalt-soft)] text-[var(--ss-cobalt)]'
                      : 'border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] text-[var(--ss-text-secondary)] hover:border-[var(--ss-border-strong)] hover:text-[var(--ss-text-primary)]'
                  }`}
                >
                  {suggestion}
                </button>
              );
            })}
          </div>
        )}

        {errors.subject && (
          <p
            id={`${idPrefix}-subject-error`}
            role="alert"
            className="text-xs font-medium text-[var(--ss-danger)]"
          >
            {errors.subject}
          </p>
        )}
      </div>

      {/* Topic field */}
      <div className="space-y-2">
        <label
          htmlFor={`${idPrefix}-topic`}
          className="block text-sm font-medium text-[var(--ss-text-primary)]"
        >
          Topic studied <span className="text-[var(--ss-danger)]" aria-hidden="true">*</span>
        </label>
        <input
          ref={topicInputRef}
          id={`${idPrefix}-topic`}
          name="topic"
          type="text"
          required
          maxLength={120}
          placeholder="e.g. Integration by parts, Electrostatics, Chemical Bonding"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            clearFieldError('topic');
          }}
          aria-invalid={Boolean(errors.topic)}
          aria-describedby={errors.topic ? `${idPrefix}-topic-error` : undefined}
          className={`ss-input min-h-[44px] w-full px-3.5 py-2.5 text-sm ${
            errors.topic ? 'ss-input-error' : ''
          }`}
        />
        {errors.topic && (
          <p
            id={`${idPrefix}-topic-error`}
            role="alert"
            className="text-xs font-medium text-[var(--ss-danger)]"
          >
            {errors.topic}
          </p>
        )}
      </div>

      {/* Confidence rating 1-5 */}
      <ConfidenceControl
        value={confidence}
        onChange={(level) => {
          setConfidence(level);
          clearFieldError('confidence');
        }}
        error={errors.confidence}
        idPrefix={`${idPrefix}-conf`}
      />

      {/* Form actions */}
      <div className="flex flex-col-reverse gap-2.5 border-t border-[var(--ss-border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="ss-btn-secondary min-h-[44px] px-4 py-2 text-sm font-medium whitespace-nowrap"
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReset}
            className="ss-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-2 px-4 py-2 text-sm font-medium whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset fields
          </button>
        )}

        <button
          type="submit"
          className="ss-btn-primary inline-flex min-h-[44px] items-center justify-center gap-2 px-5 py-2 text-sm font-semibold whitespace-nowrap"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {justSaved ? 'Saved to history' : submitLabel}
        </button>
      </div>
    </form>
  );
}
