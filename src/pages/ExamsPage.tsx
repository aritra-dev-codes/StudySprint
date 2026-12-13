import { FormEvent, useMemo, useState } from 'react';
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  ExamCountdownView,
  ExamInput,
  ExamItem,
  ExamValidationErrors,
} from '../types/study';
import { formatDisplayDate, shiftLocalDate } from '../utils/dateUtils';
import { DEFAULT_EXAM_REMINDER_DAYS } from '../utils/exams';

interface ExamsPageProps {
  todayStr: string;
  subjectOptions: string[];
  upcomingCountdowns: ExamCountdownView[];
  passedCountdowns: ExamCountdownView[];
  nearestExam: ExamCountdownView | null;
  storageNotice: string | null;
  onAddExam: (input: ExamInput) => { ok: boolean; errors?: ExamValidationErrors };
  onUpdateExam: (
    id: string,
    input: ExamInput
  ) => { ok: boolean; errors?: ExamValidationErrors };
  onRequestDeleteExam: (exam: ExamItem) => void;
  onResetSampleExams: () => void;
  onLogRevisionForSubject: (subject: string) => void;
}

const REMINDER_PRESETS = [3, 7, 14, 30];

export function ExamsPage({
  todayStr,
  subjectOptions,
  upcomingCountdowns,
  passedCountdowns,
  nearestExam,
  storageNotice,
  onAddExam,
  onUpdateExam,
  onRequestDeleteExam,
  onResetSampleExams,
  onLogRevisionForSubject,
}: ExamsPageProps) {
  const defaultExamDate = useMemo(() => shiftLocalDate(todayStr, 7), [todayStr]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [date, setDate] = useState(defaultExamDate);
  const [reminderDaysBefore, setReminderDaysBefore] = useState(
    String(DEFAULT_EXAM_REMINDER_DAYS)
  );
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<ExamValidationErrors>({});

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setSubject('');
    setDate(defaultExamDate);
    setReminderDaysBefore(String(DEFAULT_EXAM_REMINDER_DAYS));
    setNotes('');
    setErrors({});
  };

  const handleStartEdit = (exam: ExamItem) => {
    setEditingId(exam.id);
    setName(exam.name);
    setSubject(exam.subject);
    setDate(exam.date);
    setReminderDaysBefore(String(exam.reminderDaysBefore));
    setNotes(exam.notes ?? '');
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const payload: ExamInput = {
      name,
      subject,
      date,
      reminderDaysBefore,
      notes,
    };

    const result = editingId
      ? onUpdateExam(editingId, payload)
      : onAddExam(payload);

    if (!result.ok) {
      setErrors(result.errors ?? {});
      return;
    }

    resetForm();
  };

  const reminderActiveCount = upcomingCountdowns.filter(
    (item) => item.status === 'today' || item.status === 'reminder'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="ss-ink-panel relative overflow-hidden p-6 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <p className="ss-kicker text-[var(--ss-cyan)]">Exam Countdown</p>
            <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[var(--ss-ink-text)] sm:text-3xl">
              Stay ahead of every upcoming assessment
            </h1>
            <p className="max-w-2xl text-sm text-[var(--ss-ink-muted)]">
              Schedule tests, midterms, and practicals using your local calendar date. Days
              remaining and reminder windows update automatically with zero drift.
            </p>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-3 gap-3 sm:min-w-[320px]">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
              <p className="text-[11px] text-[var(--ss-ink-muted)]">Upcoming</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ss-ink-text)]">
                {upcomingCountdowns.length}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
              <p className="text-[11px] text-[var(--ss-ink-muted)]">In reminder</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ss-cyan)]">
                {reminderActiveCount}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
              <p className="text-[11px] text-[var(--ss-ink-muted)]">Nearest</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ss-ink-text)]">
                {nearestExam
                  ? nearestExam.daysRemaining === 0
                    ? '0d'
                    : `${nearestExam.daysRemaining}d`
                  : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {storageNotice && (
        <div
          role="status"
          className="rounded-2xl border border-[var(--ss-warning)]/40 bg-[var(--ss-warning-soft)] px-4 py-3 text-xs text-[var(--ss-text-primary)]"
        >
          {storageNotice}
        </div>
      )}

      {/* Main Responsive Grid: Form + Chronological Countdown List */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,410px)_minmax(0,1fr)] xl:items-start">
        {/* Left: Add / Edit Exam Form */}
        <section
          aria-label={editingId ? 'Edit exam form' : 'Add exam form'}
          className="ss-glass p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="ss-kicker text-[var(--ss-text-muted)]">
                {editingId ? 'Update schedule' : 'New assessment'}
              </p>
              <h2 className="font-editorial text-xl font-semibold text-[var(--ss-text-primary)]">
                {editingId ? 'Edit exam' : 'Add an exam'}
              </h2>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[var(--ss-border)] px-3 py-1.5 text-xs font-medium text-[var(--ss-text-secondary)] hover:text-[var(--ss-text-primary)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {/* Exam Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="exam-name"
                className="block text-xs font-semibold text-[var(--ss-text-secondary)]"
              >
                Exam name <span className="text-[var(--ss-danger)]">*</span>
              </label>
              <input
                id="exam-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="e.g., Physics Unit Test, Calculus Midterm"
                maxLength={80}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'exam-name-error' : undefined}
                className="ss-input w-full px-3.5 py-2.5 text-sm"
              />
              {errors.name && (
                <p id="exam-name-error" role="alert" className="text-xs text-[var(--ss-danger)]">
                  {errors.name}
                </p>
              )}
            </div>

            {/* Subject */}
            <div className="space-y-1.5">
              <label
                htmlFor="exam-subject"
                className="block text-xs font-semibold text-[var(--ss-text-secondary)]"
              >
                Subject <span className="text-[var(--ss-danger)]">*</span>
              </label>
              <input
                id="exam-subject"
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                }}
                placeholder="e.g., Mathematics, Biology"
                maxLength={60}
                aria-invalid={Boolean(errors.subject)}
                aria-describedby={errors.subject ? 'exam-subject-error' : undefined}
                className="ss-input w-full px-3.5 py-2.5 text-sm"
              />
              {subjectOptions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1" aria-label="Quick subject suggestions">
                  {subjectOptions.slice(0, 7).map((option) => {
                    const active = subject.trim().toLowerCase() === option.toLowerCase();
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setSubject(option);
                          if (errors.subject) {
                            setErrors((prev) => ({ ...prev, subject: undefined }));
                          }
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          active
                            ? 'border-[var(--ss-cobalt)] bg-[var(--ss-cobalt-soft)] text-[var(--ss-text-primary)]'
                            : 'border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] text-[var(--ss-text-secondary)] hover:border-[var(--ss-border-strong)] hover:text-[var(--ss-text-primary)]'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              )}
              {errors.subject && (
                <p
                  id="exam-subject-error"
                  role="alert"
                  className="text-xs text-[var(--ss-danger)]"
                >
                  {errors.subject}
                </p>
              )}
            </div>

            {/* Date + Reminder Window */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="exam-date"
                  className="block text-xs font-semibold text-[var(--ss-text-secondary)]"
                >
                  Exam date <span className="text-[var(--ss-danger)]">*</span>
                </label>
                <input
                  id="exam-date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
                  }}
                  aria-invalid={Boolean(errors.date)}
                  aria-describedby={errors.date ? 'exam-date-error' : undefined}
                  className="ss-input w-full px-3.5 py-2.5 font-mono text-sm"
                />
                {errors.date && (
                  <p id="exam-date-error" role="alert" className="text-xs text-[var(--ss-danger)]">
                    {errors.date}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="exam-reminder"
                  className="block text-xs font-semibold text-[var(--ss-text-secondary)]"
                >
                  Reminder window (days)
                </label>
                <input
                  id="exam-reminder"
                  type="number"
                  min={0}
                  max={90}
                  step={1}
                  value={reminderDaysBefore}
                  onChange={(e) => {
                    setReminderDaysBefore(e.target.value);
                    if (errors.reminderDaysBefore) {
                      setErrors((prev) => ({ ...prev, reminderDaysBefore: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errors.reminderDaysBefore)}
                  aria-describedby={
                    errors.reminderDaysBefore ? 'exam-reminder-error' : 'exam-reminder-help'
                  }
                  className="ss-input w-full px-3.5 py-2.5 font-mono text-sm"
                />
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {REMINDER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setReminderDaysBefore(String(preset));
                        if (errors.reminderDaysBefore) {
                          setErrors((prev) => ({ ...prev, reminderDaysBefore: undefined }));
                        }
                      }}
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] transition ${
                        Number(reminderDaysBefore) === preset
                          ? 'border-[var(--ss-cyan)]/60 bg-[var(--ss-cyan-soft)] text-[var(--ss-cyan)]'
                          : 'border-[var(--ss-border)] text-[var(--ss-text-muted)] hover:text-[var(--ss-text-primary)]'
                      }`}
                    >
                      {preset}d
                    </button>
                  ))}
                </div>
                {errors.reminderDaysBefore ? (
                  <p
                    id="exam-reminder-error"
                    role="alert"
                    className="text-xs text-[var(--ss-danger)]"
                  >
                    {errors.reminderDaysBefore}
                  </p>
                ) : (
                  <p id="exam-reminder-help" className="text-[11px] text-[var(--ss-text-muted)]">
                    Highlight this exam 0–90 days ahead.
                  </p>
                )}
              </div>
            </div>

            {/* Optional Notes */}
            <div className="space-y-1.5">
              <label
                htmlFor="exam-notes"
                className="block text-xs font-semibold text-[var(--ss-text-secondary)]"
              >
                Revision focus notes <span className="text-[var(--ss-text-muted)]">(optional)</span>
              </label>
              <textarea
                id="exam-notes"
                rows={2}
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (errors.notes) setErrors((prev) => ({ ...prev, notes: undefined }));
                }}
                maxLength={160}
                placeholder="Key chapters, formulas, or lab topics to review..."
                aria-invalid={Boolean(errors.notes)}
                aria-describedby={errors.notes ? 'exam-notes-error' : undefined}
                className="ss-input w-full resize-none px-3.5 py-2.5 text-sm"
              />
              {errors.notes && (
                <p id="exam-notes-error" role="alert" className="text-xs text-[var(--ss-danger)]">
                  {errors.notes}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="ss-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold"
            >
              {editingId ? (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Save exam changes
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add exam to countdown
                </>
              )}
            </button>
          </form>
        </section>

        {/* Right: Upcoming & Passed Exam Lists */}
        <div className="space-y-6">
          {/* Upcoming Chronological List */}
          <section aria-label="Upcoming exams list" className="ss-glass p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="ss-kicker text-[var(--ss-text-muted)]">Chronological queue</p>
                <h2 className="font-editorial text-xl font-semibold text-[var(--ss-text-primary)]">
                  Upcoming exams
                </h2>
              </div>
              {upcomingCountdowns.length === 0 && passedCountdowns.length === 0 && (
                <button
                  type="button"
                  onClick={onResetSampleExams}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--ss-text-secondary)] hover:text-[var(--ss-text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Load sample exams
                </button>
              )}
            </div>

            {upcomingCountdowns.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-[var(--ss-border-strong)] bg-[var(--ss-bg-elevated)]/55 p-6 text-center">
                <CalendarClock
                  className="mx-auto h-8 w-8 text-[var(--ss-text-muted)]"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-semibold text-[var(--ss-text-primary)]">
                  No upcoming exams scheduled
                </p>
                <p className="mt-1 text-xs text-[var(--ss-text-secondary)]">
                  Use the form to add your next quiz, midterm, or final assessment.
                </p>
              </div>
            ) : (
              <ul className="mt-5 space-y-3">
                {upcomingCountdowns.map((item, idx) => {
                  const isNearest = idx === 0;
                  const isToday = item.status === 'today';
                  const isReminder = item.status === 'reminder';

                  return (
                    <li
                      key={item.exam.id}
                      className={`rounded-2xl border p-4 transition ${
                        isNearest
                          ? 'border-[var(--ss-cobalt)]/50 bg-[var(--ss-bg-elevated)] shadow-[0_12px_32px_-18px_rgba(139,92,246,0.45)]'
                          : 'border-[var(--ss-border)] bg-[var(--ss-bg-surface)]/75'
                      }`}
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                            {isNearest && (
                              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ss-cyan)]">
                                Nearest
                              </span>
                            )}
                            <span className="font-semibold text-[var(--ss-cobalt)]">
                              {item.exam.subject}
                            </span>
                            <span aria-hidden="true" className="text-[var(--ss-text-muted)]">
                              ·
                            </span>
                            <span className="font-mono text-[var(--ss-text-secondary)]">
                              {formatDisplayDate(item.exam.date)}
                            </span>
                            {item.exam.isSample && (
                              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ss-text-muted)]">
                                Sample
                              </span>
                            )}
                          </div>

                          <h3 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                            {item.exam.name}
                          </h3>

                          <p className="flex items-center gap-1.5 text-xs text-[var(--ss-text-secondary)]">
                            {(isToday || isReminder) && (
                              <BellRing
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  isToday ? 'text-[var(--ss-cyan)]' : 'text-[var(--ss-warning)]'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                            <span>{item.urgencyMessage}</span>
                          </p>

                          {item.exam.notes && (
                            <p className="text-xs italic text-[var(--ss-text-muted)]">
                              Focus: {item.exam.notes}
                            </p>
                          )}
                        </div>

                        {/* Countdown Number + Actions */}
                        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                          <div className="rounded-xl border border-[var(--ss-border-strong)] bg-[var(--ss-bg-surface)] px-3.5 py-2 text-right">
                            <p
                              className={`font-mono text-2xl font-semibold leading-none tabular-nums ${
                                isToday
                                  ? 'text-[var(--ss-cyan)]'
                                  : isReminder
                                    ? 'text-[var(--ss-warning)]'
                                    : 'text-[var(--ss-text-primary)]'
                              }`}
                            >
                              {item.daysRemaining === 0 ? 'TODAY' : item.daysRemaining}
                            </p>
                            <p className="mt-1 font-mono text-[10px] text-[var(--ss-text-muted)]">
                              {item.daysRemaining === 0
                                ? 'Exam day'
                                : item.daysRemaining === 1
                                  ? 'day left'
                                  : 'days left'}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onLogRevisionForSubject(item.exam.subject)}
                              className="inline-flex min-h-[34px] items-center rounded-lg border border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ss-text-secondary)] transition hover:border-[var(--ss-cyan)]/50 hover:text-[var(--ss-cyan)]"
                            >
                              Log study
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(item.exam)}
                              aria-label={`Edit ${item.exam.name}`}
                              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[var(--ss-border)] text-[var(--ss-text-secondary)] transition hover:border-[var(--ss-cobalt)]/50 hover:text-[var(--ss-text-primary)]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRequestDeleteExam(item.exam)}
                              aria-label={`Delete ${item.exam.name}`}
                              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[var(--ss-border)] text-[var(--ss-text-secondary)] transition hover:border-[var(--ss-danger)]/50 hover:text-[var(--ss-danger)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Passed Exams Section */}
          {passedCountdowns.length > 0 && (
            <section aria-label="Passed exams archive" className="ss-glass p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[var(--ss-text-muted)]" aria-hidden="true" />
                <h2 className="font-editorial text-lg font-semibold text-[var(--ss-text-primary)]">
                  Passed exams ({passedCountdowns.length})
                </h2>
              </div>
              <p className="mt-1 text-xs text-[var(--ss-text-secondary)]">
                These exam dates are in the past. You can reschedule or remove them anytime.
              </p>

              <ul className="mt-4 space-y-2.5">
                {passedCountdowns.map((item) => (
                  <li
                    key={item.exam.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ss-border)] bg-[var(--ss-bg-surface)]/50 px-4 py-3 opacity-85"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--ss-text-primary)]">
                        {item.exam.name}
                      </p>
                      <p className="text-xs text-[var(--ss-text-muted)]">
                        {item.exam.subject} · {formatDisplayDate(item.exam.date)} ·{' '}
                        <span className="font-medium text-[var(--ss-text-secondary)]">
                          {item.statusLabel}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item.exam)}
                        aria-label={`Reschedule ${item.exam.name}`}
                        className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[var(--ss-border)] text-[var(--ss-text-secondary)] hover:text-[var(--ss-text-primary)]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteExam(item.exam)}
                        aria-label={`Delete ${item.exam.name}`}
                        className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[var(--ss-border)] text-[var(--ss-text-secondary)] hover:text-[var(--ss-danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
