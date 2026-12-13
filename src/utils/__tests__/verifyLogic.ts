import assert from 'node:assert/strict';
import {
  calculateAverageConfidence,
  calculateDailyActivity,
  calculateStudyStreak,
  calculateSubjectStats,
  calculateTotalMinutes,
  calculateWeeklyGoalSummary,
  filterStudyEntries,
  findWeakestSubjects,
  generateSmartAlerts,
  getRecentlyStudiedSubjects,
  getRollingWeekEntries,
  sortEntriesNewestFirst,
} from '../analytics';
import {
  daysBetweenLocalDates,
  getLastSevenDaysRange,
  isDateInRollingWeek,
  isValidDateString,
  shiftLocalDate,
} from '../dateUtils';
import { createSampleEntries } from '../sampleData';
import {
  DEFAULT_SETTINGS,
  loadFromStorage,
  saveEntriesToStorage,
  saveSettingsToStorage,
  STORAGE_KEYS,
  StorageLike,
} from '../storage';
import { validateDateRange, validateStudyEntry, validateWeeklyGoal } from '../validation';
import {
  calculateTimerProgressPercent,
  createInitialFocusTimerState,
  DEFAULT_FOCUS_TIMER_SETTINGS,
  formatCountdownMs,
  loadFocusTimerSettings,
  loadFocusTimerState,
  pauseFocusTimer,
  resetFocusTimer,
  resumeFocusTimer,
  saveFocusTimerSettings,
  saveFocusTimerState,
  startFocusTimer,
  switchFocusTimerMode,
  tickFocusTimer,
  validateFocusTimerSettings,
} from '../focusTimer';
import {
  createSampleExams,
  evaluateExamCountdown,
  EXAM_STORAGE_KEYS,
  getNearestUpcomingExam,
  loadExamsFromStorage,
  saveExamsToStorage,
  sortExamCountdowns,
  validateExamInput,
} from '../exams';
import { ExamItem, StudyEntry } from '../../types/study';

const TODAY = '2026-12-10';
let passed = 0;

function runTest(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & {
  dump: () => Record<string, string>;
} {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
    dump() {
      return Object.fromEntries(store.entries());
    },
  };
}

// 1. Date & Rolling 7-Day Window Tests
runTest('Rolling 7-day range includes today and exactly 6 prior local days', () => {
  const range = getLastSevenDaysRange(TODAY);
  assert.equal(range.dates.length, 7);
  assert.equal(range.start, '2026-12-04');
  assert.equal(range.end, '2026-12-10');
  assert.equal(isDateInRollingWeek('2026-12-10', TODAY), true);
  assert.equal(isDateInRollingWeek('2026-12-04', TODAY), true);
  assert.equal(isDateInRollingWeek('2026-12-03', TODAY), false);
  assert.equal(isDateInRollingWeek('2026-12-11', TODAY), false);
});

runTest('Invalid calendar dates are rejected accurately', () => {
  assert.equal(isValidDateString('2026-02-28'), true);
  assert.equal(isValidDateString('2024-02-29'), true);
  assert.equal(isValidDateString('2026-02-29'), false);
  assert.equal(isValidDateString('2026-02-30'), false);
  assert.equal(isValidDateString('2026-13-01'), false);
  assert.equal(isValidDateString('not-a-date'), false);
});

runTest('Calendar day difference handles month & year transitions cleanly', () => {
  assert.equal(daysBetweenLocalDates('2026-12-07', '2026-12-10'), 3);
  assert.equal(daysBetweenLocalDates('2025-12-30', '2026-01-02'), 3);
  assert.equal(daysBetweenLocalDates('2026-12-10', '2026-12-10'), 0);
});

// 2. F1 Validation Tests
runTest('Valid entry passes validation and normalizes subject whitespace & casing', () => {
  const result = validateStudyEntry(
    {
      date: TODAY,
      subject: '  physics  ',
      topic: '  Electrostatics   review ',
      minutes: '60',
      confidence: 3,
    },
    ['Physics', 'Mathematics'],
    TODAY,
  );
  assert.equal(result.isValid, true);
  assert.equal(result.sanitized?.subject, 'Physics');
  assert.equal(result.sanitized?.topic, 'Electrostatics review');
  assert.equal(result.sanitized?.minutes, 60);
});

runTest('Invalid entries (blank, zero, negative, decimal, >1440m, future date, invalid confidence) are rejected', () => {
  const bad1 = validateStudyEntry(
    { date: '2026-12-11', subject: '   ', topic: '   ', minutes: '-15', confidence: 7 },
    [],
    TODAY,
  );
  assert.equal(bad1.isValid, false);
  assert.ok(bad1.errors.date);
  assert.ok(bad1.errors.subject);
  assert.ok(bad1.errors.topic);
  assert.ok(bad1.errors.minutes);
  assert.ok(bad1.errors.confidence);

  const badZero = validateStudyEntry(
    { date: TODAY, subject: 'Math', topic: 'Limits', minutes: '0', confidence: 3 },
    [],
    TODAY,
  );
  assert.equal(badZero.isValid, false);
  assert.ok(badZero.errors.minutes);

  const badDecimal = validateStudyEntry(
    { date: TODAY, subject: 'Math', topic: 'Limits', minutes: '45.5', confidence: 3 },
    [],
    TODAY,
  );
  assert.equal(badDecimal.isValid, false);
  assert.ok(badDecimal.errors.minutes);

  const badHuge = validateStudyEntry(
    { date: TODAY, subject: 'Math', topic: 'Limits', minutes: '1441', confidence: 3 },
    [],
    TODAY,
  );
  assert.equal(badHuge.isValid, false);
  assert.ok(badHuge.errors.minutes);

  const badLong = validateStudyEntry(
    { date: TODAY, subject: 'A'.repeat(61), topic: 'B'.repeat(121), minutes: '45', confidence: 3 },
    [],
    TODAY,
  );
  assert.equal(badLong.isValid, false);
  assert.ok(badLong.errors.subject);
  assert.ok(badLong.errors.topic);
});

