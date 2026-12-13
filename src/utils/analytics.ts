import {
  DailyActivityPoint,
  FilterState,
  SmartAlert,
  StudyEntry,
  SubjectStats,
  WeakestSubjectResult,
  WeeklyGoalSummary,
} from '../types/study';
import {
  daysBetweenLocalDates,
  formatDisplayDate,
  formatDurationProse,
  formatGoalHours,
  formatMinutesToHoursMins,
  formatShortMonthDay,
  formatShortWeekday,
  getLastSevenDaysRange,
  getTodayLocalDate,
  isDateInRollingWeek,
  isValidDateString,
  shiftLocalDate,
} from './dateUtils';

function getSafePositiveMinutes(minutes: number): number {
  return Number.isFinite(minutes) && minutes > 0 ? minutes : 0;
}

function getNormalizedSubjectKey(subject: string): string {
  return subject.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Sorts study entries newest-first by local calendar date,
 * then creation timestamp descending, then stable ID tie-breaker.
 */
export function sortEntriesNewestFirst(entries: StudyEntry[]): StudyEntry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date < b.date ? 1 : -1;
    }
    if (a.createdAt !== b.createdAt) {
      return a.createdAt < b.createdAt ? 1 : -1;
    }
    return a.id.localeCompare(b.id);
  });
}

/**
 * Returns valid completed entries inside the rolling 7-day window:
 * today and the 6 preceding local calendar days, inclusive (strictly excluding future dates).
 */
export function getRollingWeekEntries(
  entries: StudyEntry[],
  todayStr: string = getTodayLocalDate(),
): StudyEntry[] {
  return entries.filter((entry) => isDateInRollingWeek(entry.date, todayStr));
}

export function calculateTotalMinutes(entries: StudyEntry[]): number {
  return entries.reduce((sum, entry) => sum + getSafePositiveMinutes(entry.minutes), 0);
}

export function calculateAverageConfidence(entries: StudyEntry[]): number | null {
  const valid = entries.filter(
    (entry) => Number.isFinite(entry.confidence) && entry.confidence >= 1 && entry.confidence <= 5,
  );
  if (valid.length === 0) return null;
  const total = valid.reduce((sum, entry) => sum + entry.confidence, 0);
  return Math.round((total / valid.length) * 10) / 10;
}

/**
 * Computes subject-wise study time, session count, and average confidence
 * using case-insensitive normalized subject keys to prevent duplicate buckets.
 * Keeps full precision during aggregation and rounds only for display fields.
 */
export function calculateSubjectStats(entries: StudyEntry[]): SubjectStats[] {
  if (entries.length === 0) return [];

  const totalMinutesAll = calculateTotalMinutes(entries);
  const map = new Map<
    string,
    {
      displaySubject: string;
      totalMinutes: number;
      sessionCount: number;
      confidenceSum: number;
      latestDate: string;
    }
  >();

  for (const entry of entries) {
    const safeMinutes = getSafePositiveMinutes(entry.minutes);
    const displaySubject = entry.subject.trim().replace(/\s+/g, ' ');
    if (!displaySubject) continue;
    const key = getNormalizedSubjectKey(displaySubject);

    const existing = map.get(key);
    if (existing) {
      existing.totalMinutes += safeMinutes;
      existing.sessionCount += 1;
      existing.confidenceSum += entry.confidence;
      if (entry.date > existing.latestDate) {
        existing.latestDate = entry.date;
      }
    } else {
      map.set(key, {
        displaySubject,
        totalMinutes: safeMinutes,
        sessionCount: 1,
        confidenceSum: entry.confidence,
        latestDate: entry.date,
      });
    }
  }

  return Array.from(map.values())
    .map((data) => ({
      subject: data.displaySubject,
      totalMinutes: data.totalMinutes,
      sessionCount: data.sessionCount,
      averageConfidence: data.confidenceSum / data.sessionCount,
      percentage: totalMinutesAll > 0 ? Math.round((data.totalMinutes / totalMinutesAll) * 100) : 0,
      latestDate: data.latestDate,
    }))
    .sort((a, b) => {
      if (b.totalMinutes !== a.totalMinutes) return b.totalMinutes - a.totalMinutes;
      return a.subject.localeCompare(b.subject);
    });
}

