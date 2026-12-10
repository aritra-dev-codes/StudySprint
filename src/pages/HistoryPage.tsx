import { useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, Plus, RotateCcw, Search, Sparkles, Trash2 } from 'lucide-react';
import { CONFIDENCE_LABELS, FilterState, NavSection, StudyEntry } from '../types/study';
import { calculateTotalMinutes, filterStudyEntries } from '../utils/analytics';
import { formatDisplayDate, formatMinutesToHoursMins } from '../utils/dateUtils';
import { validateDateRange } from '../utils/validation';
import { EmptyState } from '../components/UI/EmptyState';

interface HistoryPageProps {
  entries: StudyEntry[];
  focusSearchToken: number;
  onEditEntry: (entry: StudyEntry) => void;
  onRequestDeleteEntry: (entry: StudyEntry) => void;
  onLoadSampleData: () => void;
  onNavigate: (section: NavSection) => void;
}

const INITIAL_FILTERS: FilterState = {
  search: '',
  subject: 'ALL',
  startDate: '',
  endDate: '',
};

export function HistoryPage({
  entries,
  focusSearchToken,
  onEditEntry,
  onRequestDeleteEntry,
  onLoadSampleData,
  onNavigate,
}: HistoryPageProps) {
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (focusSearchToken > 0) {
      searchInputRef.current?.focus();
    }
  }, [focusSearchToken]);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((entry) => set.add(entry.subject));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [entries]);

  useEffect(() => {
    if (filters.subject !== 'ALL' && !availableSubjects.includes(filters.subject)) {
      setFilters((prev) => ({ ...prev, subject: 'ALL' }));
    }
  }, [availableSubjects, filters.subject]);

  const dateRangeError = useMemo(
    () => validateDateRange(filters.startDate, filters.endDate),
    [filters.startDate, filters.endDate],
  );

  const filteredEntries = useMemo(() => {
    if (dateRangeError) return [];
    return filterStudyEntries(entries, filters);
  }, [dateRangeError, entries, filters]);

  const filteredTotalMinutes = useMemo(
    () => calculateTotalMinutes(filteredEntries),
    [filteredEntries],
  );

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.subject !== 'ALL' ||
    filters.startDate !== '' ||
    filters.endDate !== '';

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="ss-animate-page space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-[var(--ss-cobalt)]">
            Browser-local archive · Ordered newest first
          </p>
          <h1 className="font-editorial mt-1 text-2xl font-semibold tracking-tight text-[var(--ss-text-primary)] sm:text-3xl">
            Study history
          </h1>
          <p className="mt-1 text-sm text-[var(--ss-text-secondary)]">
            Search across subjects and topics, narrow by date range, or edit and remove entries with instant recalculation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('sessions')}
          className="ss-btn-primary inline-flex min-h-[44px] items-center justify-center gap-2 px-4 py-2 text-sm font-semibold whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add session
        </button>
      </section>

      {/* Frosted Glass Command Filter Bar (F4) */}
      <section
        aria-label="Filter and search study history"
        className="ss-glass p-5"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
          {/* Search across subject and topic */}
          <div className="space-y-1.5 xl:col-span-4">
            <label
              htmlFor="history-search"
              className="block text-xs font-medium text-[var(--ss-text-secondary)]"
            >
              Search subject or topic
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ss-text-muted)]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="history-search"
                type="search"
                placeholder="e.g. Physics, Integration..."
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                className="ss-input min-h-[42px] w-full py-2 pl-10 pr-3.5 text-sm"
              />
            </div>
          </div>

          {/* Subject filter */}
          <div className="space-y-1.5 xl:col-span-3">
            <label
              htmlFor="history-subject"
              className="block text-xs font-medium text-[var(--ss-text-secondary)]"
            >
              Subject
            </label>
            <select
              id="history-subject"
              value={filters.subject}
              onChange={(e) => setFilters((prev) => ({ ...prev, subject: e.target.value }))}
              className="ss-input min-h-[42px] w-full px-3 py-2 text-sm"
            >
              <option value="ALL">All subjects ({availableSubjects.length})</option>
              {availableSubjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
          </div>

          {/* Start date */}
          <div className="space-y-1.5 xl:col-span-2">
            <label
              htmlFor="history-start-date"
              className="block text-xs font-medium text-[var(--ss-text-secondary)]"
            >
              From date
            </label>
            <input
              id="history-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              className="ss-input min-h-[42px] w-full px-3 py-2 font-mono text-xs tabular-nums"
            />
          </div>

          {/* End date */}
          <div className="space-y-1.5 xl:col-span-2">
            <label
              htmlFor="history-end-date"
              className="block text-xs font-medium text-[var(--ss-text-secondary)]"
            >
              To date
            </label>
            <input
              id="history-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              className="ss-input min-h-[42px] w-full px-3 py-2 font-mono text-xs tabular-nums"
            />
          </div>

          {/* Clear filters */}
          <div className="flex items-end xl:col-span-1">
            <button
              type="button"
              onClick={handleClearFilters}
              disabled={!hasActiveFilters}
              className="ss-btn-secondary inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap"
              title="Clear all active filters"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          </div>
        </div>

        {dateRangeError && (
          <p role="alert" className="mt-3 text-xs font-medium text-[var(--ss-danger)]">
            {dateRangeError}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ss-border)] pt-3 text-xs text-[var(--ss-text-secondary)]">
          <span className="tabular-nums">
            Showing{' '}
            <strong className="font-mono font-semibold text-[var(--ss-text-primary)]">
              {filteredEntries.length}
            </strong>{' '}
            of{' '}
            <strong className="font-mono font-semibold text-[var(--ss-text-primary)]">
              {entries.length}
            </strong>{' '}
            saved {entries.length === 1 ? 'record' : 'records'}
          </span>
          <span className="font-mono tabular-nums">
            Filtered total:{' '}
            <strong className="font-semibold text-[var(--ss-cobalt)]">
              {formatMinutesToHoursMins(filteredTotalMinutes)}
            </strong>
          </span>
        </div>
      </section>

      {/* F2 & F3 History Ledger / Mobile Timeline */}
      <section className="ss-card overflow-hidden">
        {entries.length === 0 ? (
          <EmptyState
            title="Your study history is empty"
            description="Records saved in StudySprint stay stored in your browser even after refreshing or closing the tab. Add a fictional entry or load demonstration data to begin."
            action={
              <button
                type="button"
                onClick={() => onNavigate('sessions')}
                className="ss-btn-primary inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-sm font-semibold"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Log first session
              </button>
            }
            secondaryAction={
              <button
                type="button"
                onClick={onLoadSampleData}
                className="ss-btn-secondary inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-sm font-medium"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Load sample data
              </button>
            }
          />
        ) : dateRangeError ? (
          <EmptyState
            compact
            title="Adjust your date range"
            description={dateRangeError}
            action={
              <button
                type="button"
                onClick={handleClearFilters}
                className="ss-btn-secondary inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-medium"
              >
                Clear filters
              </button>
            }
          />
        ) : filteredEntries.length === 0 ? (
          <EmptyState
            compact
            title="No matching study sessions"
            description="No saved records match your current search or filter combination. Your underlying study records are unchanged."
            action={
              <button
                type="button"
                onClick={handleClearFilters}
                className="ss-btn-primary inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold"
              >
                Clear all filters
              </button>
            }
          />
        ) : (
          <>
            {/* Desktop Editorial Ledger */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--ss-border)] bg-[var(--ss-bg-elevated)] text-xs font-semibold text-[var(--ss-text-muted)]">
                    <th className="px-6 py-3.5 font-medium">Date</th>
                    <th className="px-4 py-3.5 font-medium">Subject</th>
                    <th className="px-4 py-3.5 font-medium">Topic</th>
                    <th className="px-4 py-3.5 text-right font-medium">Duration</th>
                    <th className="px-4 py-3.5 text-right font-medium">Confidence</th>
                    <th className="px-6 py-3.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ss-border)]">
                  {filteredEntries.map((entry) => (
                    <tr
                      key={entry.id}
                      className="transition-colors hover:bg-[var(--ss-bg-elevated)]/70"
                    >
                      <td className="px-6 py-4 font-mono text-xs tabular-nums text-[var(--ss-text-secondary)] whitespace-nowrap">
                        {formatDisplayDate(entry.date)}
                      </td>
                      <td className="max-w-[180px] break-words px-4 py-4 font-semibold text-[var(--ss-text-primary)]">
                        {entry.subject}
                      </td>
                      <td className="max-w-[320px] px-4 py-4">
                        <p className="break-words text-sm text-[var(--ss-text-primary)]">
                          {entry.topic}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--ss-text-muted)]">
                          {entry.isSample ? 'Fictional sample record' : 'Entered record'}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-xs font-semibold tabular-nums text-[var(--ss-cobalt)] whitespace-nowrap">
                        {formatMinutesToHoursMins(entry.minutes)}
                        <span className="ml-1 font-normal text-[var(--ss-text-muted)]">
                          ({entry.minutes}m)
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right text-xs tabular-nums whitespace-nowrap">
                        <span className="font-mono font-semibold text-[var(--ss-text-primary)]">
                          {entry.confidence}/5
                        </span>
                        <span className="mx-1.5 text-[var(--ss-text-muted)]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[var(--ss-text-secondary)]">
                          {CONFIDENCE_LABELS[entry.confidence].short}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditEntry(entry)}
                            aria-label={`Edit ${entry.subject} session on ${entry.date}`}
                            className="ss-btn-secondary inline-flex min-h-[34px] items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteEntry(entry)}
                            aria-label={`Delete ${entry.subject} session on ${entry.date}`}
                            className="ss-btn-danger inline-flex min-h-[34px] items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Timeline */}
            <ul className="divide-y divide-[var(--ss-border)] md:hidden">
              {filteredEntries.map((entry) => (
                <li key={entry.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-[var(--ss-text-primary)]">
                        {entry.subject}
                      </p>
                      <p className="mt-0.5 break-words text-sm text-[var(--ss-text-secondary)]">
                        {entry.topic}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[var(--ss-cobalt)]">
                      {formatMinutesToHoursMins(entry.minutes)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums text-[var(--ss-text-muted)]">
                    <span className="font-mono">{formatDisplayDate(entry.date)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Confidence {entry.confidence}/5 ({CONFIDENCE_LABELS[entry.confidence].short})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.isSample ? 'Fictional sample' : 'Entered'}</span>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditEntry(entry)}
                      className="ss-btn-secondary inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteEntry(entry)}
                      className="ss-btn-danger inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