// 3. Empty State & Single-Entry Edge Cases
runTest('Empty state produces zero totals, null averages/weakest, 7 zero-minute days, and no NaN/Infinity', () => {
  const empty: StudyEntry[] = [];
  assert.equal(calculateTotalMinutes(empty), 0);
  assert.equal(calculateAverageConfidence(empty), null);
  assert.equal(findWeakestSubjects(empty), null);
  assert.deepEqual(calculateSubjectStats(empty), []);

  const daily = calculateDailyActivity(empty, TODAY);
  assert.equal(daily.length, 7);
  assert.equal(daily.every((d) => d.totalMinutes === 0 && d.sessionCount === 0), true);

  const goal = calculateWeeklyGoalSummary(empty, 10, TODAY);
  assert.equal(goal.completedMinutes, 0);
  assert.equal(goal.remainingMinutes, 600);
  assert.equal(goal.percentage, 0);
  assert.equal(goal.barPercentage, 0);
  assert.equal(Number.isFinite(goal.percentage), true);

  const alerts = generateSmartAlerts(empty, 10, TODAY);
  assert.equal(alerts.filter((a) => a.category === 'revision').length, 0);
  assert.equal(alerts.filter((a) => a.category === 'goal').length, 1);
});

runTest('Single entry and deleting last entry recalculate cleanly', () => {
  const single: StudyEntry[] = [
    {
      id: 'only-1',
      date: TODAY,
      subject: 'Biology',
      topic: 'Cell division',
      minutes: 45,
      confidence: 4,
      createdAt: '2026-12-10T08:00:00Z',
    },
  ];
  assert.equal(calculateTotalMinutes(single), 45);
  assert.equal(findWeakestSubjects(single)?.subjects[0].subject, 'Biology');
  assert.equal(getRecentlyStudiedSubjects(single, TODAY).length, 1);

  // Simulate deleting the final entry
  const afterDelete = single.filter((e) => e.id !== 'only-1');
  assert.equal(calculateTotalMinutes(afterDelete), 0);
  assert.equal(findWeakestSubjects(afterDelete), null);
  assert.equal(getRecentlyStudiedSubjects(afterDelete, TODAY).length, 0);
});

// 4. Defensive Calculation Guards (Future Dates, Negative Durations, Sorting, Subject Casing)
runTest('Future-dated entries are excluded from rolling week, daily chart, and cannot suppress revision alerts', () => {
  const entries: StudyEntry[] = [
    {
      id: 'past-phys',
      date: shiftLocalDate(TODAY, -4),
      subject: 'Physics',
      topic: 'Optics',
      minutes: 60,
      confidence: 3,
      createdAt: '2026-12-06T08:00:00Z',
    },
    {
      id: 'future-phys',
      date: shiftLocalDate(TODAY, 2),
      subject: 'Physics',
      topic: 'Planned review',
      minutes: 90,
      confidence: 5,
      createdAt: '2026-12-10T09:00:00Z',
    },
  ];

  const weekly = getRollingWeekEntries(entries, TODAY);
  assert.equal(weekly.length, 1);
  assert.equal(weekly[0].id, 'past-phys');

  const dailySum = calculateDailyActivity(entries, TODAY).reduce((acc, d) => acc + d.totalMinutes, 0);
  assert.equal(dailySum, 60);

  const alerts = generateSmartAlerts(entries, 10, TODAY);
  const revisionSubjects = alerts.filter((a) => a.category === 'revision').map((a) => a.actionSubject);
  assert.deepEqual(revisionSubjects, ['Physics']);
  assert.equal(getRecentlyStudiedSubjects(entries, TODAY).length, 0);
});

runTest('Malformed negative or NaN durations never produce negative totals or chart bars', () => {
  const dirty: StudyEntry[] = [
    {
      id: 'good',
      date: TODAY,
      subject: 'Math',
      topic: 'Limits',
      minutes: 50,
      confidence: 4,
      createdAt: '2026-12-10T08:00:00Z',
    },
    {
      id: 'bad-neg',
      date: TODAY,
      subject: 'Math',
      topic: 'Bad negative',
      minutes: -120,
      confidence: 3,
      createdAt: '2026-12-10T09:00:00Z',
    },
    {
      id: 'bad-nan',
      date: TODAY,
      subject: 'Math',
      topic: 'Bad NaN',
      minutes: Number.NaN,
      confidence: 3,
      createdAt: '2026-12-10T10:00:00Z',
    },
  ];
  assert.equal(calculateTotalMinutes(dirty), 50);
  assert.equal(calculateSubjectStats(dirty)[0].totalMinutes, 50);
  const todayPoint = calculateDailyActivity(dirty, TODAY)[6];
  assert.equal(todayPoint.totalMinutes, 50);
});

