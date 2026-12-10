import {
  ConfidenceLevel,
  DEFAULT_SUBJECT_SUGGESTIONS,
  StorageStatus,
  StudyEntry,
  StudySettings,
} from '../types/study';
import { isValidDateString } from './dateUtils';
import { normalizeSubjectName, normalizeTopic } from './validation';

export const STORAGE_SCHEMA_VERSION = 1;

export const STORAGE_KEYS = {
  ENTRIES: 'studysprint_v1_entries',
  SETTINGS: 'studysprint_v1_settings',
  INITIALIZED: 'studysprint_v1_initialized',
  BACKUP_CORRUPT_ENTRIES: 'studysprint_v1_corrupt_entries_backup',
  BACKUP_CORRUPT_SETTINGS: 'studysprint_v1_corrupt_settings_backup',
} as const;

export const DEFAULT_SETTINGS: StudySettings = {
  weeklyGoalHours: 10,
  subjectSuggestions: [...DEFAULT_SUBJECT_SUGGESTIONS],
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getSafeStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probeKey = '__studysprint_storage_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidStoredEntry(item: unknown): item is StudyEntry {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  const conf = candidate.confidence;
  const subject = typeof candidate.subject === 'string' ? normalizeTopic(candidate.subject) : '';
  const topic = typeof candidate.topic === 'string' ? normalizeTopic(candidate.topic) : '';

  return (
    typeof candidate.id === 'string' &&
    candidate.id.trim().length > 0 &&
    typeof candidate.date === 'string' &&
    isValidDateString(candidate.date) &&
    subject.length > 0 &&
    subject.length <= 60 &&
    topic.length > 0 &&
    topic.length <= 120 &&
    typeof candidate.minutes === 'number' &&
    Number.isSafeInteger(candidate.minutes) &&
    candidate.minutes > 0 &&
    candidate.minutes <= 1440 &&
    typeof conf === 'number' &&
    Number.isInteger(conf) &&
    conf >= 1 &&
    conf <= 5 &&
    typeof candidate.createdAt === 'string' &&
    candidate.createdAt.trim().length > 0
  );
}