/**
 * Identifies the subject(s) with the lowest average confidence within the rolling 7-day window.
 * Strictly based on confidence (1–5), never study hours. Identifies ties accurately.
 */
export function findWeakestSubjects(weeklyEntries: StudyEntry[]): WeakestSubjectResult | null {
  const stats = calculateSubjectStats(weeklyEntries);
  if (stats.length === 0) return null;

  const lowestConfidence = Math.min(...stats.map((s) => s.averageConfidence));
  const tiedSubjects = stats
    .filter((s) => Math.abs(s.averageConfidence - lowestConfidence) < 0.0001)
    .sort((a, b) => a.subject.localeCompare(b.subject));

  return {
    lowestConfidence: Math.round(lowestConfidence * 10) / 10,
    subjects: tiedSubjects,
  };
}

/**
 * Builds the chronological 7-day daily activity array (today - 6 days through today).
 * Strictly derived from the same rolling-week definition as dashboard totals.
 */
export function calculateDailyActivity(
  entries: StudyEntry[],
  todayStr: string = getTodayLocalDate(),
): DailyActivityPoint[] {
  const { dates } = getLastSevenDaysRange(todayStr);
  const byDate = new Map<string, { totalMinutes: number; sessionCount: number }>();

  for (const entry of entries) {
    if (!isDateInRollingWeek(entry.date, todayStr)) continue;
    const safeMinutes = getSafePositiveMinutes(entry.minutes);
    const current = byDate.get(entry.date) ?? { totalMinutes: 0, sessionCount: 0 };
    current.totalMinutes += safeMinutes;
    current.sessionCount += 1;
    byDate.set(entry.date, current);
  }

  return dates.map((dateStr) => {
    const bucket = byDate.get(dateStr) ?? { totalMinutes: 0, sessionCount: 0 };
    return {
      date: dateStr,
      shortLabel: formatShortWeekday(dateStr),
      dateLabel: formatShortMonthDay(dateStr),
      totalMinutes: bucket.totalMinutes,
      sessionCount: bucket.sessionCount,
      isToday: dateStr === todayStr,
    };
  });
}

/**
 * Calculates weekly goal progress safely with zero NaN/Infinity edge cases.
 * Uses exact minutes internally; rounds percentage only for display and clamps bar width to 0–100%.
 */
export function calculateWeeklyGoalSummary(
  entries: StudyEntry[],
  weeklyGoalHours: number,
  todayStr: string = getTodayLocalDate(),
): WeeklyGoalSummary {
  const { start, end } = getLastSevenDaysRange(todayStr);
  const weeklyEntries = getRollingWeekEntries(entries, todayStr);
  const completedMinutes = calculateTotalMinutes(weeklyEntries);

  const safeGoalHours = Number.isFinite(weeklyGoalHours) && weeklyGoalHours > 0 ? weeklyGoalHours : 0;
  const targetMinutes = Math.round(safeGoalHours * 60);

  if (targetMinutes <= 0) {
    return {
      targetHours: 0,
      targetMinutes: 0,
      completedMinutes,
      remainingMinutes: 0,
      exceededMinutes: 0,
      percentage: 0,
      barPercentage: 0,
      status: 'unset',
      windowStart: start,
      windowEnd: end,
    };
  }

  const remainingMinutes = Math.max(0, targetMinutes - completedMinutes);
  const exceededMinutes = Math.max(0, completedMinutes - targetMinutes);
  const exactPercent = (completedMinutes / targetMinutes) * 100;
  const displayPercent = Math.round(exactPercent);
  const barPercentage = Math.min(100, Math.max(0, Math.round(exactPercent)));

  let status: WeeklyGoalSummary['status'] = 'in_progress';
  if (completedMinutes > targetMinutes) {
    status = 'exceeded';
  } else if (completedMinutes === targetMinutes) {
    status = 'achieved';
  }

  return {
    targetHours: safeGoalHours,
    targetMinutes,
    completedMinutes,
    remainingMinutes,
    exceededMinutes,
    percentage: displayPercent,
    barPercentage,
    status,
    windowStart: start,
    windowEnd: end,
  };
}