runTest('Same-day entries sort newest-first with deterministic createdAt and ID tie-breaking', () => {
  const unsorted: StudyEntry[] = [
    { id: 'entry-b', date: TODAY, subject: 'Math', topic: 'B', minutes: 30, confidence: 3, createdAt: '2026-12-10T10:00:00Z' },
    { id: 'entry-a', date: TODAY, subject: 'Math', topic: 'A', minutes: 30, confidence: 3, createdAt: '2026-12-10T10:00:00Z' },
    { id: 'entry-c', date: TODAY, subject: 'Math', topic: 'C', minutes: 30, confidence: 3, createdAt: '2026-12-10T11:00:00Z' },
    { id: 'entry-old', date: shiftLocalDate(TODAY, -1), subject: 'Math', topic: 'Old', minutes: 30, confidence: 3, createdAt: '2026-12-09T23:00:00Z' },
  ];
  const sorted = sortEntriesNewestFirst(unsorted);
  assert.deepEqual(
    sorted.map((e) => e.id),
    ['entry-c', 'entry-a', 'entry-b', 'entry-old'],
  );
});

runTest('Case/whitespace subject variants merge cleanly in stats and smart alerts', () => {
  const entries: StudyEntry[] = [
    {
      id: 'p1',
      date: shiftLocalDate(TODAY, -5),
      subject: 'physics',
      topic: 'Kinematics',
      minutes: 40,
      confidence: 2,
      createdAt: '2026-12-05T10:00:00Z',
    },
    {
      id: 'p2',
      date: shiftLocalDate(TODAY, -4),
      subject: '  Physics  ',
      topic: 'Forces',
      minutes: 60,
      confidence: 4,
      createdAt: '2026-12-06T10:00:00Z',
    },
  ];
  const stats = calculateSubjectStats(entries);
  assert.equal(stats.length, 1);
  assert.equal(stats[0].totalMinutes, 100);
  assert.equal(stats[0].averageConfidence, 3);

  const revisionAlerts = generateSmartAlerts(entries, 10, TODAY).filter((a) => a.category === 'revision');
  assert.equal(revisionAlerts.length, 1);
  assert.equal(revisionAlerts[0].daysSinceLastStudy, 4);
});

// 5. Weakest Subject & Tie Detection Tests
runTest('Weakest subject uses average confidence (not study hours) and detects ties', () => {
  const entries: StudyEntry[] = [
    { id: '1', date: TODAY, subject: 'Physics', topic: 'Optics', minutes: 180, confidence: 2, createdAt: '2026-12-10T01:00:00Z' },
    { id: '2', date: TODAY, subject: 'Chemistry', topic: 'Organic', minutes: 20, confidence: 5, createdAt: '2026-12-10T02:00:00Z' },
    { id: '3', date: TODAY, subject: 'Mathematics', topic: 'Vectors', minutes: 45, confidence: 2, createdAt: '2026-12-10T03:00:00Z' },
  ];
  const weakest = findWeakestSubjects(entries);
  assert.ok(weakest);
  assert.equal(weakest.lowestConfidence, 2);
  assert.deepEqual(
    weakest.subjects.map((s) => s.subject),
    ['Mathematics', 'Physics'],
  );
});

// 6. F4 Filter & Date Range Validation Tests
runTest('Filter and search work non-destructively with combined AND criteria and zero-result handling', () => {
  const sample = createSampleEntries(TODAY);
  const originalSnapshot = JSON.stringify(sample);

  const filtered = filterStudyEntries(sample, {
    search: '  BONDING ',
    subject: 'chemistry',
    startDate: shiftLocalDate(TODAY, -2),
    endDate: TODAY,
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].subject, 'Chemistry');

  const noMatch = filterStudyEntries(sample, {
    search: 'quantum mechanics',
    subject: 'ALL',
    startDate: '',
    endDate: '',
  });
  assert.equal(noMatch.length, 0);

  // Non-destructive verification
  assert.equal(JSON.stringify(sample), originalSnapshot);

  assert.ok(validateDateRange('2026-12-10', '2026-12-01') !== null);
  assert.ok(validateDateRange('2026-02-30', '2026-12-10') !== null);
  assert.equal(validateDateRange('2026-12-01', '2026-12-10'), null);
});

// 7. F5 Goal Edge Cases Tests
runTest('Weekly goal handles unset (0), shortfall, exact achieved, and exceeded without NaN or Infinity', () => {
  const sample = createSampleEntries(TODAY);
  const weekly = getRollingWeekEntries(sample, TODAY);
  // Sample has 45 + 90 + 75 + 30 + 60 = 300 mins in rolling 7 days (50 min History is 11 days ago)
  assert.equal(weekly.length, 5);

  const unset = calculateWeeklyGoalSummary(sample, 0, TODAY);
  assert.equal(unset.status, 'unset');
  assert.equal(unset.percentage, 0);
  assert.equal(Number.isNaN(unset.percentage), false);

  const inProgress = calculateWeeklyGoalSummary(sample, 10, TODAY);
  assert.equal(inProgress.status, 'in_progress');
  assert.equal(inProgress.completedMinutes, 300);
  assert.equal(inProgress.remainingMinutes, 300);
  assert.equal(inProgress.percentage, 50);

  const achieved = calculateWeeklyGoalSummary(sample, 5, TODAY);
  assert.equal(achieved.status, 'achieved');
  assert.equal(achieved.percentage, 100);
  assert.equal(achieved.barPercentage, 100);
  assert.equal(achieved.remainingMinutes, 0);
  assert.equal(achieved.exceededMinutes, 0);

  const exceeded = calculateWeeklyGoalSummary(sample, 4, TODAY);
  assert.equal(exceeded.status, 'exceeded');
  assert.equal(exceeded.percentage, 125);
  assert.equal(exceeded.barPercentage, 100);
  assert.equal(exceeded.exceededMinutes, 60);

  assert.equal(validateWeeklyGoal('0').isValid, false);
  assert.equal(validateWeeklyGoal('-5').isValid, false);
  assert.equal(validateWeeklyGoal('113').isValid, false);
  assert.equal(validateWeeklyGoal('12.5').isValid, true);
});

