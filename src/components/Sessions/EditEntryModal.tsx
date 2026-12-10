import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { StudyEntry, StudyEntryInput, ValidationErrors } from '../../types/study';
import { StudyEntryForm } from './StudyEntryForm';

interface EditEntryModalProps {
  entry: StudyEntry | null;
  subjectSuggestions: string[];
  allKnownSubjects: string[];
  todayStr: string;
  onSave: (id: string, input: StudyEntryInput) => { ok: boolean; errors?: ValidationErrors };
  onClose: () => void;
}

export function EditEntryModal({
  entry,
  subjectSuggestions,
  allKnownSubjects,
  todayStr,
  onSave,
  onClose,
}: EditEntryModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!entry) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [entry, onClose]);

  if (!entry) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#070B14]/70 p-4 backdrop-blur-[4px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-entry-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ss-animate-modal my-auto w-full max-w-xl rounded-[22px] border border-[var(--ss-border-strong)] bg-[var(--ss-bg-surface)] p-5 shadow-[var(--ss-shadow-modal)] sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-[var(--ss-border)] pb-4">
          <div>
            <h2
              id="edit-entry-modal-title"
              className="font-editorial text-xl font-semibold text-[var(--ss-text-primary)]"
            >
              Edit study session
            </h2>
            <p className="mt-1 text-xs text-[var(--ss-text-secondary)]">
              Update any field below. All dashboard totals, charts, and alerts recalculate immediately.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close edit dialog"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1.5 text-[var(--ss-text-muted)] transition-colors hover:bg-[var(--ss-bg-elevated)] hover:text-[var(--ss-text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <StudyEntryForm
          key={entry.id}
          subjectSuggestions={subjectSuggestions}
          allKnownSubjects={allKnownSubjects}
          todayStr={todayStr}
          initialValues={{
            date: entry.date,
            subject: entry.subject,
            topic: entry.topic,
            minutes: entry.minutes,
            confidence: entry.confidence,
          }}
          submitLabel="Save changes"
          idPrefix="edit-study-form"
          onSubmit={(input) => {
            const result = onSave(entry.id, input);
            if (result.ok) {
              onClose();
            }
            return result;
          }}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}