export interface RecentSubjectStatus {
  subject: string;
  latestDate: string;
  topic: string;
  daysSince: number;
}

/**
 * Returns the latest completed (non-future) session per subject using normalized keys.
 * Shared single source of truth for both Revision Reminders and the Up-To-Date Subjects list.
 */
function getLatestCompletedBySubject(
  entries: StudyEntry[],
  todayStr: string,
): Map<string, { displaySubject: string; entry: StudyEntry; daysSince: number }> {
  const map = new Map<string, { displaySubject: string; entry: StudyEntry; daysSince: number }>();

  for (const entry of entries) {
    if (!isValidDateString(entry.date)) continue;
    const daysSince = daysBetweenLocalDates(entry.date, todayStr);
    // Exclude future-dated entries from completed study history
    if (daysSince < 0) continue;

    const displaySubject = entry.subject.trim().replace(/\s+/g, ' ');
    if (!displaySubject) continue;
    const key = getNormalizedSubjectKey(displaySubject);

    const existing = map.get(key);
    if (
      !existing ||
      entry.date > existing.entry.date ||
      (entry.date === existing.entry.date && entry.createdAt > existing.entry.createdAt)
    ) {
      map.set(key, { displaySubject, entry, daysSince });
    }
  }

  return map;
}

/**
 * Lists subjects studied within the last 0–2 calendar days (clear of the 3-day reminder rule).
 */
export function getRecentlyStudiedSubjects(
  entries: StudyEntry[],
  todayStr: string = getTodayLocalDate(),
): RecentSubjectStatus[] {
  const latestMap = getLatestCompletedBySubject(entries, todayStr);
  return Array.from(latestMap.values())
    .filter((item) => item.daysSince >= 0 && item.daysSince < 3)
    .map((item) => ({
      subject: item.displaySubject,
      latestDate: item.entry.date,
      topic: item.entry.topic,
      daysSince: item.daysSince,
    }))
    .sort((a, b) => {
      if (a.daysSince !== b.daysSince) return a.daysSince - b.daysSince;
      return a.subject.localeCompare(b.subject);
    });
}

/**
 * Generates deterministic, rule-based smart alerts (F6):
 * 1) Subject revision reminders for recorded subjects not studied for >= 3 local calendar days.
 * 2) Weekly goal progress alert comparing rolling 7-day minutes to weekly target.
 */