// 8. F6 Smart Alerts Tests
runTest('Smart alerts detect >=3 day revision reminders and update immediately when subject is studied today', () => {
  const sample = createSampleEntries(TODAY);
  const alerts = generateSmartAlerts(sample, 10, TODAY);

  const revisionAlerts = alerts.filter((a) => a.category === 'revision');
  const goalAlerts = alerts.filter((a) => a.category === 'goal');

  // Physics (4 days ago), English (3 days ago), History (11 days ago) should trigger; Math (0d), Chem (1d), CS (2d) should NOT.
  const alertedSubjects = revisionAlerts.map((a) => a.actionSubject).sort();
  assert.deepEqual(alertedSubjects, ['English', 'History', 'Physics']);
  assert.equal(goalAlerts.length, 1);
  assert.match(goalAlerts[0].message, /5 hours short/);

  const recent = getRecentlyStudiedSubjects(sample, TODAY).map((r) => r.subject).sort();
  assert.deepEqual(recent, ['Chemistry', 'Computer Science', 'Mathematics']);

  // Adding a Physics session today must clear the Physics revision alert immediately
  const updated: StudyEntry[] = [
    ...sample,
    {
      id: 'new-phys',
      date: TODAY,
      subject: 'Physics',
      topic: 'Gauss Law',
      minutes: 60,
      confidence: 4,
      createdAt: '2026-12-10T10:00:00Z',
    },
  ];
  const updatedAlerts = generateSmartAlerts(updated, 10, TODAY);
  const updatedSubjects = updatedAlerts
    .filter((a) => a.category === 'revision')
    .map((a) => a.actionSubject)
    .sort();
  assert.deepEqual(updatedSubjects, ['English', 'History']);
});

runTest('Daily activity chart produces 7 chronological days summing to rolling week total', () => {
  const sample = createSampleEntries(TODAY);
  const daily = calculateDailyActivity(sample, TODAY);
  assert.equal(daily.length, 7);
  assert.equal(daily[6].date, TODAY);
  assert.equal(daily[6].isToday, true);
  const sum = daily.reduce((acc, d) => acc + d.totalMinutes, 0);
  assert.equal(sum, 300);
});

// 9. F2 Storage Persistence & Corruption Recovery Tests
runTest('Storage save and reload round-trip persists entries and settings reliably', () => {
  const mockStorage = createMemoryStorage();
  const sample = createSampleEntries(TODAY);

  assert.equal(loadFromStorage(mockStorage).isFirstRun, true);

  const saveEntriesRes = saveEntriesToStorage(sample, mockStorage);
  const saveSettingsRes = saveSettingsToStorage(
    { weeklyGoalHours: 12.5, subjectSuggestions: ['Physics', 'Mathematics'] },
    mockStorage,
  );
  assert.equal(saveEntriesRes.ok, true);
  assert.equal(saveSettingsRes.ok, true);

  const reloaded = loadFromStorage(mockStorage);
  assert.equal(reloaded.isFirstRun, false);
  assert.equal(reloaded.status.available, true);
  assert.equal(reloaded.status.recoveredFromError, false);
  assert.equal(reloaded.entries.length, sample.length);
  assert.equal(reloaded.settings.weeklyGoalHours, 12.5);
});

runTest('Corrupted localStorage JSON recovers safely and preserves a raw backup', () => {
  const corruptPayload = '{not valid json!!!';
  const mockStorage = createMemoryStorage({
    [STORAGE_KEYS.INITIALIZED]: 'true',
    [STORAGE_KEYS.ENTRIES]: corruptPayload,
    [STORAGE_KEYS.SETTINGS]: 'broken-settings',
  });

  const loaded = loadFromStorage(mockStorage);
  assert.equal(loaded.status.available, true);
  assert.equal(loaded.status.recoveredFromError, true);
  assert.ok(loaded.status.errorMessage);
  assert.deepEqual(loaded.entries, []);
  assert.equal(loaded.settings.weeklyGoalHours, DEFAULT_SETTINGS.weeklyGoalHours);

  // Raw corrupted strings must be preserved in backup keys without silent loss
  const rawStore = mockStorage.dump();
  assert.equal(rawStore[STORAGE_KEYS.BACKUP_CORRUPT_ENTRIES], corruptPayload);
  assert.equal(rawStore[STORAGE_KEYS.BACKUP_CORRUPT_SETTINGS], 'broken-settings');
});

