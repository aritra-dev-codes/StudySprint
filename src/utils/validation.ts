import { ConfidenceLevel, StudyEntryInput, ValidationErrors } from '../types/study';
import { getTodayLocalDate, isFutureLocalDate, isValidDateString } from './dateUtils';

/**
 * Normalizes whitespace in subject names so accidental leading, trailing,
 * or repeated spaces do not create duplicate subject categories.
 */
export function normalizeSubjectName(raw: string, existingSubjects: string[] = []): string {
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  if (!collapsed) return '';

  // Reuse existing canonical casing if the same subject already exists
  const matched = existingSubjects.find(
    (subject) => subject.trim().toLowerCase() === collapsed.toLowerCase(),
  );
  return matched ? matched.trim().replace(/\s+/g, ' ') : collapsed;
}

export function normalizeTopic(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export interface StudyEntryValidationResult {
  isValid: boolean;
  errors: ValidationErrors;
  sanitized?: {
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceLevel;
  };
}

/**
 * Centralized validation for adding and editing study entries (F1 & F3).
 */
export function validateStudyEntry(
  input: StudyEntryInput,
  existingSubjects: string[] = [],
  todayStr: string = getTodayLocalDate(),
): StudyEntryValidationResult {
  const errors: ValidationErrors = {};

  // 1. Date validation
  const dateTrimmed = typeof input.date === 'string' ? input.date.trim() : '';
  if (!dateTrimmed) {
    errors.date = 'Please select a study date.';
  } else if (!isValidDateString(dateTrimmed)) {
    errors.date = 'Please enter a valid calendar date (YYYY-MM-DD).';
  } else if (isFutureLocalDate(dateTrimmed, todayStr)) {
    errors.date = 'Future dates are not allowed for completed study sessions.';
  }

  // 2. Subject validation
  const normalizedSubject = normalizeSubjectName(String(input.subject ?? ''), existingSubjects);
  if (!normalizedSubject) {
    errors.subject = 'Please enter or select a subject.';
  } else if (normalizedSubject.length > 60) {
    errors.subject = 'Subject name must be 60 characters or fewer.';
  }

  // 3. Topic validation
  const normalizedTopic = normalizeTopic(String(input.topic ?? ''));
  if (!normalizedTopic) {
    errors.topic = 'Please describe the topic you studied.';
  } else if (normalizedTopic.length > 120) {
    errors.topic = 'Topic description must be 120 characters or fewer.';
  }

  // 4. Minutes studied validation (strict positive integer)
  const rawMinutes = String(input.minutes ?? '').trim();
  let parsedMinutes = NaN;
  if (!rawMinutes) {
    errors.minutes = 'Please enter a valid number of study minutes.';
  } else if (!/^\d+$/.test(rawMinutes)) {
    errors.minutes = 'Please enter a valid whole number of study minutes.';
  } else {
    parsedMinutes = Number.parseInt(rawMinutes, 10);
    if (!Number.isSafeInteger(parsedMinutes) || parsedMinutes <= 0) {
      errors.minutes = 'Study minutes must be greater than zero.';
    } else if (parsedMinutes > 1440) {
      errors.minutes = 'A single study session cannot exceed 1,440 minutes (24 hours).';
    }
  }

  // 5. Confidence validation (1 to 5 integer)
  const conf = Number(input.confidence);
  if (!Number.isInteger(conf) || conf < 1 || conf > 5) {
    errors.confidence = 'Please select a confidence rating from 1 to 5.';
  }

  const isValid = Object.keys(errors).length === 0;
  if (!isValid) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors: {},
    sanitized: {
      date: dateTrimmed,
      subject: normalizedSubject,
      topic: normalizedTopic,
      minutes: parsedMinutes,
      confidence: conf as ConfidenceLevel,
    },
  };
}

/**
 * Validates weekly study goal target in hours (F5).
 */
export function validateWeeklyGoal(rawValue: string | number): {
  isValid: boolean;
  error?: string;
  hours?: number;
} {
  const text = String(rawValue ?? '').trim();
  if (!text) {
    return { isValid: false, error: 'Please enter a weekly goal in hours.' };
  }
  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return { isValid: false, error: 'Enter a positive number of hours (for example, 10 or 12.5).' };
  }
  const value = Number.parseFloat(text);
  if (!Number.isFinite(value) || value <= 0) {
    return { isValid: false, error: 'Weekly study goal must be greater than 0 hours.' };
  }
  if (value > 112) {
    return { isValid: false, error: 'Please enter a realistic target of 112 hours or fewer per week.' };
  }
  return { isValid: true, hours: Math.round(value * 100) / 100 };
}

/**
 * Validates date range filter inputs (F4).
 */
export function validateDateRange(startDate: string, endDate: string): string | null {
  if (startDate && !isValidDateString(startDate)) {
    return 'Start date is not a valid date.';
  }
  if (endDate && !isValidDateString(endDate)) {
    return 'End date is not a valid date.';
  }
  if (startDate && endDate && startDate > endDate) {
    return 'Start date cannot be later than end date.';
  }
  return null;
}