export function generateSmartAlerts(
  entries: StudyEntry[],
  weeklyGoalHours: number,
  todayStr: string = getTodayLocalDate(),
): SmartAlert[] {
  const alerts: SmartAlert[] = [];

  // ALERT CATEGORY 1: Subject Revision Reminder (>= 3 calendar days since latest completed session)
  const latestBySubject = getLatestCompletedBySubject(entries, todayStr);
  const revisionAlerts: SmartAlert[] = [];

  for (const { displaySubject, entry: latestEntry, daysSince } of latestBySubject.values()) {
    if (daysSince >= 3) {
      revisionAlerts.push({
        id: `revision-${getNormalizedSubjectKey(displaySubject).replace(/\s+/g, '-')}`,
        category: 'revision',
        priority: daysSince >= 5 ? 'high' : 'medium',
        title: `${displaySubject} revision reminder`,
        message: `You haven't studied ${displaySubject} for ${daysSince} days. Time to revise!`,
        detectedFact: `${daysSince} calendar days have passed since your last logged ${displaySubject} session.`,
        supportingData: `Last session: ${formatDisplayDate(latestEntry.date)} · Topic: ${latestEntry.topic} (${formatMinutesToHoursMins(latestEntry.minutes)}, Confidence ${latestEntry.confidence}/5).`,
        suggestedAction: `Consider a focused 30–45 minute review session in ${displaySubject} to keep key ideas fresh.`,
        actionLabel: `Log ${displaySubject} session`,
        actionTarget: 'sessions',
        actionSubject: displaySubject,
        daysSinceLastStudy: daysSince,
      });
    }
  }

  revisionAlerts.sort((a, b) => {
    const diff = (b.daysSinceLastStudy ?? 0) - (a.daysSinceLastStudy ?? 0);
    return diff !== 0 ? diff : a.title.localeCompare(b.title);
  });
  alerts.push(...revisionAlerts);

  // ALERT CATEGORY 2: Weekly Goal Progress
  const goal = calculateWeeklyGoalSummary(entries, weeklyGoalHours, todayStr);
  const windowLabel = `${formatShortMonthDay(goal.windowStart)} – ${formatShortMonthDay(goal.windowEnd)}`;

  if (goal.status === 'unset') {
    alerts.push({
      id: 'goal-unset',
      category: 'goal',
      priority: 'info',
      title: 'Set a weekly study target',
      message: 'No weekly study target is currently configured.',
      detectedFact: 'Your weekly goal is currently unset (0 hours).',
      supportingData: `Logged over the last 7 days (${windowLabel}): ${formatMinutesToHoursMins(goal.completedMinutes)}.`,
      suggestedAction: 'Set a realistic weekly target (such as 8–12 hours) so StudySprint can track your pace.',
      actionLabel: 'Set weekly goal',
      actionTarget: 'goals',
    });
  } else if (goal.status === 'in_progress') {
    alerts.push({
      id: 'goal-shortfall',
      category: 'goal',
      priority: goal.percentage < 50 ? 'high' : 'medium',
      title: 'Weekly study goal progress',
      message: `You're ${formatDurationProse(goal.remainingMinutes)} short of this week's target.`,
      detectedFact: `You have completed ${goal.percentage}% of your ${formatGoalHours(goal.targetHours)} rolling 7-day goal.`,
      supportingData: `${formatMinutesToHoursMins(goal.completedMinutes)} studied out of ${formatMinutesToHoursMins(goal.targetMinutes)} (${windowLabel}).`,
      suggestedAction: 'Splitting the remaining time into manageable daily sessions makes hitting your goal easier.',
      actionLabel: 'Log study session',
      actionTarget: 'sessions',
    });
  } else if (goal.status === 'achieved') {
    alerts.push({
      id: 'goal-achieved',
      category: 'goal',
      priority: 'positive',
      title: 'Weekly study goal reached',
      message: `Well done! You've met your ${formatGoalHours(goal.targetHours)} weekly target.`,
      detectedFact: `Your rolling 7-day study time matches your target of ${formatMinutesToHoursMins(goal.targetMinutes)}.`,
      supportingData: `${formatMinutesToHoursMins(goal.completedMinutes)} studied across ${windowLabel} (100% completion).`,
      suggestedAction: 'Use any extra study time to revisit lower-confidence topics or plan next week’s target.',
      actionLabel: 'View goals',
      actionTarget: 'goals',
    });
  } else {
    alerts.push({
      id: 'goal-exceeded',
      category: 'goal',
      priority: 'positive',
      title: 'Weekly study goal exceeded',
      message: `Target achieved! You're ${formatDurationProse(goal.exceededMinutes)} ahead of your ${formatGoalHours(goal.targetHours)} weekly goal.`,
      detectedFact: `You have reached ${goal.percentage}% of your rolling 7-day study target.`,
      supportingData: `${formatMinutesToHoursMins(goal.completedMinutes)} studied vs ${formatMinutesToHoursMins(goal.targetMinutes)} target (${windowLabel}).`,
      suggestedAction: 'Keep pacing steady across all subjects and give extra attention to lower-confidence topics.',
      actionLabel: 'Inspect analytics',
      actionTarget: 'analytics',
    });
  }

  return alerts;
}