runTest('Partially malformed entries and duplicate IDs are skipped while preserving valid records', () => {
  const mixedPayload = JSON.stringify([
    {
      id: 'valid-1',
      date: TODAY,
      subject: '  physics ',
      topic: '  Optics   notes ',
      minutes: 45,
      confidence: 4,
      createdAt: '2026-12-10T08:00:00Z',
    },
    {
      id: 'valid-1', // duplicate ID
      date: TODAY,
      subject: 'Physics',
      topic: 'Duplicate record',
      minutes: 30,
      confidence: 3,
      createdAt: '2026-12-10T09:00:00Z',
    },
    {
      id: 'bad-neg',
      date: TODAY,
      subject: 'Chemistry',
      topic: 'Invalid negative',
      minutes: -20,
      confidence: 3,
      createdAt: '2026-12-10T09:00:00Z',
    },
    {
      id: 'bad-over-24h',
      date: TODAY,
      subject: 'Chemistry',
      topic: 'Over 24 hours',
      minutes: 2000,
      confidence: 3,
      createdAt: '2026-12-10T09:00:00Z',
    },
  ]);

  const mockStorage = createMemoryStorage({
    [STORAGE_KEYS.INITIALIZED]: 'true',
    [STORAGE_KEYS.ENTRIES]: mixedPayload,
  });

  const loaded = loadFromStorage(mockStorage);
  assert.equal(loaded.status.recoveredFromError, true);
  assert.equal(loaded.entries.length, 1);
  assert.equal(loaded.entries[0].id, 'valid-1');
  assert.equal(loaded.entries[0].subject, 'Physics');
  assert.equal(loaded.entries[0].topic, 'Optics notes');
});

runTest('Unavailable localStorage falls back gracefully in memory without throwing', () => {
  const loaded = loadFromStorage(null);
  assert.equal(loaded.status.available, false);
  assert.ok(loaded.status.errorMessage);
  assert.deepEqual(loaded.entries, []);

  const saveRes = saveEntriesToStorage([], null);
  assert.equal(saveRes.ok, false);
  assert.ok(saveRes.error);
});

// 10. Revision Streak Bonus Feature Tests
runTest('Study streak counts consecutive local calendar days from sample data and updates on edit/delete gaps', () => {
  const sample = createSampleEntries(TODAY);
  // Sample entries are on 0, -1, -2, -3, -4, and -11 => 5 consecutive days ending today
  const streak = calculateStudyStreak(sample, TODAY);
  assert.equal(streak.currentStreakDays, 5);
  assert.equal(streak.longestStreakDays, 5);
  assert.equal(streak.totalActiveDays, 6);
  assert.equal(streak.studiedToday, true);
  assert.equal(streak.recentCalendar.length, 14);
  assert.equal(streak.recentCalendar[13].isToday, true);
  assert.equal(streak.recentCalendar[13].active, true);
  assert.ok(streak.motivationalMessage.length > 0);

  // Deleting day -1 breaks current streak down to 1 (today only), while longest remains 3 (-2, -3, -4)
  const afterDelete = sample.filter((e) => e.date !== shiftLocalDate(TODAY, -1));
  const brokenStreak = calculateStudyStreak(afterDelete, TODAY);
  assert.equal(brokenStreak.currentStreakDays, 1);
  assert.equal(brokenStreak.longestStreakDays, 3);
  assert.equal(brokenStreak.studiedToday, true);

  // Editing an older entry's date back to yesterday restores the 5-day streak immediately
  const afterEdit = afterDelete.map((e) =>
    e.id === 'sample-history-industrial' ? { ...e, date: shiftLocalDate(TODAY, -1) } : e,
  );
  const restored = calculateStudyStreak(afterEdit, TODAY);
  assert.equal(restored.currentStreakDays, 5);
  assert.equal(restored.longestStreakDays, 5);
});

runTest('Multiple entries on the same date count as a single active streak day', () => {
  const sameDayMultiple: StudyEntry[] = [
    { id: 'd1', date: TODAY, subject: 'Math', topic: 'Algebra', minutes: 30, confidence: 4, createdAt: '2026-12-10T08:00:00Z' },
    { id: 'd2', date: TODAY, subject: 'Physics', topic: 'Optics', minutes: 45, confidence: 3, createdAt: '2026-12-10T10:00:00Z' },
    { id: 'd3', date: TODAY, subject: 'Chemistry', topic: 'Acids', minutes: 25, confidence: 5, createdAt: '2026-12-10T14:00:00Z' },
    { id: 'd4', date: shiftLocalDate(TODAY, -1), subject: 'Biology', topic: 'Genetics', minutes: 40, confidence: 4, createdAt: '2026-12-09T10:00:00Z' },
  ];
  const streak = calculateStudyStreak(sameDayMultiple, TODAY);
  assert.equal(streak.currentStreakDays, 2);
  assert.equal(streak.longestStreakDays, 2);
  assert.equal(streak.totalActiveDays, 2);
  assert.equal(streak.recentCalendar[13].totalMinutes, 100);
  assert.equal(streak.recentCalendar[13].sessionCount, 3);
});

