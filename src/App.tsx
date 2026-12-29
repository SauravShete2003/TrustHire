import { useEffect, useState } from 'react';
import { DocumentAnalyzer } from './components/DocumentAnalyzer';
import { Footer } from './components/Footer';
import { GhostDetector } from './components/GhostDetector';
import { Header } from './components/Header';
import { History } from './components/History';
import { Learn } from './components/Learn';
import { ScamChecker } from './components/ScamChecker';
import { Tracker } from './components/Tracker';
import type { JobApplication, ReportedJob, ScamReport, TabId } from './types';
import {
  clearHistoryStorage,
  loadApplications,
  loadHistory,
  loadReportedJobs,
  loadTheme,
  saveApplications,
  saveHistory,
  saveReportedJobs,
  saveTheme,
} from './utils/storage';
import type { ThemeMode } from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('scam');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [history, setHistory] = useState<ScamReport[]>(() => loadHistory());
  const [reportedJobs, setReportedJobs] = useState<ReportedJob[]>(() => loadReportedJobs());
  const [applications, setApplications] = useState<JobApplication[]>(() => loadApplications());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('no-theme-transition');
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    // Force reflow so class swap paints cleanly before re-enabling hover transitions
    void window.getComputedStyle(root).color;
    requestAnimationFrame(() => {
      root.classList.remove('no-theme-transition');
    });
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = (message: string) => setToast(message);

  const handleSaveToHistory = (report: ScamReport, options?: { silent?: boolean }) => {
    setHistory((prev) => {
      if (prev.some((item) => item.id === report.id)) return prev;
      const next = [report, ...prev];
      saveHistory(next);
      return next;
    });
    if (!options?.silent) {
      notify('Saved report to History.');
    }
  };

  const handleReportJob = (report: ScamReport) => {
    if (reportedJobs.some((item) => item.id === report.id)) return;
    const topReason =
      report.ruleFindings[0]?.flag ||
      report.aiFlags[0]?.flag ||
      'Flagged by user for review';

    const entry: ReportedJob = {
      id: report.id,
      reportedAt: new Date().toISOString(),
      companyName: report.companyName,
      recruiterEmail: report.recruiterEmail,
      jobLink: report.jobLink,
      jobText: report.jobText,
      riskScore: report.riskScore,
      verdict: report.verdict,
      topReason,
    };

    const next = [entry, ...reportedJobs];
    setReportedJobs(next);
    saveReportedJobs(next);
    notify('Added to your local Reported list.');
  };

  const handleClearHistory = () => {
    setHistory([]);
    clearHistoryStorage();
    notify('Scan history cleared.');
  };

  const handleDeleteReported = (id: string) => {
    const next = reportedJobs.filter((item) => item.id !== id);
    setReportedJobs(next);
    saveReportedJobs(next);
    notify('Removed from Reported list.');
  };

  const handleSaveApplications = (next: JobApplication[]) => {
    setApplications(next);
    saveApplications(next);
  };

  const savedIds = new Set(history.map((item) => item.id));
  const reportedIds = new Set(reportedJobs.map((item) => item.id));

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        historyCount={history.length}
        trackerCount={applications.length}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {activeTab === 'scam' && (
          <ScamChecker
            savedIds={savedIds}
            reportedIds={reportedIds}
            onSaveToHistory={handleSaveToHistory}
            onReportJob={handleReportJob}
          />
        )}

        {activeTab === 'ghost' && <GhostDetector />}

        {activeTab === 'docs' && <DocumentAnalyzer />}

        {activeTab === 'tracker' && (
          <Tracker
            applications={applications}
            onSaveApplications={handleSaveApplications}
            onNotify={notify}
          />
        )}

        {activeTab === 'learn' && <Learn />}

        {activeTab === 'history' && (
          <History
            history={history}
            reportedJobs={reportedJobs}
            onClearHistory={handleClearHistory}
            onDeleteReported={handleDeleteReported}
            onGoToChecker={() => setActiveTab('scam')}
          />
        )}
      </main>

      <Footer onOpenLearn={() => setActiveTab('learn')} />

      {/* Subtle accessible toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg dark:border-slate-300 dark:bg-white dark:text-slate-900"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