/**
 * Filters study entries non-destructively using AND intersection across
 * subject, date range (inclusive YYYY-MM-DD), and case-insensitive trimmed search.
 */
export function filterStudyEntries(entries: StudyEntry[], filters: FilterState): StudyEntry[] {
  const query = filters.search.trim().toLowerCase();
  const subjectFilter = filters.subject.trim();
  const normalizedFilterSubject =
    subjectFilter && subjectFilter !== 'ALL' ? getNormalizedSubjectKey(subjectFilter) : '';
  const startDate = filters.startDate.trim();
  const endDate = filters.endDate.trim();

  return sortEntriesNewestFirst(entries).filter((entry) => {
    if (normalizedFilterSubject && getNormalizedSubjectKey(entry.subject) !== normalizedFilterSubject) {
      return false;
    }
    if (startDate && entry.date < startDate) {
      return false;
    }
    if (endDate && entry.date > endDate) {
      return false;
    }
    if (query) {
      const matchesSubject = entry.subject.toLowerCase().includes(query);
      const matchesTopic = entry.topic.toLowerCase().includes(query);
      if (!matchesSubject && !matchesTopic) return false;
    }
    return true;
  });
}

/**
 * Returns unique canonical subjects across stored records and user suggestions.
 */
export function getUniqueSubjects(entries: StudyEntry[], suggestions: string[] = []): string[] {
  const seen = new Map<string, string>();
  for (const subject of suggestions) {
    const trimmed = subject.trim().replace(/\s+/g, ' ');
    if (trimmed && !seen.has(trimmed.toLowerCase())) {
      seen.set(trimmed.toLowerCase(), trimmed);
    }
  }
  for (const entry of entries) {
    const trimmed = entry.subject.trim().replace(/\s+/g, ' ');
    if (trimmed && !seen.has(trimmed.toLowerCase())) {
      seen.set(trimmed.toLowerCase(), trimmed);
    }
  }
  return Array.from(seen.values());
}

export interface StreakCalendarDay {
  date: string;
  shortWeekday: string;
  dateLabel: string;
  dayNumber: number;
  active: boolean;
  totalMinutes: number;
  sessionCount: number;
  isToday: boolean;
}

export interface StudyStreakSummary {
  currentStreakDays: number;
  longestStreakDays: number;
  totalActiveDays: number;
  studiedToday: boolean;
  lastActiveDate: string | null;
  motivationalMessage: string;
  recentCalendar: StreakCalendarDay[];
}

function buildStreakMotivation(
  currentStreakDays: number,
  longestStreakDays: number,
  studiedToday: boolean,
  totalActiveDays: number,
): string {
  if (totalActiveDays === 0) {
    return 'Log your first completed study session to ignite your revision streak.';
  }
  if (currentStreakDays === 0) {
    return longestStreakDays > 0
      ? `Your best run is ${longestStreakDays} ${longestStreakDays === 1 ? 'day' : 'days'}. Log a session today to start a fresh streak.`
      : 'Log a session today to start building a consistent daily study rhythm.';
  }
  if (!studiedToday) {
    return `You studied yesterday — log one session today to extend your streak to ${currentStreakDays + 1} days.`;
  }
  if (currentStreakDays >= longestStreakDays && currentStreakDays >= 5) {
    return `New personal best! ${currentStreakDays} consecutive days of focused revision.`;
  }
  if (currentStreakDays >= 7) {
    return `Outstanding momentum — ${currentStreakDays} straight days of study logged.`;
  }
  if (currentStreakDays >= 3) {
    return `Strong habit forming. Keep your ${currentStreakDays}-day revision streak going tomorrow.`;
  }
  return 'Great start today. Show up again tomorrow to build daily study momentum.';
}

