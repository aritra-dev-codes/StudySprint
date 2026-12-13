import { useEffect, useRef } from 'react';
import {
  BarChart3,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  History,
  LayoutDashboard,
  Lightbulb,
  Moon,
  PlusCircle,
  Settings,
  Sun,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { NavSection } from '../../types/study';
import { StudySprintLogo } from '../UI/StudySprintLogo';

export interface NavItemConfig {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
  { id: 'sessions', label: 'Study Sessions', shortLabel: 'Log', icon: PlusCircle },
  { id: 'focus', label: 'Focus Timer', shortLabel: 'Focus', icon: Timer },
  { id: 'exams', label: 'Exam Countdown', shortLabel: 'Exams', icon: CalendarClock },
  { id: 'history', label: 'History', shortLabel: 'History', icon: History },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  { id: 'goals', label: 'Goals', shortLabel: 'Goals', icon: Target },
  { id: 'insights', label: 'Smart Insights', shortLabel: 'Insights', icon: Lightbulb },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_BAR_IDS: NavSection[] = ['overview', 'sessions', 'focus', 'exams', 'history'];

interface SidebarProps {
  activeSection: NavSection;
  collapsed: boolean;
  mobileOpen: boolean;
  activeAlertCount: number;
  examReminderCount?: number;
  isFocusRunning?: boolean;
  resolvedTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectSection: (section: NavSection) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  collapsed,
  mobileOpen,
  activeAlertCount,
  examReminderCount = 0,
  isFocusRunning = false,
  resolvedTheme,
  onToggleTheme,
  onSelectSection,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const mobileCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    mobileCloseBtnRef.current?.focus();

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  return (
    <>
      {/* Desktop Sticky Frosted-Glass Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`ss-glass-nav hidden shrink-0 border-r lg:sticky lg:top-0 lg:z-20 lg:flex lg:h-screen lg:flex-col lg:transition-[width] lg:duration-200 ${
          collapsed ? 'lg:w-[80px]' : 'lg:w-[252px]'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`flex h-16 items-center border-b border-[var(--ss-border)] px-4 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="flex items-center gap-2.5 rounded-lg text-left transition-opacity hover:opacity-90"
            title="StudySprint Overview"
          >
            <StudySprintLogo size={32} />
            {!collapsed && (
              <span className="font-editorial text-lg font-semibold tracking-tight text-[var(--ss-text-primary)] whitespace-nowrap">
                StudySprint
              </span>
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              className="rounded-lg p-1.5 text-[var(--ss-text-muted)] transition-colors hover:bg-[var(--ss-bg-elevated)] hover:text-[var(--ss-text-primary)]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const showAlertCount = item.id === 'insights' && activeAlertCount > 0;
            const showExamReminder = item.id === 'exams' && examReminderCount > 0;
            const showFocusPulse = item.id === 'focus' && isFocusRunning;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={`group relative flex min-h-[42px] w-full items-center rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 ${
                  collapsed ? 'justify-center' : 'justify-between gap-3'
                } ${
                  isActive
                    ? 'bg-[var(--ss-cobalt-soft)] text-[var(--ss-text-primary)]'
                    : 'text-[var(--ss-text-secondary)] hover:bg-[var(--ss-bg-elevated)] hover:text-[var(--ss-text-primary)]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                      isActive ? 'text-[var(--ss-cobalt)]' : 'text-[var(--ss-text-muted)]'
                    }`}
                    aria-hidden="true"
                  />
                  {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
                </span>

                {!collapsed && showAlertCount && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ss-cobalt)]">
                    {activeAlertCount}
                  </span>
                )}
                {!collapsed && showExamReminder && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ss-cyan)]">
                    {examReminderCount}
                  </span>
                )}
                {!collapsed && showFocusPulse && (
                  <span
                    className="h-2 w-2 rounded-full bg-[var(--ss-cyan)] animate-pulse"
                    aria-label="Focus timer running"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Appearance toggle + Expand/Demo notice */}
        <div className="space-y-2 border-t border-[var(--ss-border)] p-3">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Switch to light editorial theme' : 'Switch to dark focus theme'}
            title={resolvedTheme === 'dark' ? 'Switch to Light Editorial' : 'Switch to Dark Focus'}
            className={`flex min-h-[40px] w-full items-center rounded-xl border border-[var(--ss-border)] bg-[var(--ss-bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ss-text-secondary)] transition-colors hover:border-[var(--ss-border-strong)] hover:text-[var(--ss-text-primary)] ${
              collapsed ? 'justify-center' : 'justify-between gap-2'
            }`}
          >
            <span className="flex items-center gap-2.5">
              {resolvedTheme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[var(--ss-cobalt)]" aria-hidden="true" />
              )}
              {!collapsed && (
                <span className="whitespace-nowrap">
                  {resolvedTheme === 'dark' ? 'Light theme' : 'Midnight dark'}
                </span>
              )}
            </span>
          </button>

          {collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="flex min-h-[38px] w-full items-center justify-center rounded-xl text-[var(--ss-text-muted)] transition-colors hover:bg-[var(--ss-bg-elevated)] hover:text-[var(--ss-text-primary)]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <p className="px-1.5 pt-1 text-[11px] leading-relaxed text-[var(--ss-text-muted)]">
              Demo app · Fictional study data stored in your browser.
            </p>
          )}
        </div>
      </aside>

      {/* Mobile Slide-Over Frosted Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#070B14]/70 backdrop-blur-[3px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="ss-glass-nav relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--ss-border)]">
            <div className="flex h-16 items-center justify-between border-b border-[var(--ss-border)] px-4">
              <div className="flex items-center gap-2.5">
                <StudySprintLogo size={30} />
                <span className="font-editorial text-lg font-semibold tracking-tight text-[var(--ss-text-primary)]">
                  StudySprint
                </span>
              </div>
              <button
                ref={mobileCloseBtnRef}
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-2 text-[var(--ss-text-muted)] transition-colors hover:bg-[var(--ss-bg-elevated)] hover:text-[var(--ss-text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                const showAlertCount = item.id === 'insights' && activeAlertCount > 0;
                const showExamReminder = item.id === 'exams' && examReminderCount > 0;
                const showFocusPulse = item.id === 'focus' && isFocusRunning;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--ss-cobalt-soft)] text-[var(--ss-text-primary)]'
                        : 'text-[var(--ss-text-secondary)] hover:bg-[var(--ss-bg-elevated)] hover:text-[var(--ss-text-primary)]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 ${isActive ? 'text-[var(--ss-cobalt)]' : 'text-[var(--ss-text-muted)]'}`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </span>
                    {showAlertCount && (
                      <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ss-cobalt)]">
                        {activeAlertCount}
                      </span>
                    )}
                    {showExamReminder && (
                      <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ss-cyan)]">
                        {examReminderCount}
                      </span>
                    )}
                    {showFocusPulse && (
                      <span
                        className="h-2 w-2 rounded-full bg-[var(--ss-cyan)] animate-pulse"
                        aria-label="Focus timer running"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="space-y-3 border-t border-[var(--ss-border)] p-4">
              <button
                type="button"
                onClick={onToggleTheme}
                className="ss-btn-secondary flex min-h-[42px] w-full items-center justify-center gap-2 px-3 py-2 text-xs font-medium"
              >
                {resolvedTheme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-[#22D3EE]" aria-hidden="true" />
                    <span>Switch to Light Theme</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[var(--ss-cobalt)]" aria-hidden="true" />
                    <span>Switch to Midnight Dark</span>
                  </>
                )}
              </button>
              <p className="text-xs leading-relaxed text-[var(--ss-text-muted)]">
                Demo application — fictional study data stored locally in your browser.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Compact Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Quick mobile navigation"
        className="ss-glass-nav fixed bottom-0 left-0 right-0 z-30 flex min-h-[58px] items-center justify-around border-t border-[var(--ss-border)] px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV_ITEMS.filter((item) => MOBILE_BAR_IDS.includes(item.id)).map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-[var(--ss-cobalt)]'
                  : 'text-[var(--ss-text-muted)] hover:text-[var(--ss-text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate whitespace-nowrap">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
