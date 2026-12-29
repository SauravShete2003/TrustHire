import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Flag,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { SCAM_DISCLAIMER } from '../types';
import type { RedFlagItem, ScamReport } from '../types';
import { formatDisplayDate } from '../utils/trackerUtils';
import { getVerdictStyle, RiskMeter } from './RiskMeter';

interface ScamResultCardProps {
  report: ScamReport;
  isSaved: boolean;
  isReported: boolean;
  onSave?: () => void;
  onReport?: () => void;
}

function formatReportAsText(report: ScamReport): string {
  const combinedFlags = [
    ...report.ruleFindings.map((f) => `- [Check] ${f.flag}: ${f.why}`),
    ...report.aiFlags.map((f) => `- [AI] ${f.flag}: ${f.why}`),
  ];

  return [
    `TrustHire Risk Report`,
    `Verdict: ${report.verdict} (${report.riskScore}/100)`,
    report.companyName ? `Company: ${report.companyName}` : '',
    report.recruiterEmail ? `Recruiter email: ${report.recruiterEmail}` : '',
    `Date checked: ${formatDisplayDate(report.createdAt)}`,
    '',
    'Red flags:',
    combinedFlags.length > 0 ? combinedFlags.join('\n') : '- None detected',
    '',
    'Green flags:',
    report.greenFlags.length > 0
      ? report.greenFlags.map((g) => `- ${g}`).join('\n')
      : '- None detected',
    '',
    'What to do next:',
    report.whatToDoNext.length > 0
      ? report.whatToDoNext.map((s) => `- ${s}`).join('\n')
      : '- Verify independently on the official company website.',
    '',
    SCAM_DISCLAIMER,
  ]
    .filter((line) => line !== '')
    .join('\n');
}

export function ScamResultCard({
  report,
  isSaved,
  isReported,
  onSave,
  onReport,
}: ScamResultCardProps) {
  const [copied, setCopied] = useState(false);
  const verdictStyle = getVerdictStyle(report.verdict);

  const combinedRedFlags: RedFlagItem[] = [
    ...report.ruleFindings.map((f) => ({
      flag: f.flag,
      why: f.why,
      source: 'rule' as const,
      severity: f.severity,
    })),
    ...report.aiFlags
      .filter(
        (ai) =>
          !report.ruleFindings.some(
            (r) => r.flag.toLowerCase() === ai.flag.toLowerCase()
          )
      )
      .map((ai) => ({
        flag: ai.flag,
        why: ai.why,
        source: 'ai' as const,
      })),
  ];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatReportAsText(report));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for restricted clipboard permissions
      setCopied(false);
    }
  };

  const VerdictIcon =
    report.verdict === 'High Risk'
      ? ShieldAlert
      : report.verdict === 'Suspicious'
        ? AlertTriangle
        : ShieldCheck;

  return (
    <section
      aria-label="Job risk analysis report"
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Top verdict + meter summary */}
      <div className="grid gap-6 border-b border-slate-200 p-6 md:grid-cols-[240px_1fr] md:items-center dark:border-slate-800">
        <div className="flex justify-center">
          <RiskMeter score={report.riskScore} verdict={report.verdict} />
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-sm font-semibold ${verdictStyle.badge}`}
            >
              <VerdictIcon className="h-4 w-4" aria-hidden="true" />
              {verdictStyle.label}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {formatDisplayDate(report.createdAt)}
              {report.companyName ? ` · ${report.companyName}` : ''}
            </span>
          </div>

          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {report.verdict === 'High Risk'
              ? 'Strong warning signs detected — do not pay or share documents.'
              : report.verdict === 'Suspicious'
                ? 'Several concerns need verification before you respond.'
                : 'Few warning signs found, though you should still verify directly.'}
          </h2>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {report.confidenceNote}
          </p>

          {/* Summary counts as quiet unboxed metadata */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
              {combinedRedFlags.length}
            </span>
            <span>red flag{combinedRedFlags.length === 1 ? '' : 's'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
              {report.greenFlags.length}
            </span>
            <span>green flag{report.greenFlags.length === 1 ? '' : 's'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
              {report.ruleFindings.length}
            </span>
            <span>automated rule hit{report.ruleFindings.length === 1 ? '' : 's'}</span>
          </div>
        </div>
      </div>

      {/* Findings grid */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {/* Red flags */}
        <div className="p-6">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Red flags found
          </h3>
          {combinedRedFlags.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              No clear scam patterns were triggered in the text or recruiter details.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
              {combinedRedFlags.map((item, idx) => (
                <li key={`${item.flag}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                      {item.flag}
                    </p>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {item.source === 'rule' ? 'Rule check' : 'AI review'}
                      {item.severity ? ` · ${item.severity} risk` : ''}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.why}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Green flags + What to do next side by side */}
        <div className="grid divide-y divide-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-slate-800">
          <div className="p-6">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Green flags
            </h3>
            {report.greenFlags.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                No strong legitimacy signals stood out in the pasted text.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {report.greenFlags.map((flag, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <span>{flag}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-6">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              What to do next
            </h3>
            {report.whatToDoNext.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Verify the role directly on the company’s official website before proceeding.
              </p>
            ) : (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {report.whatToDoNext.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>

      {/* Required disclaimer + actions */}
      <div className="space-y-4 rounded-b-xl border-t border-slate-200 bg-slate-50/80 p-6 dark:border-slate-800 dark:bg-slate-950/60">
        <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <span>{SCAM_DISCLAIMER}</span>
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copied ? 'Copied report' : 'Copy report'}
          </button>

          {onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={isSaved}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isSaved
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500'
              }`}
            >
              {isSaved ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
              {isSaved ? 'Saved to history' : 'Save to history'}
            </button>
          )}

          {onReport && (
            <button
              type="button"
              onClick={onReport}
              disabled={isReported}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isReported
                  ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300'
                  : 'border-red-200 bg-white text-red-700 hover:bg-red-50 dark:border-red-900/70 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40'
              }`}
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              {isReported ? 'Saved to Reported' : 'Report this job'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