/**
 * Computes consecutive local calendar study days (Revision Streak bonus feature).
 * Uses existing study entries as the sole source of truth (no duplicate localStorage keys).
 * - Multiple entries on the same date count as one active day.
 * - Excludes invalid/future dates and non-positive durations.
 * - Handles month changes, year transitions, and DST safely via local calendar date math.
 * - If studied today: counts streak ending today.
 * - If not studied today but studied yesterday: retains streak ending yesterday.
 * - Otherwise: current streak is 0 while longest streak preserves the historical maximum.
 */
export function calculateStudyStreak(
  entries: StudyEntry[],
  todayStr: string = getTodayLocalDate(),
): StudyStreakSummary {
  const byDate = new Map<string, { totalMinutes: number; sessionCount: number }>();

  for (const entry of entries) {
    if (!isValidDateString(entry.date)) continue;
    const safeMinutes = getSafePositiveMinutes(entry.minutes);
    if (safeMinutes <= 0) continue;
    if (daysBetweenLocalDates(entry.date, todayStr) < 0) continue; // strictly exclude future dates

    const existing = byDate.get(entry.date) ?? { totalMinutes: 0, sessionCount: 0 };
    existing.totalMinutes += safeMinutes;
    existing.sessionCount += 1;
    byDate.set(entry.date, existing);
  }

  // Build chronological 14-day local calendar ending today
  const recentCalendar: StreakCalendarDay[] = [];
  for (let offset = -13; offset <= 0; offset += 1) {
    const dateStr = shiftLocalDate(todayStr, offset);
    const bucket = byDate.get(dateStr);
    const dayNumber = Number.parseInt(dateStr.slice(8, 10), 10);
    recentCalendar.push({
      date: dateStr,
      shortWeekday: formatShortWeekday(dateStr),
      dateLabel: formatShortMonthDay(dateStr),
      dayNumber: Number.isFinite(dayNumber) ? dayNumber : 0,
      active: Boolean(bucket && bucket.totalMinutes > 0),
      totalMinutes: bucket?.totalMinutes ?? 0,
      sessionCount: bucket?.sessionCount ?? 0,
      isToday: dateStr === todayStr,
    });
  }

  if (byDate.size === 0) {
    return {
      currentStreakDays: 0,
      longestStreakDays: 0,
      totalActiveDays: 0,
      studiedToday: false,
      lastActiveDate: null,
      motivationalMessage: buildStreakMotivation(0, 0, false, 0),
      recentCalendar,
    };
  }

  const studiedToday = byDate.has(todayStr);
  const yesterdayStr = shiftLocalDate(todayStr, -1);

  let currentStreakDays = 0;
  let cursor = studiedToday ? todayStr : byDate.has(yesterdayStr) ? yesterdayStr : null;
  while (cursor && byDate.has(cursor)) {
    currentStreakDays += 1;
    cursor = shiftLocalDate(cursor, -1);
  }

  const sortedAsc = Array.from(byDate.keys()).sort();
  const lastActiveDate = sortedAsc[sortedAsc.length - 1] ?? null;

  let longestStreakDays = 1;
  let run = 1;
  for (let i = 1; i < sortedAsc.length; i += 1) {
    if (daysBetweenLocalDates(sortedAsc[i - 1], sortedAsc[i]) === 1) {
      run += 1;
      if (run > longestStreakDays) longestStreakDays = run;
    } else {
      run = 1;
    }
  }

  return {
    currentStreakDays,
    longestStreakDays,
    totalActiveDays: byDate.size,
    studiedToday,
    lastActiveDate,
    motivationalMessage: buildStreakMotivation(
      currentStreakDays,
      longestStreakDays,
      studiedToday,
      byDate.size,
    ),
    recentCalendar,
  };
}
