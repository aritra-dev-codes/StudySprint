import { useCallback, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import {
  ExamInput,
  ExamItem,
  NavSection,
  StudyEntry,
  StudyEntryInput,
  ToastMessage,
} from './types/study';
import { useStudyData } from './hooks/useStudyData';
import { useAppearance } from './hooks/useAppearance';
import { useFocusTimer } from './hooks/useFocusTimer';
import { useExams } from './hooks/useExams';
import { FOCUS_MODE_META } from './utils/focusTimer';
import { OpeningExperience } from './components/Onboarding/OpeningExperience';
import { Sidebar } from './components/Layout/Sidebar';
import { TopBar } from './components/Layout/TopBar';
import { ToastStack } from './components/UI/Toast';
import { ConfirmModal } from './components/UI/ConfirmModal';
import { EditEntryModal } from './components/Sessions/EditEntryModal';
import { OverviewPage } from './pages/OverviewPage';
import { StudySessionsPage } from './pages/StudySessionsPage';
import { FocusTimerPage } from './pages/FocusTimerPage';
import { ExamsPage } from './pages/ExamsPage';
import { HistoryPage } from './pages/HistoryPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { GoalsPage } from './pages/GoalsPage';
import { InsightsPage } from './pages/InsightsPage';
import { SettingsPage } from './pages/SettingsPage';

type ConfirmDialogState =
  | { type: 'delete-entry'; entry: StudyEntry }
  | { type: 'delete-exam'; exam: ExamItem }
  | { type: 'reset-demo' }
  | { type: 'clear-all' }
  | null;

export default function App() {
  const study = useStudyData();
  const appearance = useAppearance();

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [prefillSubject, setPrefillSubject] = useState<string | undefined>(undefined);
  const [prefillMinutes, setPrefillMinutes] = useState<number | undefined>(undefined);
  const [focusSearchToken, setFocusSearchToken] = useState(0);

  const [editingEntry, setEditingEntry] = useState<StudyEntry | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4200);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const focusTimer = useFocusTimer({
    onComplete: (mode, completedFocusMinutes) => {
      if (mode === 'focus' && completedFocusMinutes) {
        pushToast(
          'success',
          `Focus session complete (${completedFocusMinutes} min)`,
          'Open Focus Timer if you want to log this session into your study history.',
        );
      } else {
        pushToast(
          'info',
          `${FOCUS_MODE_META[mode].label} complete`,
          'Ready to begin your next focus block.',
        );
      }
    },
  });

  const exams = useExams(study.todayStr, study.allKnownSubjects);

  const handleNavigate = useCallback(
    (section: NavSection, subjectForSession?: string, minutesForSession?: number) => {
      setActiveSection(section);
      setPrefillSubject(section === 'sessions' ? subjectForSession : undefined);
      setPrefillMinutes(section === 'sessions' ? minutesForSession : undefined);
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    },
    [],
  );

  const handleRecordCompletedFocus = useCallback(
    (minutes: number) => {
      focusTimer.dismissCompletion();
      handleNavigate('sessions', undefined, minutes);
      pushToast(
        'info',
        `${minutes} minutes prefilled`,
        'Select your subject, topic, and confidence rating to save this study session.',
      );
    },
    [focusTimer, handleNavigate, pushToast],
  );

  const handleOpenSearch = useCallback(() => {
    setActiveSection('history');
    setFocusSearchToken((prev) => prev + 1);
  }, []);

  const handleAddEntry = useCallback(
    (input: StudyEntryInput) => {
      const result = study.addEntry(input);
      if (!result.ok) {
        return result;
      }
      setPrefillSubject(undefined);
      setPrefillMinutes(undefined);
      pushToast(
        'success',
        'Study session saved',
        `${result.entry.subject} · ${result.entry.topic} (${result.entry.minutes} min) added to history.`,
      );
      return result;
    },
    [pushToast, study],
  );

  const handleUpdateEntry = useCallback(
    (id: string, input: StudyEntryInput) => {
      const result = study.updateEntry(id, input);
      if (!result.ok) {
        return result;
      }
      pushToast(
        'success',
        'Study session updated',
        `${result.entry.subject} · ${result.entry.topic} has been saved.`,
      );
      return result;
    },
    [pushToast, study],
  );

  const handleAddExam = useCallback(
    (input: ExamInput) => {
      const result = exams.addExam(input);
      if (result.ok && result.exam) {
        pushToast(
          'success',
          'Exam added to countdown',
          `${result.exam.name} (${result.exam.subject}) scheduled for ${result.exam.date}.`,
        );
      }
      return result;
    },
    [exams, pushToast],
  );

  const handleUpdateExam = useCallback(
    (id: string, input: ExamInput) => {
      const result = exams.updateExam(id, input);
      if (result.ok && result.exam) {
        pushToast(
          'success',
          'Exam updated',
          `${result.exam.name} (${result.exam.subject}) has been saved.`,
        );
      }
      return result;
    },
    [exams, pushToast],
  );

  const handleUpdateGoal = useCallback(
    (rawHours: string | number) => {
      const result = study.updateWeeklyGoal(rawHours);
      if (result.ok) {
        pushToast('success', 'Weekly goal updated', `Target set to ${result.hours} hours per 7 days.`);
      }
      return result;
    },
    [pushToast, study],
  );

  const handleClearGoal = useCallback(() => {
    study.clearWeeklyGoal();
    pushToast('info', 'Weekly goal cleared', 'You can configure a new target anytime.');
  }, [pushToast, study]);

  const handleAddSubjectSuggestion = useCallback(
    (raw: string) => {
      const result = study.addSubjectSuggestion(raw);
      if (result.ok) {
        pushToast('success', 'Subject suggestion added', `${result.subject} is now available in quick picks.`);
      }
      return result;
    },
    [pushToast, study],
  );

  const handleRemoveSubjectSuggestion = useCallback(
    (subject: string) => {
      study.removeSubjectSuggestion(subject);
      pushToast('info', 'Subject suggestion removed', `${subject} was removed from quick picks.`);
    },
    [pushToast, study],
  );

  const handleRestoreDefaultSubjects = useCallback(() => {
    study.restoreDefaultSubjects();
    pushToast('info', 'Default subjects restored', 'Standard subject suggestions are ready to use.');
  }, [pushToast, study]);

  const handleLoadSampleData = useCallback(() => {
    const count = study.loadSampleDataOnly();
    pushToast('success', 'Sample study data loaded', `${count} fictional demonstration sessions added.`);
  }, [pushToast, study]);

  const handleExploreFreshOrSample = useCallback(() => {
    if (study.entries.length > 0) {
      study.clearAllData();
      appearance.completeOpening();
      pushToast('info', 'Clean workspace ready', 'Start by logging your first study session.');
    } else {
      const count = study.loadSampleDataOnly();
      appearance.completeOpening();
      pushToast(
        'success',
        'Sample study data loaded',
        `${count} fictional demonstration sessions are ready to explore.`,
      );
    }
  }, [appearance, pushToast, study]);

  const handleConfirmAction = useCallback(() => {
    if (!confirmDialog) return;

    if (confirmDialog.type === 'delete-entry') {
      const { entry } = confirmDialog;
      const result = study.deleteEntry(entry.id);
      if (result.ok) {
        pushToast(
          'success',
          'Study session deleted',
          `Removed ${entry.subject} · ${entry.topic} from history.`,
        );
      }
    } else if (confirmDialog.type === 'delete-exam') {
      const { exam } = confirmDialog;
      const deleted = exams.deleteExam(exam.id);
      if (deleted) {
        pushToast(
          'success',
          'Exam removed',
          `Deleted ${exam.name} (${exam.subject}) from your countdown list.`,
        );
      }
    } else if (confirmDialog.type === 'reset-demo') {
      const count = study.resetDemoData();
      pushToast(
        'success',
        'Demo data restored',
        `Loaded ${count} fictional demonstration records and default settings.`,
      );
    } else if (confirmDialog.type === 'clear-all') {
      study.clearAllData();
      pushToast('info', 'All study records cleared', 'Your browser study history is now empty.');
    }

    setConfirmDialog(null);
  }, [confirmDialog, exams, pushToast, study]);

  const activeAlertCount = study.smartAlerts.filter(
    (alert) => alert.priority === 'high' || alert.priority === 'medium',
  ).length;
  const sampleEntryCount = study.entries.filter((entry) => entry.isSample).length;

  if (appearance.showOpening) {
    return (
      <OpeningExperience
        goalSummary={study.goalSummary}
        dailyActivity={study.dailyActivity}
        weeklySubjectStats={study.weeklySubjectStats}
        studyStreak={study.studyStreak}
        entryCount={study.entries.length}
        activeReminderCount={activeAlertCount}
        onEnterWorkspace={appearance.completeOpening}
        onExploreFreshOrSample={handleExploreFreshOrSample}
      />
    );
  }

  return (
    <div className="relative flex min-h-screen bg-[var(--ss-bg-canvas)] text-[var(--ss-text-primary)]">
      {/* Subtle atmospheric radial depth & grain */}
      <div className="ss-atmosphere" aria-hidden="true" />
      <div className="ss-grain" aria-hidden="true" />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[var(--ss-cobalt)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Sidebar
        activeSection={activeSection}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileNavOpen}
        activeAlertCount={activeAlertCount}
        examReminderCount={exams.activeReminderCount}
        isFocusRunning={focusTimer.timerState.status === 'running'}
        resolvedTheme={appearance.resolvedTheme}
        onSelectSection={(section) => handleNavigate(section)}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileNavOpen(false)}
        onToggleTheme={appearance.cycleThemeQuick}
      />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <TopBar
          activeSection={activeSection}
          todayStr={study.todayStr}
          activeAlertCount={activeAlertCount}
          resolvedTheme={appearance.resolvedTheme}
          focusTimerState={focusTimer.timerState}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenSearch={handleOpenSearch}
          onOpenInsights={() => handleNavigate('insights')}
          onOpenFocusTimer={() => handleNavigate('focus')}
          onAddSession={() => handleNavigate('sessions')}
          onToggleTheme={appearance.cycleThemeQuick}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-24 pt-6 focus:outline-none sm:px-6 lg:px-8 lg:pb-12"
        >
          {/* Storage warning / corruption recovery banner */}
          {study.storageStatus.errorMessage && (
            <div
              role="alert"
              className="ss-glass mb-6 flex flex-col gap-3 border-[var(--ss-warning)]/35 px-4 py-3.5 text-xs text-[var(--ss-text-primary)] sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ss-warning)]"
                  aria-hidden="true"
                />
                <p className="leading-relaxed text-[var(--ss-text-secondary)]">
                  {study.storageStatus.errorMessage}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {study.storageStatus.recoveredFromError && (
                  <button
                    type="button"
                    onClick={() => setConfirmDialog({ type: 'reset-demo' })}
                    className="ss-btn-secondary min-h-[34px] px-3 py-1 text-xs font-medium whitespace-nowrap"
                  >
                    Safe reset demo data
                  </button>
                )}
                <button
                  type="button"
                  onClick={study.dismissStorageWarning}
                  aria-label="Dismiss storage notice"
                  className="rounded-md p-1.5 text-[var(--ss-text-muted)] transition-colors hover:bg-[var(--ss-bg-elevated)] hover:text-[var(--ss-text-primary)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewPage
              todayStr={study.todayStr}
              entries={study.entries}
              weeklyEntries={study.weeklyEntries}
              weeklyMinutes={study.weeklyMinutes}
              weeklyAverageConfidence={study.weeklyAverageConfidence}
              weeklySubjectStats={study.weeklySubjectStats}
              dailyActivity={study.dailyActivity}
              weakestSubjects={study.weakestSubjects}
              goalSummary={study.goalSummary}
              smartAlerts={study.smartAlerts}
              studyStreak={study.studyStreak}
              nearestExam={exams.nearestExam}
              upcomingExamCountdowns={exams.upcomingCountdowns}
              passedExamCount={exams.passedCountdowns.length}
              isFirstRunPromptVisible={study.isFirstRunPromptVisible}
              onDismissFirstRun={study.dismissFirstRunBanner}
              onClearAllRequest={() => setConfirmDialog({ type: 'clear-all' })}
              onLoadSampleData={handleLoadSampleData}
              onEditEntry={(entry) => setEditingEntry(entry)}
              onRequestDeleteEntry={(entry) => setConfirmDialog({ type: 'delete-entry', entry })}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'sessions' && (
            <StudySessionsPage
              todayStr={study.todayStr}
              entries={study.entries}
              subjectSuggestions={study.settings.subjectSuggestions}
              allKnownSubjects={study.allKnownSubjects}
              prefillSubject={prefillSubject}
              prefillMinutes={prefillMinutes}
              goalSummary={study.goalSummary}
              onAddEntry={handleAddEntry}
              onNavigate={(section) => handleNavigate(section)}
            />
          )}

          {activeSection === 'focus' && (
            <FocusTimerPage
              settings={focusTimer.settings}
              timerState={focusTimer.timerState}
              onStart={focusTimer.start}
              onPause={focusTimer.pause}
              onResume={focusTimer.resume}
              onReset={focusTimer.reset}
              onSelectMode={focusTimer.selectMode}
              onToggleSound={focusTimer.toggleSound}
              onUpdateSettings={focusTimer.updateSettings}
              onResetDefaultSettings={focusTimer.resetDefaultSettings}
              onRecordCompletedFocus={handleRecordCompletedFocus}
              onDismissCompletion={focusTimer.dismissCompletion}
            />
          )}

          {activeSection === 'exams' && (
            <ExamsPage
              todayStr={study.todayStr}
              subjectOptions={study.allKnownSubjects}
              upcomingCountdowns={exams.upcomingCountdowns}
              passedCountdowns={exams.passedCountdowns}
              nearestExam={exams.nearestExam}
              storageNotice={exams.storageNotice}
              onAddExam={handleAddExam}
              onUpdateExam={handleUpdateExam}
              onRequestDeleteExam={(exam) => setConfirmDialog({ type: 'delete-exam', exam })}
              onResetSampleExams={() => {
                exams.resetSampleExams();
                pushToast('info', 'Sample exams loaded', 'Fictional upcoming exams added to your schedule.');
              }}
              onLogRevisionForSubject={(subject) => handleNavigate('sessions', subject)}
            />
          )}

          {activeSection === 'history' && (
            <HistoryPage
              entries={study.entries}
              focusSearchToken={focusSearchToken}
              onEditEntry={(entry) => setEditingEntry(entry)}
              onRequestDeleteEntry={(entry) => setConfirmDialog({ type: 'delete-entry', entry })}
              onLoadSampleData={handleLoadSampleData}
              onNavigate={(section) => handleNavigate(section)}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsPage
              entries={study.entries}
              weeklyEntries={study.weeklyEntries}
              weeklyMinutes={study.weeklyMinutes}
              weeklySubjectStats={study.weeklySubjectStats}
              allTimeSubjectStats={study.allTimeSubjectStats}
              dailyActivity={study.dailyActivity}
              goalSummary={study.goalSummary}
              onNavigate={(section) => handleNavigate(section)}
            />
          )}

          {activeSection === 'goals' && (
            <GoalsPage
              weeklyGoalHours={study.settings.weeklyGoalHours}
              goalSummary={study.goalSummary}
              weeklySubjectStats={study.weeklySubjectStats}
              dailyActivity={study.dailyActivity}
              studyStreak={study.studyStreak}
              onUpdateGoal={handleUpdateGoal}
              onClearGoal={handleClearGoal}
              onNavigate={(section) => handleNavigate(section)}
            />
          )}

          {activeSection === 'insights' && (
            <InsightsPage
              entries={study.entries}
              smartAlerts={study.smartAlerts}
              recentlyStudiedSubjects={study.recentlyStudiedSubjects}
              weakestSubjects={study.weakestSubjects}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsPage
              settings={study.settings}
              entryCount={study.entries.length}
              sampleEntryCount={sampleEntryCount}
              storageStatus={study.storageStatus}
              themeMode={appearance.themeMode}
              onChangeTheme={appearance.setThemeMode}
              onReplayOpening={appearance.reopenOpening}
              onUpdateGoal={handleUpdateGoal}
              onAddSubjectSuggestion={handleAddSubjectSuggestion}
              onRemoveSubjectSuggestion={handleRemoveSubjectSuggestion}
              onRestoreDefaultSubjects={handleRestoreDefaultSubjects}
              onRequestResetDemo={() => setConfirmDialog({ type: 'reset-demo' })}
              onRequestClearAll={() => setConfirmDialog({ type: 'clear-all' })}
            />
          )}

          {/* Quiet persistent competition compliance footer */}
          <footer className="mt-12 border-t border-[var(--ss-border)] pt-5 text-xs text-[var(--ss-text-muted)]">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span>StudySprint · Study smarter. Track progress. Improve consistently.</span>
              <span>Demo application — use fictional study data only.</span>
            </div>
          </footer>
        </main>
      </div>

      {/* Edit Study Record Modal (F3) */}
      <EditEntryModal
        entry={editingEntry}
        subjectSuggestions={study.settings.subjectSuggestions}
        allKnownSubjects={study.allKnownSubjects}
        todayStr={study.todayStr}
        onSave={handleUpdateEntry}
        onClose={() => setEditingEntry(null)}
      />

      {/* Confirmation Dialogs (Delete Study Entry, Delete Exam, Reset Demo, Clear All) */}
      <ConfirmModal
        isOpen={confirmDialog !== null}
        title={
          confirmDialog?.type === 'delete-entry'
            ? 'Delete study session?'
            : confirmDialog?.type === 'delete-exam'
              ? 'Delete exam countdown?'
              : confirmDialog?.type === 'reset-demo'
                ? 'Reset fictional demonstration data?'
                : 'Clear all saved study records?'
        }
        description={
          confirmDialog?.type === 'delete-entry'
            ? `This will permanently remove "${confirmDialog.entry.subject} — ${confirmDialog.entry.topic}" (${confirmDialog.entry.minutes} minutes on ${confirmDialog.entry.date}) from your browser storage.`
            : confirmDialog?.type === 'delete-exam'
              ? `This will permanently remove "${confirmDialog.exam.name}" (${confirmDialog.exam.subject} on ${confirmDialog.exam.date}) from your exam countdown list.`
              : confirmDialog?.type === 'reset-demo'
                ? 'This will replace your current records and settings with the default fictional demonstration study sessions and a 10-hour weekly goal.'
                : 'This will remove every study session currently stored in your browser. Your weekly goal setting will stay intact.'
        }
        confirmLabel={
          confirmDialog?.type === 'delete-entry'
            ? 'Delete session'
            : confirmDialog?.type === 'delete-exam'
              ? 'Delete exam'
              : confirmDialog?.type === 'reset-demo'
                ? 'Reset demo data'
                : 'Clear all records'
        }
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmDialog(null)}
      />

      {/* Accessible Toast Stack */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