export function generateUniqueId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `entry-${crypto.randomUUID()}`;
  }
  return `entry-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface LoadStorageResult {
  entries: StudyEntry[];
  settings: StudySettings;
  isFirstRun: boolean;
  status: StorageStatus;
}

/**
 * Safely loads, validates, and normalizes entries and settings from browser localStorage.
 * Handles missing keys, invalid JSON, malformed entries, and duplicate IDs gracefully.
 * Never silently overwrites corrupted raw data without saving a local backup first.
 */
export function loadFromStorage(storageOverride?: StorageLike | null): LoadStorageResult {
  const storage = storageOverride !== undefined ? storageOverride : getSafeStorage();
  if (!storage) {
    return {
      entries: [],
      settings: {
        weeklyGoalHours: DEFAULT_SETTINGS.weeklyGoalHours,
        subjectSuggestions: [...DEFAULT_SUBJECT_SUGGESTIONS],
      },
      isFirstRun: false,
      status: {
        available: false,
        recoveredFromError: false,
        errorMessage: 'Browser localStorage is unavailable. Records will stay in memory for this session only.',
      },
    };
  }

  let recoveredFromError = false;
  let errorMessage: string | null = null;
  const isFirstRun = storage.getItem(STORAGE_KEYS.INITIALIZED) !== 'true';

  // 1. Load & sanitize study entries
  let entries: StudyEntry[] = [];
  const rawEntries = storage.getItem(STORAGE_KEYS.ENTRIES);
  if (rawEntries !== null) {
    try {
      const parsed: unknown = JSON.parse(rawEntries);
      if (Array.isArray(parsed)) {
        const validEntries: StudyEntry[] = [];
        const seenIds = new Set<string>();
        const canonicalSubjects: string[] = [...DEFAULT_SUBJECT_SUGGESTIONS];
        let skippedCount = 0;

        for (const item of parsed) {
          if (isValidStoredEntry(item)) {
            const cleanId = item.id.trim();
            if (seenIds.has(cleanId)) {
              skippedCount += 1;
              continue;
            }
            seenIds.add(cleanId);

            const normalizedSubject = normalizeSubjectName(item.subject, canonicalSubjects);
            if (!canonicalSubjects.some((s) => s.toLowerCase() === normalizedSubject.toLowerCase())) {
              canonicalSubjects.push(normalizedSubject);
            }

            validEntries.push({
              id: cleanId,
              date: item.date.trim(),
              subject: normalizedSubject,
              topic: normalizeTopic(item.topic),
              minutes: item.minutes,
              confidence: item.confidence as ConfidenceLevel,
              createdAt: item.createdAt.trim(),
              updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt.trim() : undefined,
              isSample: Boolean(item.isSample),
            });
          } else {
            skippedCount += 1;
          }
        }

        entries = validEntries;
        if (skippedCount > 0) {
          recoveredFromError = true;
          errorMessage = `Skipped ${skippedCount} invalid or duplicate stored record(s) while preserving ${validEntries.length} valid record(s).`;
        }
      } else {
        throw new Error('Stored entries value is not an array.');
      }
    } catch {
      recoveredFromError = true;
      errorMessage =
        'Stored study history contained unreadable JSON. A raw backup was preserved locally; you can reset sample data or start fresh.';
      try {
        storage.setItem(STORAGE_KEYS.BACKUP_CORRUPT_ENTRIES, rawEntries);
      } catch {
        // Ignore quota error on backup write
      }
      entries = [];
    }
  }

  // 2. Load & sanitize settings
  let settings: StudySettings = {
    weeklyGoalHours: DEFAULT_SETTINGS.weeklyGoalHours,
    subjectSuggestions: [...DEFAULT_SUBJECT_SUGGESTIONS],
  };
  const rawSettings = storage.getItem(STORAGE_KEYS.SETTINGS);
  if (rawSettings !== null) {
    try {
      const parsed: unknown = JSON.parse(rawSettings);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const record = parsed as Record<string, unknown>;
        const goal =
          typeof record.weeklyGoalHours === 'number' &&
          Number.isFinite(record.weeklyGoalHours) &&
          record.weeklyGoalHours >= 0 &&
          record.weeklyGoalHours <= 112
            ? Math.round(record.weeklyGoalHours * 100) / 100
            : DEFAULT_SETTINGS.weeklyGoalHours;

        const suggestions: string[] = [];
        if (Array.isArray(record.subjectSuggestions)) {
          for (const rawItem of record.subjectSuggestions) {
            if (typeof rawItem !== 'string') continue;
            const clean = normalizeTopic(rawItem);
            if (
              clean.length > 0 &&
              clean.length <= 60 &&
              !suggestions.some((existing) => existing.toLowerCase() === clean.toLowerCase())
            ) {
              suggestions.push(clean);
            }
          }
        }

        settings = {
          weeklyGoalHours: goal,
          subjectSuggestions: suggestions.length > 0 ? suggestions : [...DEFAULT_SUBJECT_SUGGESTIONS],
        };
      } else {
        throw new Error('Stored settings value is not an object.');
      }
    } catch {
      recoveredFromError = true;
      try {
        storage.setItem(STORAGE_KEYS.BACKUP_CORRUPT_SETTINGS, rawSettings);
      } catch {
        // Ignore quota error
      }
      if (!errorMessage) {
        errorMessage = 'Stored settings were unreadable and restored to default values.';
      }
    }
  }

  return {
    entries,
    settings,
    isFirstRun,
    status: {
      available: true,
      recoveredFromError,
      errorMessage,
    },
  };
}

export function saveEntriesToStorage(
  entries: StudyEntry[],
  storageOverride?: StorageLike | null,
): { ok: boolean; error?: string } {
  const storage = storageOverride !== undefined ? storageOverride : getSafeStorage();
  if (!storage) {
    return { ok: false, error: 'Browser storage is unavailable.' };
  }
  try {
    storage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
    storage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Unable to save records to browser storage (storage quota may be full).',
    };
  }
}

export function saveSettingsToStorage(
  settings: StudySettings,
  storageOverride?: StorageLike | null,
): { ok: boolean; error?: string } {
  const storage = storageOverride !== undefined ? storageOverride : getSafeStorage();
  if (!storage) {
    return { ok: false, error: 'Browser storage is unavailable.' };
  }
  try {
    storage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    storage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to save settings to browser storage.' };
  }
}

export function markInitializedInStorage(storageOverride?: StorageLike | null): void {
  const storage = storageOverride !== undefined ? storageOverride : getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
  } catch {
    // Ignore
  }
}
