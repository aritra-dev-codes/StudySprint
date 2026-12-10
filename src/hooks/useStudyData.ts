import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SUBJECT_SUGGESTIONS,
  StorageStatus,
  StudyEntry,
  StudyEntryInput,
  StudySettings,
} from '../types/study';
import {
  calculateAverageConfidence,
  calculateDailyActivity,
  calculateStudyStreak,
  calculateSubjectStats,
  calculateTotalMinutes,
  calculateWeeklyGoalSummary,
  findWeakestSubjects,
  generateSmartAlerts,
  getRecentlyStudiedSubjects,
  getRollingWeekEntries,
  getUniqueSubjects,
  sortEntriesNewestFirst,
} from '../utils/analytics';
import { getTodayLocalDate } from '../utils/dateUtils';
import { createSampleEntries } from '../utils/sampleData';
import {
  DEFAULT_SETTINGS,
  generateUniqueId,
  loadFromStorage,
  markInitializedInStorage,
  saveEntriesToStorage,
  saveSettingsToStorage,
} from '../utils/storage';
import { normalizeSubjectName, validateStudyEntry, validateWeeklyGoal } from '../utils/validation';

export function useStudyData() {
  const [entries, setEntries] = useState<StudyEntry[]>([]);
  const [settings, setSettings] = useState<StudySettings>(DEFAULT_SETTINGS);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>({
    available: true,
    recoveredFromError: false,
    errorMessage: null,
  });
  const [isFirstRunPromptVisible, setIsFirstRunPromptVisible] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Track today's local date and refresh if browser crosses midnight while open
  const [todayStr, setTodayStr] = useState<string>(() => getTodayLocalDate());

  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = getTodayLocalDate();
      setTodayStr((prev) => (prev === current ? prev : current));
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  // Load persisted state once on startup
  useEffect(() => {
    const loaded = loadFromStorage();
    setStorageStatus(loaded.status);
    setSettings(loaded.settings);

    if (loaded.isFirstRun && loaded.entries.length === 0 && !loaded.status.recoveredFromError) {
      // First-run experience: show explicit banner while preloading clearly marked fictional sample data
      const sample = createSampleEntries(getTodayLocalDate());
      setEntries(sample);
      saveEntriesToStorage(sample);
      saveSettingsToStorage(loaded.settings);
      setIsFirstRunPromptVisible(true);
    } else {
      setEntries(loaded.entries);
      if (loaded.isFirstRun) {
        markInitializedInStorage();
      }
    }
    setHydrated(true);
  }, []);

  const allKnownSubjects = useMemo(
    () => getUniqueSubjects(entries, settings.subjectSuggestions),
    [entries, settings.subjectSuggestions],
  );

  const sortedEntries = useMemo(() => sortEntriesNewestFirst(entries), [entries]);
  const weeklyEntries = useMemo(() => getRollingWeekEntries(entries, todayStr), [entries, todayStr]);
  const weeklyMinutes = useMemo(() => calculateTotalMinutes(weeklyEntries), [weeklyEntries]);
  const weeklyAverageConfidence = useMemo(
    () => calculateAverageConfidence(weeklyEntries),
    [weeklyEntries],
  );
  const weeklySubjectStats = useMemo(() => calculateSubjectStats(weeklyEntries), [weeklyEntries]);
  const allTimeSubjectStats = useMemo(() => calculateSubjectStats(entries), [entries]);
  const weakestSubjects = useMemo(() => findWeakestSubjects(weeklyEntries), [weeklyEntries]);
  const dailyActivity = useMemo(
    () => calculateDailyActivity(entries, todayStr),
    [entries, todayStr],
  );
  const goalSummary = useMemo(
    () => calculateWeeklyGoalSummary(entries, settings.weeklyGoalHours, todayStr),
    [entries, settings.weeklyGoalHours, todayStr],
  );
  const allTimeMinutes = useMemo(() => calculateTotalMinutes(entries), [entries]);
  const smartAlerts = useMemo(
    () => generateSmartAlerts(entries, settings.weeklyGoalHours, todayStr),
    [entries, settings.weeklyGoalHours, todayStr],
  );
  const recentlyStudiedSubjects = useMemo(
    () => getRecentlyStudiedSubjects(entries, todayStr),
    [entries, todayStr],
  );
  const studyStreak = useMemo(
    () => calculateStudyStreak(entries, todayStr),
    [entries, todayStr],
  );

  const addEntry = useCallback(
    (input: StudyEntryInput) => {
      const validation = validateStudyEntry(input, allKnownSubjects, todayStr);
      if (!validation.isValid || !validation.sanitized) {
        return { ok: false as const, errors: validation.errors };
      }

      const newRecord: StudyEntry = {
        id: generateUniqueId(),
        ...validation.sanitized,
        createdAt: new Date().toISOString(),
        isSample: false,
      };

      const nextEntries = [newRecord, ...entries];
      const persisted = saveEntriesToStorage(nextEntries);
      setEntries(nextEntries);
      if (!persisted.ok && persisted.error) {
        setStorageStatus((prev) => ({ ...prev, errorMessage: persisted.error ?? prev.errorMessage }));
      }

      return { ok: true as const, entry: newRecord, persisted: persisted.ok };
    },
    [allKnownSubjects, entries, todayStr],
  );

  const updateEntry = useCallback(
    (id: string, input: StudyEntryInput) => {
      const target = entries.find((entry) => entry.id === id);
      if (!target) {
        return { ok: false as const, errors: { topic: 'Record could not be found.' } };
      }

      const validation = validateStudyEntry(input, allKnownSubjects, todayStr);
      if (!validation.isValid || !validation.sanitized) {
        return { ok: false as const, errors: validation.errors };
      }

      const updatedRecord: StudyEntry = {
        ...target,
        ...validation.sanitized,
        updatedAt: new Date().toISOString(),
      };

      const nextEntries = entries.map((entry) => (entry.id === id ? updatedRecord : entry));
      const persisted = saveEntriesToStorage(nextEntries);
      setEntries(nextEntries);
      if (!persisted.ok && persisted.error) {
        setStorageStatus((prev) => ({ ...prev, errorMessage: persisted.error ?? prev.errorMessage }));
      }

      return { ok: true as const, entry: updatedRecord, persisted: persisted.ok };
    },
    [allKnownSubjects, entries, todayStr],
  );

  const deleteEntry = useCallback(
    (id: string) => {
      const exists = entries.some((entry) => entry.id === id);
      if (!exists) return { ok: false as const };

      const nextEntries = entries.filter((entry) => entry.id !== id);
      const persisted = saveEntriesToStorage(nextEntries);
      setEntries(nextEntries);
      if (!persisted.ok && persisted.error) {
        setStorageStatus((prev) => ({ ...prev, errorMessage: persisted.error ?? prev.errorMessage }));
      }

      return { ok: true as const, persisted: persisted.ok };
    },
    [entries],
  );

  const updateWeeklyGoal = useCallback(
    (rawHours: string | number) => {
      const validation = validateWeeklyGoal(rawHours);
      if (!validation.isValid || validation.hours === undefined) {
        return { ok: false as const, error: validation.error ?? 'Invalid weekly goal.' };
      }

      const nextSettings: StudySettings = {
        ...settings,
        weeklyGoalHours: validation.hours,
      };
      const persisted = saveSettingsToStorage(nextSettings);
      setSettings(nextSettings);
      if (!persisted.ok && persisted.error) {
        setStorageStatus((prev) => ({ ...prev, errorMessage: persisted.error ?? prev.errorMessage }));
      }
      return { ok: true as const, hours: validation.hours, persisted: persisted.ok };
    },
    [settings],
  );

  const clearWeeklyGoal = useCallback(() => {
    const nextSettings: StudySettings = {
      ...settings,
      weeklyGoalHours: 0,
    };
    const persisted = saveSettingsToStorage(nextSettings);
    setSettings(nextSettings);
    if (!persisted.ok && persisted.error) {
      setStorageStatus((prev) => ({ ...prev, errorMessage: persisted.error ?? prev.errorMessage }));
    }
  }, [settings]);

  const addSubjectSuggestion = useCallback(
    (rawSubject: string) => {
      const normalized = normalizeSubjectName(rawSubject, settings.subjectSuggestions);
      if (!normalized) {
        return { ok: false as const, error: 'Please enter a subject name.' };
      }
      if (normalized.length > 60) {
        return { ok: false as const, error: 'Subject name must be 60 characters or fewer.' };
      }
      const alreadyExists = settings.subjectSuggestions.some(
        (s) => s.toLowerCase() === normalized.toLowerCase(),
      );
      if (alreadyExists) {
        return { ok: false as const, error: `${normalized} is already in your subject suggestions.` };
      }

      const nextSettings: StudySettings = {
        ...settings,
        subjectSuggestions: [...settings.subjectSuggestions, normalized],
      };
      saveSettingsToStorage(nextSettings);
      setSettings(nextSettings);
      return { ok: true as const, subject: normalized };
    },
    [settings],
  );

  const removeSubjectSuggestion = useCallback(
    (subjectToRemove: string) => {
      const nextList = settings.subjectSuggestions.filter((s) => s !== subjectToRemove);
      const nextSettings: StudySettings = {
        ...settings,
        subjectSuggestions: nextList,
      };
      saveSettingsToStorage(nextSettings);
      setSettings(nextSettings);
    },
    [settings],
  );

  const restoreDefaultSubjects = useCallback(() => {
    const nextSettings: StudySettings = {
      ...settings,
      subjectSuggestions: [...DEFAULT_SUBJECT_SUGGESTIONS],
    };
    saveSettingsToStorage(nextSettings);
    setSettings(nextSettings);
  }, [settings]);

  const resetDemoData = useCallback(() => {
    const sample = createSampleEntries(todayStr);
    const defaultSettings: StudySettings = {
      weeklyGoalHours: DEFAULT_SETTINGS.weeklyGoalHours,
      subjectSuggestions: [...DEFAULT_SUBJECT_SUGGESTIONS],
    };
    saveEntriesToStorage(sample);
    saveSettingsToStorage(defaultSettings);
    setEntries(sample);
    setSettings(defaultSettings);
    setIsFirstRunPromptVisible(false);
    return sample.length;
  }, [todayStr]);

  const loadSampleDataOnly = useCallback(() => {
    const sample = createSampleEntries(todayStr);
    saveEntriesToStorage(sample);
    setEntries(sample);
    setIsFirstRunPromptVisible(false);
    return sample.length;
  }, [todayStr]);

  const clearAllData = useCallback(() => {
    saveEntriesToStorage([]);
    setEntries([]);
    setIsFirstRunPromptVisible(false);
  }, []);

  const dismissFirstRunBanner = useCallback(() => {
    setIsFirstRunPromptVisible(false);
  }, []);

  const dismissStorageWarning = useCallback(() => {
    setStorageStatus((prev) => ({ ...prev, errorMessage: null, recoveredFromError: false }));
  }, []);

  return {
    hydrated,
    todayStr,
    entries: sortedEntries,
    weeklyEntries,
    weeklyMinutes,
    allTimeMinutes,
    weeklyAverageConfidence,
    weeklySubjectStats,
    allTimeSubjectStats,
    weakestSubjects,
    dailyActivity,
    goalSummary,
    smartAlerts,
    recentlyStudiedSubjects,
    studyStreak,
    settings,
    allKnownSubjects,
    storageStatus,
    isFirstRunPromptVisible,
    addEntry,
    updateEntry,
    deleteEntry,
    updateWeeklyGoal,
    clearWeeklyGoal,
    addSubjectSuggestion,
    removeSubjectSuggestion,
    restoreDefaultSubjects,
    resetDemoData,
    loadSampleDataOnly,
    clearAllData,
    dismissFirstRunBanner,
    dismissStorageWarning,
  };
}
