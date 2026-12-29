import { ArrowLeft, Flag, History as HistoryIcon, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ReportedJob, ScamReport } from '../types';
import { formatDisplayDate } from '../utils/trackerUtils';
import { getVerdictStyle } from './RiskMeter';
import { ScamResultCard } from './ScamResultCard';

interface HistoryProps {
  history: ScamReport[];
  reportedJobs: ReportedJob[];
  onClearHistory: () => void;
  onDeleteReported: (id: string) => void;
  onGoToChecker: () => void;
}

type HistoryView = 'scans' | 'reported';

export function History({
  history,
  reportedJobs,
  onClearHistory,
  onDeleteReported,
  onGoToChecker,
}: HistoryProps) {
  const [view, setView] = useState<HistoryView>('scans');
  const [selectedReport, setSelectedReport] = useState<ScamReport | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const reportedIds = new Set(reportedJobs.map((r) => r.id));

  if (selectedReport) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => setSelectedReport(null)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to history
        </button>

        <ScamResultCard
          report={selectedReport}
          isSaved={true}
          isReported={reportedIds.has(selectedReport.id)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1
            className="text-3xl font-bold tracking-[-0.015em] text-slate-900 dark:text-slate-50"
            style={{ textWrap: 'balance' }}
          >
            History & reported jobs
          </h1>
          <p className="text-[15px] text-slate-600 dark:text-slate-400">
            Stored locally in this browser only. Click any scan to reopen the full report.
          </p>
        </div>

        {view === 'scans' && history.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmClear ? (
              <>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Clear all scans?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="min-h-[38px] rounded-lg bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 dark:bg-red-600"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[38px] rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear history
              </button>
            )}
          </div>
        )}
      </div>

      {/* Segmented switcher */}
      <div className="inline-flex rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800/80">
        <button
          type="button"
          onClick={() => setView('scans')}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
            view === 'scans'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-50'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Scan history ({history.length})
        </button>
        <button
          type="button"
          onClick={() => setView('reported')}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
            view === 'reported'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-50'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Reported ({reportedJobs.length})
        </button>
      </div>

      {view === 'scans' ? (
        history.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
            <HistoryIcon
              className="mx-auto h-9 w-9 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
              No saved scans yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Every job post you check in the Scam Checker is saved here automatically so you can reopen the full report anytime.
            </p>
            <button
              type="button"
              onClick={onGoToChecker}
              className="mt-5 min-h-[42px] rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              Check a job post
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <ul className="divide-y divide-slate-200 dark:divide-slate-800">
              {history.map((item) => {
                const verdictStyle = getVerdictStyle(item.verdict);
                const snippet = item.jobText.slice(0, 120).replace(/\s+/g, ' ').trim();
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedReport(item)}
                      className="flex w-full flex-col gap-3 px-5 py-4 text-left transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between dark:hover:bg-slate-800/60"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {item.companyName || 'Unnamed company'}
                          </span>
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold ${verdictStyle.badge}`}
                          >
                            {item.verdict}
                          </span>
                        </div>
                        <p className="truncate text-sm text-slate-600 dark:text-slate-400">
                          {snippet}
                          {item.jobText.length > 120 ? '…' : ''}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                        <span>{formatDisplayDate(item.createdAt)}</span>
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {item.riskScore}/100
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )
      ) : reportedJobs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <Flag
            className="mx-auto h-9 w-9 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
            No reported jobs yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Jobs you flag with “Report this job” are saved locally here so you can avoid them or submit details to cybercrime.gov.in.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reportedJobs.map((item) => {
            const verdictStyle = getVerdictStyle(item.verdict);
            return (
              <article
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {item.companyName || 'Unnamed company'}
                    </h2>
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold ${verdictStyle.badge}`}
                    >
                      {item.verdict} · {item.riskScore}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Reported {formatDisplayDate(item.reportedAt)}
                    {item.recruiterEmail ? ` · ${item.recruiterEmail}` : ''}
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    {item.topReason}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteReported(item.id)}
                  aria-label={`Remove reported job ${item.companyName || 'unnamed'}`}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-red-900 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
