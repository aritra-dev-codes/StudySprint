const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Returns today's date in the user's local timezone as YYYY-MM-DD.
 * Avoids toISOString() UTC conversion bugs near midnight.
 */
export function getTodayLocalDate(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = pad2(referenceDate.getMonth() + 1);
  const day = pad2(referenceDate.getDate());
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD date string into a local Date at midnight.
 * Returns null if the format or calendar date is invalid (e.g. 2026-02-30).
 */
export function parseLocalDate(dateStr: string): Date | null {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = DATE_PATTERN.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function isValidDateString(dateStr: string): boolean {
  return parseLocalDate(dateStr) !== null;
}

/**
 * Shifts a local YYYY-MM-DD string by offsetDays (negative for past, positive for future).
 */
export function shiftLocalDate(dateStr: string, offsetDays: number): string {
  const base = parseLocalDate(dateStr);
  if (!base) return getTodayLocalDate();
  const shifted = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetDays);
  return getTodayLocalDate(shifted);
}

/**
 * Computes exact whole calendar days from earlierDateStr to laterDateStr.
 * Uses UTC midnight of the parsed local components so DST transitions never skew day counts.
 */
export function daysBetweenLocalDates(earlierDateStr: string, laterDateStr: string): number {
  const start = parseLocalDate(earlierDateStr);
  const end = parseLocalDate(laterDateStr);
  if (!start || !end) return 0;

  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUtc = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endUtc - startUtc) / MS_PER_DAY);
}

/**
 * Returns true if dateStr is strictly after today's local date.
 */
export function isFutureLocalDate(dateStr: string, todayStr: string = getTodayLocalDate()): boolean {
  if (!isValidDateString(dateStr)) return false;
  return daysBetweenLocalDates(todayStr, dateStr) > 0;
}

/**
 * Rolling 7-day window definition: today and the 6 calendar days before today.
 */
export function getLastSevenDaysRange(todayStr: string = getTodayLocalDate()): {
  start: string;
  end: string;
  dates: string[];
} {
  const dates: string[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    dates.push(shiftLocalDate(todayStr, offset));
  }
  return {
    start: dates[0],
    end: dates[dates.length - 1],
    dates,
  };
}

/**
 * Checks whether a study entry date falls inside the rolling 7-day window (today and 6 prior days).
 */
export function isDateInRollingWeek(dateStr: string, todayStr: string = getTodayLocalDate()): boolean {
  if (!isValidDateString(dateStr)) return false;
  const diff = daysBetweenLocalDates(dateStr, todayStr);
  return diff >= 0 && diff <= 6;
}

export function formatDisplayDate(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  if (!date) return dateStr;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatLongLocalDate(dateStr: string = getTodayLocalDate()): string {
  const date = parseLocalDate(dateStr);
  if (!date) return dateStr;
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortWeekday(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  if (!date) return '';
  return date.toLocaleDateString(undefined, { weekday: 'short' });
}

export function formatShortMonthDay(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  if (!date) return dateStr;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Formats minutes into compact hours and minutes, e.g. "1h 30m", "45m", "2h".
 */
export function formatMinutesToHoursMins(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '0m';
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/**
 * Formats minutes into natural prose for alerts, e.g. "7 hours", "1 hour 30 minutes", "45 minutes".
 */
export function formatDurationProse(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '0 minutes';
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;

  if (hours > 0 && mins === 0) {
    return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }
  if (hours === 0) {
    return `${mins} ${mins === 1 ? 'minute' : 'minutes'}`;
  }
  return `${hours}h ${mins}m`;
}

export function formatHoursDecimal(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '0.0h';
  return `${(totalMinutes / 60).toFixed(1)}h`;
}

export function formatGoalHours(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return '0 hours';
  const formatted = Number.isInteger(hours) ? String(hours) : hours.toFixed(1).replace(/\.0$/, '');
  return `${formatted} ${hours === 1 ? 'hour' : 'hours'}`;
}