runTest('Study streak handles month transitions, year transitions, leap years, yesterday grace, broken streak, and future dates', () => {
  // Empty state
  const empty = calculateStudyStreak([], TODAY);
  assert.equal(empty.currentStreakDays, 0);
  assert.equal(empty.longestStreakDays, 0);
  assert.equal(empty.totalActiveDays, 0);
  assert.equal(empty.studiedToday, false);
  assert.equal(empty.recentCalendar.length, 14);

  // Year boundary: Dec 30, Dec 31, Jan 1, Jan 2 => 4-day streak
  const yearBoundary: StudyEntry[] = [
    { id: 'yb1', date: '2025-12-30', subject: 'Math', topic: 'T1', minutes: 30, confidence: 4, createdAt: '2025-12-30T10:00:00Z' },
    { id: 'yb2', date: '2025-12-31', subject: 'Math', topic: 'T2', minutes: 30, confidence: 4, createdAt: '2025-12-31T10:00:00Z' },
    { id: 'yb3', date: '2026-01-01', subject: 'Math', topic: 'T3', minutes: 30, confidence: 4, createdAt: '2026-01-01T10:00:00Z' },
    { id: 'yb4', date: '2026-01-02', subject: 'Math', topic: 'T4', minutes: 30, confidence: 4, createdAt: '2026-01-02T10:00:00Z' },
  ];
  const ybStreak = calculateStudyStreak(yearBoundary, '2026-01-02');
  assert.equal(ybStreak.currentStreakDays, 4);
  assert.equal(ybStreak.longestStreakDays, 4);

  // Leap year transition: Feb 28 -> Feb 29 -> Mar 1 (2024)
  const leapBoundary: StudyEntry[] = [
    { id: 'lp1', date: '2024-02-28', subject: 'Physics', topic: 'L1', minutes: 30, confidence: 4, createdAt: '2024-02-28T10:00:00Z' },
    { id: 'lp2', date: '2024-02-29', subject: 'Physics', topic: 'L2', minutes: 30, confidence: 4, createdAt: '2024-02-29T10:00:00Z' },
    { id: 'lp3', date: '2024-03-01', subject: 'Physics', topic: 'L3', minutes: 30, confidence: 4, createdAt: '2024-03-01T10:00:00Z' },
  ];
  assert.equal(calculateStudyStreak(leapBoundary, '2024-03-01').currentStreakDays, 3);

  // Yesterday-ending streak retains active count while studiedToday = false; future dates ignored
  const yesterdayOnly: StudyEntry[] = [
    { id: 'y1', date: shiftLocalDate(TODAY, -1), subject: 'Physics', topic: 'Waves', minutes: 45, confidence: 4, createdAt: '2026-12-09T10:00:00Z' },
    { id: 'y2', date: shiftLocalDate(TODAY, -2), subject: 'Math', topic: 'Matrices', minutes: 30, confidence: 3, createdAt: '2026-12-08T10:00:00Z' },
    { id: 'future-ignored', date: shiftLocalDate(TODAY, 1), subject: 'Chemistry', topic: 'Future session', minutes: 60, confidence: 5, createdAt: '2026-12-10T10:00:00Z' },
  ];
  const yStreak = calculateStudyStreak(yesterdayOnly, TODAY);
  assert.equal(yStreak.currentStreakDays, 2);
  assert.equal(yStreak.longestStreakDays, 2);
  assert.equal(yStreak.studiedToday, false);

  // Neither today nor yesterday studied => currentStreak = 0, longest preserved
  const staleHistory: StudyEntry[] = [
    { id: 's1', date: shiftLocalDate(TODAY, -3), subject: 'History', topic: 'A', minutes: 30, confidence: 3, createdAt: '2026-12-07T10:00:00Z' },
    { id: 's2', date: shiftLocalDate(TODAY, -4), subject: 'History', topic: 'B', minutes: 30, confidence: 3, createdAt: '2026-12-06T10:00:00Z' },
    { id: 's3', date: shiftLocalDate(TODAY, -5), subject: 'History', topic: 'C', minutes: 30, confidence: 3, createdAt: '2026-12-05T10:00:00Z' },
  ];
  const staleStreak = calculateStudyStreak(staleHistory, TODAY);
  assert.equal(staleStreak.currentStreakDays, 0);
  assert.equal(staleStreak.longestStreakDays, 3);
  assert.equal(staleStreak.studiedToday, false);
});

// 11. Focus Timer Bonus Feature Tests
runTest('Focus Timer uses 25/5/15 defaults and validates custom duration boundaries', () => {
  assert.equal(DEFAULT_FOCUS_TIMER_SETTINGS.focusMinutes, 25);
  assert.equal(DEFAULT_FOCUS_TIMER_SETTINGS.shortBreakMinutes, 5);
  assert.equal(DEFAULT_FOCUS_TIMER_SETTINGS.longBreakMinutes, 15);

  const valid = validateFocusTimerSettings({
    focusMinutes: '50',
    shortBreakMinutes: '10',
    longBreakMinutes: '20',
    soundEnabled: false,
  });
  assert.equal(valid.isValid, true);
  assert.equal(valid.sanitized?.focusMinutes, 50);
  assert.equal(valid.sanitized?.shortBreakMinutes, 10);
  assert.equal(valid.sanitized?.longBreakMinutes, 20);
  assert.equal(valid.sanitized?.soundEnabled, false);

  const invalid = validateFocusTimerSettings({
    focusMinutes: '0',
    shortBreakMinutes: '61',
    longBreakMinutes: '12.5',
    soundEnabled: true,
  });
  assert.equal(invalid.isValid, false);
  assert.ok(invalid.errors.focusMinutes);
  assert.ok(invalid.errors.shortBreakMinutes);
  assert.ok(invalid.errors.longBreakMinutes);
});

