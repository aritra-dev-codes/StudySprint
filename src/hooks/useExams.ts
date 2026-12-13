import { useCallback, useMemo, useState } from 'react';
import { ExamInput, ExamItem, ExamValidationErrors } from '../types/study';
import {
  createSampleExams,
  generateExamId,
  getNearestUpcomingExam,
  loadExamsFromStorage,
  saveExamsToStorage,
  sortExamCountdowns,
  validateExamInput,
} from '../utils/exams';

interface ExamActionResult {
  ok: boolean;
  errors?: ExamValidationErrors;
  exam?: ExamItem;
}

export function useExams(todayStr: string, knownSubjects: string[]) {
  const [initialLoad] = useState(() => {
    const loaded = loadExamsFromStorage();
    if (!loaded.initialized && loaded.exams.length === 0) {
      const sample = createSampleExams(todayStr);
      saveExamsToStorage(sample);
      return {
        exams: sample,
        recoveredFromError: false,
        errorMessage: loaded.errorMessage,
      };
    }
    return {
      exams: loaded.exams,
      recoveredFromError: loaded.recoveredFromError,
      errorMessage: loaded.errorMessage,
    };
  });

  const [exams, setExams] = useState<ExamItem[]>(initialLoad.exams);
  const [storageNotice, setStorageNotice] = useState<string | null>(initialLoad.errorMessage);

  const persistExams = useCallback((nextExams: ExamItem[]) => {
    setExams(nextExams);
    const saved = saveExamsToStorage(nextExams);
    if (!saved) {
      setStorageNotice('Unable to save exam changes to browser storage.');
    } else {
      setStorageNotice(null);
    }
  }, []);

  const addExam = useCallback(
    (input: ExamInput): ExamActionResult => {
      const result = validateExamInput(input, knownSubjects);
      if (!result.valid || !result.sanitized) {
        return { ok: false, errors: result.errors };
      }

      const newExam: ExamItem = {
        id: generateExamId(),
        name: result.sanitized.name,
        subject: result.sanitized.subject,
        date: result.sanitized.date,
        reminderDaysBefore: result.sanitized.reminderDaysBefore,
        notes: result.sanitized.notes,
        createdAt: new Date().toISOString(),
        isSample: false,
      };

      persistExams([...exams, newExam]);
      return { ok: true, exam: newExam };
    },
    [exams, knownSubjects, persistExams]
  );

  const updateExam = useCallback(
    (id: string, input: ExamInput): ExamActionResult => {
      const existing = exams.find((item) => item.id === id);
      if (!existing) {
        return { ok: false, errors: { name: 'Exam could not be found.' } };
      }

      const result = validateExamInput(input, knownSubjects);
      if (!result.valid || !result.sanitized) {
        return { ok: false, errors: result.errors };
      }

      const updatedExam: ExamItem = {
        ...existing,
        name: result.sanitized.name,
        subject: result.sanitized.subject,
        date: result.sanitized.date,
        reminderDaysBefore: result.sanitized.reminderDaysBefore,
        notes: result.sanitized.notes,
        updatedAt: new Date().toISOString(),
        isSample: false,
      };

      persistExams(exams.map((item) => (item.id === id ? updatedExam : item)));
      return { ok: true, exam: updatedExam };
    },
    [exams, knownSubjects, persistExams]
  );

  const deleteExam = useCallback(
    (id: string): ExamItem | null => {
      const target = exams.find((item) => item.id === id) ?? null;
      if (!target) return null;
      persistExams(exams.filter((item) => item.id !== id));
      return target;
    },
    [exams, persistExams]
  );

  const resetSampleExams = useCallback(() => {
    const sample = createSampleExams(todayStr);
    persistExams(sample);
  }, [todayStr, persistExams]);

  const clearAllExams = useCallback(() => {
    persistExams([]);
  }, [persistExams]);

  const countdowns = useMemo(() => sortExamCountdowns(exams, todayStr), [exams, todayStr]);

  const upcomingCountdowns = useMemo(
    () => countdowns.filter((item) => item.daysRemaining >= 0),
    [countdowns]
  );

  const passedCountdowns = useMemo(
    () => countdowns.filter((item) => item.daysRemaining < 0),
    [countdowns]
  );

  const nearestExam = useMemo(() => getNearestUpcomingExam(countdowns), [countdowns]);

  const activeReminderCount = useMemo(
    () =>
      upcomingCountdowns.filter((item) => item.status === 'today' || item.status === 'reminder')
        .length,
    [upcomingCountdowns]
  );

  return {
    exams,
    countdowns,
    upcomingCountdowns,
    passedCountdowns,
    nearestExam,
    activeReminderCount,
    storageNotice,
    addExam,
    updateExam,
    deleteExam,
    resetSampleExams,
    clearAllExams,
  };
}
