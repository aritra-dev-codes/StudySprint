export type ConfidenceLevel = 1 | 2 | 3 | 4 | 5;

export type NavSection =
  | 'overview'
  | 'sessions'
  | 'focus'
  | 'exams'
  | 'history'
  | 'analytics'
  | 'goals'
  | 'insights'
  | 'settings';

export interface StudyEntry {
  id: string;
  date: string; // YYYY-MM-DD in local time
  subject: string;
  topic: string;
  minutes: number;
  confidence: ConfidenceLevel;
  createdAt: string; // ISO timestamp
  updatedAt?: string;
  isSample?: boolean;
}

export interface StudyEntryInput {
  date: string;
  subject: string;
  topic: string;
  minutes: string | number;
  confidence: number;
}

export interface StudySettings {
  weeklyGoalHours: number;
  subjectSuggestions: string[];
}

export interface ValidationErrors {
  date?: string;
  subject?: string;
  topic?: string;
  minutes?: string;
  confidence?: string;
}

export interface FilterState {
  search: string;
  subject: string;
  startDate: string;
  endDate: string;
}

export interface SubjectStats {
  subject: string;
  totalMinutes: number;
  sessionCount: number;
  averageConfidence: number;
  percentage: number;
  latestDate: string;
}

export interface DailyActivityPoint {
  date: string; // YYYY-MM-DD
  shortLabel: string; // e.g. Mon
  dateLabel: string; // e.g. Dec 10
  totalMinutes: number;
  sessionCount: number;
  isToday: boolean;
}

export interface WeakestSubjectResult {
  lowestConfidence: number;
  subjects: SubjectStats[];
}

export type GoalStatus = 'unset' | 'in_progress' | 'achieved' | 'exceeded';

export interface WeeklyGoalSummary {
  targetHours: number;
  targetMinutes: number;
  completedMinutes: number;
  remainingMinutes: number;
  exceededMinutes: number;
  percentage: number;
  barPercentage: number;
  status: GoalStatus;
  windowStart: string;
  windowEnd: string;
}

export type SmartAlertCategory = 'revision' | 'goal';
export type AlertPriority = 'high' | 'medium' | 'positive' | 'info';

export interface SmartAlert {
  id: string;
  category: SmartAlertCategory;
  priority: AlertPriority;
  title: string;
  message: string;
  detectedFact: string;
  supportingData: string;
  suggestedAction: string;
  actionLabel: string;
  actionTarget: NavSection;
  actionSubject?: string;
  daysSinceLastStudy?: number;
}

export interface StorageStatus {
  available: boolean;
  recoveredFromError: boolean;
  errorMessage: string | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

/* ==========================================================================
   BONUS 2: FOCUS TIMER TYPES (Separate from verified StudyEntry history)
   ========================================================================== */
export type FocusTimerMode = 'focus' | 'shortBreak' | 'longBreak';
export type FocusTimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface FocusTimerSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  soundEnabled: boolean;
}

export interface FocusTimerState {
  mode: FocusTimerMode;
  status: FocusTimerStatus;
  totalDurationMs: number;
  remainingMs: number;
  endTimestampMs: number | null;
  completedFocusMinutes: number | null;
  completedAt: string | null;
}

/* ==========================================================================
   BONUS 3: EXAM COUNTDOWN TYPES (Separate from StudyEntry history)
   ========================================================================== */
export interface ExamItem {
  id: string;
  name: string;
  subject: string;
  date: string; // YYYY-MM-DD local calendar date
  reminderDaysBefore: number;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  isSample?: boolean;
}

export interface ExamInput {
  name: string;
  subject: string;
  date: string;
  reminderDaysBefore: string | number;
  notes?: string;
}

export interface ExamValidationErrors {
  name?: string;
  subject?: string;
  date?: string;
  reminderDaysBefore?: string;
  notes?: string;
}

export type ExamCountdownStatus = 'today' | 'reminder' | 'upcoming' | 'passed';

export interface ExamCountdownView {
  exam: ExamItem;
  daysRemaining: number; // 0 = today, >0 = upcoming, <0 = passed
  status: ExamCountdownStatus;
  statusLabel: string;
  urgencyMessage: string;
}

export const DEFAULT_SUBJECT_SUGGESTIONS: string[] = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'History',
  'Computer Science',
  'Other',
];

export const CONFIDENCE_LABELS: Record<ConfidenceLevel, { label: string; short: string; description: string }> = {
  1: { label: 'Very low confidence', short: 'Very low', description: 'Needs foundational review' },
  2: { label: 'Low confidence', short: 'Low', description: 'Several concepts unclear' },
  3: { label: 'Moderate confidence', short: 'Moderate', description: 'Basic grasp, needs practice' },
  4: { label: 'Good confidence', short: 'Good', description: 'Comfortable with most problems' },
  5: { label: 'Very high confidence', short: 'Very high', description: 'Strong mastery of topic' },
};