runTest('Focus Timer start, idempotency, pause, resume, reset, and mode switching prevent duplicate timers', () => {
  const t0 = 1_700_000_000_000;
  const initial = createInitialFocusTimerState(DEFAULT_FOCUS_TIMER_SETTINGS, 'focus');
  assert.equal(initial.status, 'idle');
  assert.equal(formatCountdownMs(initial.remainingMs), '25:00');
  assert.equal(calculateTimerProgressPercent(initial), 0);

  const started = startFocusTimer(initial, t0);
  assert.equal(started.status, 'running');
  assert.equal(started.endTimestampMs, t0 + 25 * 60_000);

  // Starting an already-running timer preserves the exact endTimestampMs (prevents concurrent/restarted timers)
  const duplicateStart = startFocusTimer(started, t0 + 10_000);
  assert.equal(duplicateStart.status, 'running');
  assert.equal(duplicateStart.endTimestampMs, started.endTimestampMs);
  assert.equal(duplicateStart.remainingMs, started.remainingMs - 10_000);

  // Pause 5 minutes later => 20 minutes left, endTimestampMs cleared
  const paused = pauseFocusTimer(started, t0 + 5 * 60_000);
  assert.equal(paused.status, 'paused');
  assert.equal(paused.remainingMs, 20 * 60_000);
  assert.equal(paused.endTimestampMs, null);
  assert.equal(calculateTimerProgressPercent(paused), 20);

  // Resume 10 minutes later => fresh endTimestampMs = now + 20m
  const resumed = resumeFocusTimer(paused, t0 + 15 * 60_000);
  assert.equal(resumed.status, 'running');
  assert.equal(resumed.endTimestampMs, t0 + 35 * 60_000);

  // Switching mode stops active countdown cleanly
  const switched = switchFocusTimerMode(resumed, DEFAULT_FOCUS_TIMER_SETTINGS, 'shortBreak');
  assert.equal(switched.mode, 'shortBreak');
  assert.equal(switched.status, 'idle');
  assert.equal(switched.remainingMs, 5 * 60_000);
  assert.equal(switched.endTimestampMs, null);

  // Reset restores full duration
  const reset = resetFocusTimer(paused, DEFAULT_FOCUS_TIMER_SETTINGS);
  assert.equal(reset.status, 'idle');
  assert.equal(reset.remainingMs, 25 * 60_000);
});

runTest('Focus Timer calculates remaining time accurately from timestamps across background tab delays', () => {
  const t0 = 1_700_000_000_000;
  const focusRunning = startFocusTimer(
    createInitialFocusTimerState(DEFAULT_FOCUS_TIMER_SETTINGS, 'focus'),
    t0,
  );

  // Simulate browser tab throttled for 12 minutes 30 seconds
  const midTick = tickFocusTimer(focusRunning, t0 + (12 * 60 + 30) * 1000);
  assert.equal(midTick.status, 'running');
  assert.equal(formatCountdownMs(midTick.remainingMs), '12:30');
  assert.equal(calculateTimerProgressPercent(midTick), 50);

  // Simulate elapsed past endTimestamp => completes and records completedFocusMinutes
  const doneTick = tickFocusTimer(midTick, t0 + 26 * 60_000);
  assert.equal(doneTick.status, 'completed');
  assert.equal(doneTick.remainingMs, 0);
  assert.equal(doneTick.completedFocusMinutes, 25);

  // Break mode completion must NOT set completedFocusMinutes (never prompts fake study log)
  const breakRunning = startFocusTimer(
    createInitialFocusTimerState(DEFAULT_FOCUS_TIMER_SETTINGS, 'shortBreak'),
    t0,
  );
  const breakDone = tickFocusTimer(breakRunning, t0 + 6 * 60_000);
  assert.equal(breakDone.status, 'completed');
  assert.equal(breakDone.completedFocusMinutes, null);
});

runTest('Focus Timer persists settings & state separately in localStorage and resolves elapsed time on reload', () => {
  const mockStorage = createMemoryStorage();
  const customSettings = {
    focusMinutes: 40,
    shortBreakMinutes: 8,
    longBreakMinutes: 20,
    soundEnabled: false,
  };
  assert.equal(saveFocusTimerSettings(customSettings, mockStorage), true);

  const loadedSettings = loadFocusTimerSettings(mockStorage);
  assert.deepEqual(loadedSettings, customSettings);

  const t0 = 1_700_000_000_000;
  const running = startFocusTimer(createInitialFocusTimerState(customSettings, 'focus'), t0);
  assert.equal(saveFocusTimerState(running, mockStorage), true);

  // Reload 10 minutes later => 30:00 remaining
  const hydratedMid = loadFocusTimerState(loadedSettings, t0 + 10 * 60_000, mockStorage);
  assert.equal(hydratedMid.status, 'running');
  assert.equal(formatCountdownMs(hydratedMid.remainingMs), '30:00');

  // Reload 45 minutes later => automatically completed with 40 completedFocusMinutes
  const hydratedDone = loadFocusTimerState(loadedSettings, t0 + 45 * 60_000, mockStorage);
  assert.equal(hydratedDone.status, 'completed');
  assert.equal(hydratedDone.completedFocusMinutes, 40);

  // StudyEntry storage remains untouched by Focus Timer operations
  assert.equal(mockStorage.getItem(STORAGE_KEYS.ENTRIES), null);
});

