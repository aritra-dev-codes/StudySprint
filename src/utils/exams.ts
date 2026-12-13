import {
  ExamCountdownStatus,
  ExamCountdownView,
  ExamInput,
  ExamItem,
  ExamValidationErrors,
} from '../types/study';
import {
  daysBetweenLocalDates,
  getTodayLocalDate,
  isValidDateString,
  shiftLocalDate,
} from './dateUtils';
import { StorageLike } from './storage';

export const EXAM_STORAGE_KEYS = {
  EXAMS: 'studysprint_v1_exams',
  INITIALIZED: 'studysprint_v1_exams_initialized',
  CORRUPT_BACKUP: 'studysprint_v1_corrupt_exams_backup',
} as const;

export const DEFAULT_EXAM_REMINDER_DAYS = 7;
export const MIN_EXAM_REMINDER_DAYS = 0;
export const MAX_EXAM_REMINDER_DAYS = 90;

export interface ExamStorageResult {
  exams: ExamItem[];
  initialized: boolean;
  recoveredFromError: boolean;
  errorMessage: string | null;
}

function getStorage(override?: StorageLike | null): StorageLike | null {
  if (override !== undefined) return override;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function generateExamId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `exam_${crypto.randomUUID()}`;
  }
  return `exam_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeExamText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function resolveExamSubjectCase(rawSubject: string, existingSubjects: string[]): string {
  const cleaned = normalizeExamText(rawSubject);
  const existing = existingSubjects.find((item) => item.toLowerCase() === cleaned.toLowerCase());
  return existing ?? cleaned;
}

export function validateExamInput(
  input: ExamInput,
  existingSubjects: string[] = []
): {
  valid: boolean;
  errors: ExamValidationErrors;
  sanitized?: {
    name: string;
    subject: string;
    date: string;
    reminderDaysBefore: number;
    notes?: string;
  };
} {
  const errors: ExamValidationErrors = {};

  const name = normalizeExamText(input.name ?? '');
  if (!name) {
    errors.name = 'Please enter an exam name (for example, Physics Unit Test).';
  } else if (name.length < 2) {
    errors.name = 'Exam name must be at least 2 characters.';
  } else if (name.length > 80) {
    errors.name = 'Exam name must be 80 characters or fewer.';
  }

  const subject = resolveExamSubjectCase(input.subject ?? '', existingSubjects);
  if (!subject) {
    errors.subject = 'Please enter or select a subject.';
  } else if (subject.length < 2) {
    errors.subject = 'Subject must be at least 2 characters.';
  } else if (subject.length > 60) {
    errors.subject = 'Subject must be 60 characters or fewer.';
  }

  const date = typeof input.date === 'string' ? input.date.trim() : '';
  if (!date) {
    errors.date = 'Please select an exam date.';
  } else if (!isValidDateString(date)) {
    errors.date = 'Please enter a valid calendar date (YYYY-MM-DD).';
  } else {
    const year = Number(date.slice(0, 4));
    if (year < 2000 || year > 2100) {
      errors.date = 'Please choose an exam date between 2000 and 2100.';
    }
  }

  const rawReminder =
    typeof input.reminderDaysBefore === 'string'
      ? input.reminderDaysBefore.trim()
      : String(input.reminderDaysBefore ?? '');
  const parsedReminder = Number(rawReminder);
  if (rawReminder === '' || !Number.isFinite(parsedReminder)) {
    errors.reminderDaysBefore = 'Enter a whole number of reminder days.';
  } else if (!Number.isInteger(parsedReminder)) {
    errors.reminderDaysBefore = 'Reminder window must be a whole number of days.';
  } else if (parsedReminder < MIN_EXAM_REMINDER_DAYS || parsedReminder > MAX_EXAM_REMINDER_DAYS) {
    errors.reminderDaysBefore = `Reminder window must be between ${MIN_EXAM_REMINDER_DAYS} and ${MAX_EXAM_REMINDER_DAYS} days.`;
  }

  const notes = normalizeExamText(input.notes ?? '');
  if (notes.length > 160) {
    errors.notes = 'Notes must be 160 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      name,
      subject,
      date,
      reminderDaysBefore: parsedReminder,
      notes: notes || undefined,
    },
  };
}

/**
 * Evaluates an exam relative to today's local calendar date (YYYY-MM-DD).
 * Never uses UTC conversion or wall-clock hours so countdown numbers are exact across timezones & DST.
 */
export function evaluateExamCountdown(
  exam: ExamItem,
  todayStr: string = getTodayLocalDate()
): ExamCountdownView {
  const daysRemaining = daysBetweenLocalDates(todayStr, exam.date);

  let status: ExamCountdownStatus;
  let statusLabel: string;
  let urgencyMessage: string;

  if (daysRemaining === 0) {
    status = 'today';
    statusLabel = 'Exam today';
    urgencyMessage = 'Scheduled for today. Focus on calm recall and key formulas.';
  } else if (daysRemaining < 0) {
    const elapsed = Math.abs(daysRemaining);
    status = 'passed';
    statusLabel = elapsed === 1 ? 'Passed yesterday' : `Passed ${elapsed} days ago`;
    urgencyMessage = 'This exam date has passed. Update the date or remove it when ready.';
  } else if (exam.reminderDaysBefore > 0 && daysRemaining <= exam.reminderDaysBefore) {
    status = 'reminder';
    statusLabel =
      daysRemaining === 1 ? 'Tomorrow · Reminder active' : `${daysRemaining} days · Reminder active`;
    urgencyMessage =
      daysRemaining === 1
        ? 'Final day before this exam — prioritize quick active-recall review.'
        : `Within your ${exam.reminderDaysBefore}-day reminder window. Keep revision steady.`;
  } else {
    status = 'upcoming';
    statusLabel = daysRemaining === 1 ? 'In 1 day' : `In ${daysRemaining} days`;
    urgencyMessage =
      exam.reminderDaysBefore > 0
        ? `Reminder activates ${exam.reminderDaysBefore} ${
            exam.reminderDaysBefore === 1 ? 'day' : 'days'
          } before exam day.`
        : 'Upcoming exam on your schedule.';
  }

  return {
    exam,
    daysRemaining,
    status,
    statusLabel,
    urgencyMessage,
  };
}

/**
 * Sorts upcoming & today exams chronologically (soonest first), followed by passed exams (most recent first).
 */
export function sortExamCountdowns(
  exams: ExamItem[],
  todayStr: string = getTodayLocalDate()
): ExamCountdownView[] {
  const evaluated = exams.map((exam) => evaluateExamCountdown(exam, todayStr));

  const upcoming = evaluated
    .filter((item) => item.daysRemaining >= 0)
    .sort((a, b) => {
      if (a.daysRemaining !== b.daysRemaining) {
        return a.daysRemaining - b.daysRemaining;
      }
      return a.exam.name.localeCompare(b.exam.name);
    });

  const passed = evaluated
    .filter((item) => item.daysRemaining < 0)
    .sort((a, b) => {
      if (a.daysRemaining !== b.daysRemaining) {
        return b.daysRemaining - a.daysRemaining;
      }
      return a.exam.name.localeCompare(b.exam.name);
    });

  return [...upcoming, ...passed];
}

export function getNearestUpcomingExam(countdowns: ExamCountdownView[]): ExamCountdownView | null {
  return countdowns.find((item) => item.daysRemaining >= 0) ?? null;
}

/**
 * Fictional sample exams anchored to today's local date for immediate demonstration.
 */
export function createSampleExams(todayStr: string = getTodayLocalDate()): ExamItem[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'sample_exam_physics_unit',
      name: 'Physics Unit Assessment',
      subject: 'Physics',
      date: shiftLocalDate(todayStr, 5),
      reminderDaysBefore: 7,
      notes: 'Focus on kinematics graphs and Newton’s laws problem sets.',
      createdAt: nowIso,
      isSample: true,
    },
    {
      id: 'sample_exam_math_midterm',
      name: 'Calculus Midterm',
      subject: 'Mathematics',
      date: shiftLocalDate(todayStr, 14),
      reminderDaysBefore: 10,
      notes: 'Derivatives, chain rule, and integration by substitution.',
      createdAt: nowIso,
      isSample: true,
    },
    {
      id: 'sample_exam_cs_practical',
      name: 'Algorithms Lab Practical',
      subject: 'Computer Science',
      date: shiftLocalDate(todayStr, 26),
      reminderDaysBefore: 14,
      notes: 'Graph traversal, recursion complexity, and binary trees.',
      createdAt: nowIso,
      isSample: true,
    },
  ];
}

function sanitizeStoredExam(raw: unknown): ExamItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;

  if (typeof candidate.id !== 'string' || !candidate.id.trim()) return null;
  const name = typeof candidate.name === 'string' ? normalizeExamText(candidate.name) : '';
  const subject = typeof candidate.subject === 'string' ? normalizeExamText(candidate.subject) : '';
  const date = typeof candidate.date === 'string' ? candidate.date.trim() : '';

  if (!name || name.length > 80 || !subject || subject.length > 60 || !isValidDateString(date)) {
    return null;
  }

  const rawReminder = Number(candidate.reminderDaysBefore);
  const reminderDaysBefore =
    Number.isInteger(rawReminder) &&
    rawReminder >= MIN_EXAM_REMINDER_DAYS &&
    rawReminder <= MAX_EXAM_REMINDER_DAYS
      ? rawReminder
      : DEFAULT_EXAM_REMINDER_DAYS;

  const notes =
    typeof candidate.notes === 'string' ? normalizeExamText(candidate.notes).slice(0, 160) : '';

  return {
    id: candidate.id.trim(),
    name,
    subject,
    date,
    reminderDaysBefore,
    notes: notes || undefined,
    createdAt:
      typeof candidate.createdAt === 'string' && !Number.isNaN(Date.parse(candidate.createdAt))
        ? candidate.createdAt
        : new Date().toISOString(),
    updatedAt:
      typeof candidate.updatedAt === 'string' && !Number.isNaN(Date.parse(candidate.updatedAt))
        ? candidate.updatedAt
        : undefined,
    isSample: Boolean(candidate.isSample),
  };
}

export function loadExamsFromStorage(storageOverride?: StorageLike | null): ExamStorageResult {
  const storage = getStorage(storageOverride);
  if (!storage) {
    return {
      exams: [],
      initialized: false,
      recoveredFromError: false,
      errorMessage: 'Browser storage is unavailable. Exams will not persist after refresh.',
    };
  }

  const initialized = storage.getItem(EXAM_STORAGE_KEYS.INITIALIZED) === 'true';
  const raw = storage.getItem(EXAM_STORAGE_KEYS.EXAMS);

  if (raw === null) {
    return {
      exams: [],
      initialized,
      recoveredFromError: false,
      errorMessage: null,
    };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Stored exams payload is not an array');
    }

    const seenIds = new Set<string>();
    const validExams: ExamItem[] = [];
    let droppedCount = 0;

    for (const item of parsed) {
      const sanitized = sanitizeStoredExam(item);
      if (sanitized && !seenIds.has(sanitized.id)) {
        seenIds.add(sanitized.id);
        validExams.push(sanitized);
      } else {
        droppedCount += 1;
      }
    }

    if (droppedCount > 0) {
      try {
        storage.setItem(EXAM_STORAGE_KEYS.EXAMS, JSON.stringify(validExams));
      } catch {
        // Ignore write error during recovery
      }
    }

    return {
      exams: validExams,
      initialized: true,
      recoveredFromError: droppedCount > 0,
      errorMessage:
        droppedCount > 0
          ? `Recovered saved exams and skipped ${droppedCount} corrupted ${
              droppedCount === 1 ? 'record' : 'records'
            }.`
          : null,
    };
  } catch {
    try {
      storage.setItem(EXAM_STORAGE_KEYS.CORRUPT_BACKUP, raw);
      storage.setItem(EXAM_STORAGE_KEYS.EXAMS, JSON.stringify([]));
      storage.setItem(EXAM_STORAGE_KEYS.INITIALIZED, 'true');
    } catch {
      // Ignore write error during recovery
    }

    return {
      exams: [],
      initialized: true,
      recoveredFromError: true,
      errorMessage: 'Corrupted exam data was backed up and safely reset.',
    };
  }
}

export function saveExamsToStorage(exams: ExamItem[], storageOverride?: StorageLike | null): boolean {
  const storage = getStorage(storageOverride);
  if (!storage) return false;

  try {
    storage.setItem(EXAM_STORAGE_KEYS.EXAMS, JSON.stringify(exams));
    storage.setItem(EXAM_STORAGE_KEYS.INITIALIZED, 'true');
    return true;
  } catch {
    return false;
  }
}
