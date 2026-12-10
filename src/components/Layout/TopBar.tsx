import { Bell, Menu, Moon, Plus, Search, Sun } from 'lucide-react';
import { NavSection } from '../../types/study';
import { formatDisplayDate } from '../../utils/dateUtils';
import { StudySprintLogo } from '../UI/StudySprintLogo';
import { NAV_ITEMS } from './Sidebar';

interface TopBarProps {
  activeSection: NavSection;
  todayStr: string;
  activeAlertCount: number;
  resolvedTheme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileNav: () => void;
  onOpenSearch: () => void;
  onOpenInsights: () => void;
  onAddSession: () => void;
}

export function TopBar({
  activeSection,
  todayStr,
  activeAlertCount,
  resolvedTheme,
  onToggleTheme,
  onOpenMobileNav,
  onOpenSearch,
  onOpenInsights,
  onAddSession,
}: TopBarProps) {
  const currentNav = NAV_ITEMS.find((item) => item.id === activeSection);
  const pageTitle = currentNav?.label ?? 'Overview';

  return (
    <header className="ss-glass-nav sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-[var(--ss-border)] px-3 sm:gap-3 sm:px-6 lg:px-8">
      {/* Left: Mobile menu + Official Icon (mobile) + Page title & local date */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="ss-btn-secondary inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="hidden items-center gap-2 min-[360px]:flex lg:hidden">
          <StudySprintLogo size={26} />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="font-editorial truncate text-base font-semibold text-[var(--ss-text-primary)] sm:text-lg">
              {pageTitle}
            </span>
            <span className="hidden text-[var(--ss-text-muted)] sm:inline" aria-hidden="true">
              /
            </span>
            <span className="hidden font-mono text-xs tabular-nums text-[var(--ss-text-muted)] sm:inline whitespace-nowrap">
              {formatDisplayDate(todayStr)}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Search shortcut, Insights indicator, Theme switch (mobile), and Primary CTA */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search study history"
          className="ss-btn-secondary hidden min-h-[38px] min-w-[38px] items-center justify-center gap-2 px-2.5 py-1.5 text-xs font-medium text-[var(--ss-text-secondary)] min-[380px]:inline-flex sm:px-3 whitespace-nowrap"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden md:inline">Search</span>
        </button>

        <button
          type="button"
          onClick={onOpenInsights}
          aria-label={`Smart insights (${activeAlertCount} active ${activeAlertCount === 1 ? 'reminder' : 'reminders'})`}
          className="ss-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[var(--ss-text-primary)] sm:px-3 whitespace-nowrap"
        >
          <Bell
            className={`h-3.5 w-3.5 ${
              activeAlertCount > 0 ? 'text-[var(--ss-cobalt)]' : 'text-[var(--ss-text-muted)]'
            }`}
            aria-hidden="true"
          />
          <span className="font-mono tabular-nums">{activeAlertCount}</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={resolvedTheme === 'dark' ? 'Switch to light editorial theme' : 'Switch to dark focus theme'}
          className="ss-btn-secondary inline-flex min-h-[38px] min-w-[38px] items-center justify-center lg:hidden"
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="h-3.5 w-3.5 text-[#A3E635]" aria-hidden="true" />
          ) : (
            <Moon className="h-3.5 w-3.5 text-[var(--ss-cobalt)]" aria-hidden="true" />
          )}
        </button>

        {activeSection !== 'sessions' && (
          <button
            type="button"
            onClick={onAddSession}
            className="ss-btn-primary inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 text-xs font-semibold sm:px-4 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Add session</span>
            <span className="sm:hidden">Log</span>
          </button>
        )}
      </div>
    </header>
  );
}