// 12. Exam Countdown Bonus Feature Tests
runTest('Exam Countdown validates blank fields, invalid dates, and reminder window bounds cleanly', () => {
  const ok = validateExamInput(
    {
      name: '  Physics   Midterm ',
      subject: '  physics ',
      date: '2026-12-20',
      reminderDaysBefore: '7',
      notes: '  Review kinematics  ',
    },
    ['Physics', 'Mathematics'],
  );
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized?.name, 'Physics Midterm');
  assert.equal(ok.sanitized?.subject, 'Physics');
  assert.equal(ok.sanitized?.reminderDaysBefore, 7);
  assert.equal(ok.sanitized?.notes, 'Review kinematics');

  const bad = validateExamInput({
    name: '   ',
    subject: '',
    date: '2026-02-30',
    reminderDaysBefore: '95',
    notes: 'x'.repeat(161),
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.subject);
  assert.ok(bad.errors.date);
  assert.ok(bad.errors.reminderDaysBefore);
  assert.ok(bad.errors.notes);
});

runTest('Exam Countdown calculates local calendar days accurately for today, reminder, upcoming, passed, and year boundary', () => {
  const baseExam = (id: string, date: string, reminderDaysBefore = 7): ExamItem => ({
    id,
    name: `Exam ${id}`,
    subject: 'Mathematics',
    date,
    reminderDaysBefore,
    createdAt: '2026-12-01T09:00:00Z',
  });

  const todayView = evaluateExamCountdown(baseExam('today', TODAY), TODAY);
  assert.equal(todayView.daysRemaining, 0);
  assert.equal(todayView.status, 'today');

  const reminderView = evaluateExamCountdown(baseExam('rem', shiftLocalDate(TODAY, 3), 7), TODAY);
  assert.equal(reminderView.daysRemaining, 3);
  assert.equal(reminderView.status, 'reminder');

  const upcomingView = evaluateExamCountdown(baseExam('up', shiftLocalDate(TODAY, 14), 7), TODAY);
  assert.equal(upcomingView.daysRemaining, 14);
  assert.equal(upcomingView.status, 'upcoming');

  const passedView = evaluateExamCountdown(baseExam('old', shiftLocalDate(TODAY, -2), 7), TODAY);
  assert.equal(passedView.daysRemaining, -2);
  assert.equal(passedView.status, 'passed');

  // Year boundary check: Dec 30 -> Jan 2 = 3 days remaining
  const yearBoundary = evaluateExamCountdown(baseExam('ny', '2027-01-02', 5), '2026-12-30');
  assert.equal(yearBoundary.daysRemaining, 3);
  assert.equal(yearBoundary.status, 'reminder');
});

runTest('Exam Countdown sorts upcoming chronologically, highlights nearest non-passed exam, and archives passed exams after', () => {
  const exams: ExamItem[] = [
    { id: 'e-far', name: 'Final', subject: 'History', date: shiftLocalDate(TODAY, 20), reminderDaysBefore: 7, createdAt: '2026-12-01T00:00:00Z' },
    { id: 'e-past', name: 'Old Quiz', subject: 'Biology', date: shiftLocalDate(TODAY, -3), reminderDaysBefore: 3, createdAt: '2026-12-01T00:00:00Z' },
    { id: 'e-today', name: 'Lab Test', subject: 'Physics', date: TODAY, reminderDaysBefore: 5, createdAt: '2026-12-01T00:00:00Z' },
    { id: 'e-soon', name: 'Unit Exam', subject: 'Chemistry', date: shiftLocalDate(TODAY, 4), reminderDaysBefore: 7, createdAt: '2026-12-01T00:00:00Z' },
  ];

  const sorted = sortExamCountdowns(exams, TODAY);
  assert.deepEqual(
    sorted.map((item) => item.exam.id),
    ['e-today', 'e-soon', 'e-far', 'e-past'],
  );

  const nearest = getNearestUpcomingExam(sorted);
  assert.equal(nearest?.exam.id, 'e-today');

  // Deleting nearest promotes the next chronological exam
  const afterDelete = sortExamCountdowns(exams.filter((e) => e.id !== 'e-today'), TODAY);
  assert.equal(getNearestUpcomingExam(afterDelete)?.exam.id, 'e-soon');

  // Only passed exams => nearest is null
  const onlyPassed = sortExamCountdowns([exams[1]], TODAY);
  assert.equal(getNearestUpcomingExam(onlyPassed), null);
});

runTest('Exam Countdown persists cleanly in isolated localStorage keys and recovers from corrupt JSON', () => {
  const mockStorage = createMemoryStorage();
  const sample = createSampleExams(TODAY);
  assert.equal(sample.length, 3);

  assert.equal(saveExamsToStorage(sample, mockStorage), true);
  const reloaded = loadExamsFromStorage(mockStorage);
  assert.equal(reloaded.initialized, true);
  assert.equal(reloaded.recoveredFromError, false);
  assert.equal(reloaded.exams.length, 3);
  assert.equal(mockStorage.getItem(STORAGE_KEYS.ENTRIES), null);

  // Corrupt payload triggers safe backup and reset
  const corruptStorage = createMemoryStorage({
    [EXAM_STORAGE_KEYS.INITIALIZED]: 'true',
    [EXAM_STORAGE_KEYS.EXAMS]: '{broken_exams_json',
  });
  const recovered = loadExamsFromStorage(corruptStorage);
  assert.equal(recovered.recoveredFromError, true);
  assert.deepEqual(recovered.exams, []);
  assert.equal(corruptStorage.dump()[EXAM_STORAGE_KEYS.CORRUPT_BACKUP], '{broken_exams_json');
});

console.log(`\nAll ${passed} StudySprint verification tests passed.`);
