import { Moon, ShieldCheck, Sun } from 'lucide-react';
import type { TabId } from '../types';
import type { ThemeMode } from '../utils/storage';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  historyCount: number;
  trackerCount: number;
}

const NAV_ITEMS: { id: TabId; label: string; mobileLabel: string }[] = [
  { id: 'scam', label: 'Scam Checker', mobileLabel: 'Scam' },
  { id: 'ghost', label: 'Ghost Detector', mobileLabel: 'Ghost' },
  { id: 'docs', label: 'Docs', mobileLabel: 'Docs' },
  { id: 'tracker', label: 'Tracker', mobileLabel: 'Tracker' },
  { id: 'learn', label: 'Learn', mobileLabel: 'Learn' },
  { id: 'history', label: 'History', mobileLabel: 'History' },
];

export function Header({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  historyCount,
  trackerCount,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm dark:border-slate-800/90 dark:bg-slate-950/95">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-8">
        {/* Zone 1: Brand mark, app name, and tagline */}
        <button
          type="button"
          onClick={() => onSelectTab('scam')}
          className="flex shrink-0 items-center gap-2.5 text-left transition-opacity hover:opacity-85 whitespace-nowrap"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white dark:bg-teal-600">
            <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50">
              TrustHire
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Check before you apply.
            </span>
          </span>
        </button>

        {/* Zone 2: Primary tab navigation (desktop single row) */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const count =
              item.id === 'history'
                ? historyCount
                : item.id === 'tracker'
                  ? trackerCount
                  : 0;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative shrink-0 whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span>{item.label}</span>
                {count > 0 && (
                  <span className="ml-1.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme toggle */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? (
              <Sun className="h-4.5 w-4.5" aria-hidden="true" />
            ) : (
              <Moon className="h-4.5 w-4.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile compact tabs (all 6 visible at 390px with no clipping) */}
      <nav
        aria-label="Mobile navigation"
        className="grid grid-cols-6 gap-0.5 border-t border-slate-200/80 px-1.5 py-1.5 md:hidden dark:border-slate-800/80"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[38px] whitespace-nowrap rounded-md px-0.5 py-1.5 text-center text-[11px] font-medium transition-colors ${
                isActive
                  ? 'bg-teal-700 text-white dark:bg-teal-600'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
              }`}
            >
              <span className="sm:hidden">{item.mobileLabel}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
