import { AlertCircle, ChevronDown, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SAMPLE_JOB_POSTS } from '../data/samples';
import {
  LONG_TEXT_WARNING_THRESHOLD,
  MAX_JOB_TEXT_LENGTH,
} from '../types';
import type { SampleJobPost, ScamInput, ScamReport } from '../types';
import { analyzeScamWithAi } from '../utils/api';
import { runScamRuleChecks } from '../utils/scamRules';
import { createLocalId } from '../utils/storage';
import { ScamResultCard } from './ScamResultCard';

interface ScamCheckerProps {
  savedIds: Set<string>;
  reportedIds: Set<string>;
  onSaveToHistory: (report: ScamReport, options?: { silent?: boolean }) => void;
  onReportJob: (report: ScamReport) => void;
}

export function ScamChecker({
  savedIds,
  reportedIds,
  onSaveToHistory,
  onReportJob,
}: ScamCheckerProps) {
  const [form, setForm] = useState<ScamInput>({
    jobText: '',
    companyName: '',
    recruiterEmail: '',
    jobLink: '',
  });
  const [showExamples, setShowExamples] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [report, setReport] = useState<ScamReport | null>(null);
  const exampleMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        exampleMenuRef.current &&
        !exampleMenuRef.current.contains(event.target as Node)
      ) {
        setShowExamples(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLoadSample = (sample: SampleJobPost) => {
    setForm({
      jobText: sample.jobText,
      companyName: sample.companyName,
      recruiterEmail: sample.recruiterEmail,
      jobLink: sample.jobLink,
    });
    setValidationError(null);
    setError(null);
    setReport(null);
    setShowExamples(false);
  };

  const handleClear = () => {
    setForm({ jobText: '', companyName: '', recruiterEmail: '', jobLink: '' });
    setValidationError(null);
    setError(null);
    setReport(null);
  };

  const handleAnalyze = async () => {
    const trimmed = form.jobText.trim();
    if (!trimmed) {
      setValidationError('Paste a job post, HR message, or offer email before checking.');
      return;
    }
    if (trimmed.length < 15) {
      setValidationError('Please paste a little more text (at least 15 characters) for an accurate check.');
      return;
    }

    setValidationError(null);
    setError(null);
    setLoading(true);

    const ruleFindings = runScamRuleChecks(form);

    try {
      const ai = await analyzeScamWithAi(form, ruleFindings);
      const nextReport: ScamReport = {
        id: createLocalId('scan'),
        createdAt: new Date().toISOString(),
        companyName: form.companyName.trim(),
        recruiterEmail: form.recruiterEmail.trim(),
        jobLink: form.jobLink.trim(),
        jobText: trimmed,
        riskScore: ai.riskScore,
        verdict: ai.verdict,
        ruleFindings,
        aiFlags: ai.redFlags,
        greenFlags: ai.greenFlags,
        whatToDoNext: ai.whatToDoNext,
        confidenceNote: ai.confidenceNote,
      };
      setReport(nextReport);
      onSaveToHistory(nextReport, { silent: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not complete the analysis. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const charCount = form.jobText.length;
  const isLongInput = charCount > LONG_TEXT_WARNING_THRESHOLD;
  const liveRulePreview = form.jobText.trim().length >= 20 ? runScamRuleChecks(form) : [];

  return (
    <div className="space-y-8">
      {/* Intro heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          <h1
            className="text-3xl font-bold tracking-[-0.015em] text-slate-900 dark:text-slate-50"
            style={{ textWrap: 'balance' }}
          >
            Check a job offer before you reply
          </h1>
          <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
            Paste any recruiter message, WhatsApp text, email, or listing. TrustHire combines instant rule-based checks with AI review tailored for Indian job seekers.
          </p>
        </div>

        {/* Try an example dropdown */}
        <div className="relative shrink-0" ref={exampleMenuRef}>
          <button
            type="button"
            onClick={() => setShowExamples((prev) => !prev)}
            aria-expanded={showExamples}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <span>Try an example</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${showExamples ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          {showExamples && (
            <div
              role="menu"
              aria-label="Sample job posts"
              className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="border-b border-slate-100 px-3.5 py-2 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Load a sample (3 scams · 2 genuine)
              </div>
              {SAMPLE_JOB_POSTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  role="menuitem"
                  onClick={() => handleLoadSample(sample)}
                  className="flex w-full flex-col gap-0.5 border-b border-slate-100 px-3.5 py-2.5 text-left transition-colors last:border-b-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/80"
                >
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {sample.label}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {sample.companyName} · {sample.recruiterEmail}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main checker input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAnalyze();
        }}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="space-y-5">
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <label
                htmlFor="scam-job-text"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Job post, HR message, or email
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isLongInput
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {charCount.toLocaleString('en-IN')} / {MAX_JOB_TEXT_LENGTH.toLocaleString('en-IN')}
              </span>
            </div>
            <textarea
              id="scam-job-text"
              rows={8}
              maxLength={MAX_JOB_TEXT_LENGTH}
              value={form.jobText}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, jobText: e.target.value }));
                if (validationError) setValidationError(null);
              }}
              placeholder="Paste the job post, HR message or email here"
              className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-950"
            />
            {isLongInput && (
              <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                This message is quite long. For the clearest check, focus on the job duties, pay, contact details, and instructions.
              </p>
            )}
            {validationError && (
              <p
                role="alert"
                className="mt-2 flex items-center gap-1.5 text-sm font-medium text-red-700 dark:text-red-400"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{validationError}</span>
              </p>
            )}
          </div>

          {/* Optional fields */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="scam-company"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Company name <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="scam-company"
                type="text"
                maxLength={200}
                value={form.companyName}
                onChange={(e) => setForm((prev) => ({ ...prev, companyName: e.target.value }))}
                placeholder="e.g. Infosys"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="scam-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Recruiter email <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="scam-email"
                type="text"
                maxLength={200}
                value={form.recruiterEmail}
                onChange={(e) => setForm((prev) => ({ ...prev, recruiterEmail: e.target.value }))}
                placeholder="e.g. hr@company.com"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="scam-link"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Job link <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="scam-link"
                type="text"
                maxLength={500}
                value={form.jobLink}
                onChange={(e) => setForm((prev) => ({ ...prev, jobLink: e.target.value }))}
                placeholder="https://careers.company.com/..."
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-70 whitespace-nowrap dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Analyzing job…</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Check this job</span>
                  </>
                )}
              </button>

              {(form.jobText || form.companyName || form.recruiterEmail || form.jobLink) && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="min-h-[46px] rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  Clear
                </button>
              )}
            </div>

            {liveRulePreview.length > 0 && !report && !loading && (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                <span className="font-mono tabular-nums">{liveRulePreview.length}</span> instant rule signal{liveRulePreview.length === 1 ? '' : 's'} spotted — click Check this job for full report
              </p>
            )}
          </div>
        </div>
      </form>

      {/* API error banner with retry */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900/80 dark:bg-red-950/40"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-sm text-red-900 dark:text-red-200">
              <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <p>{error}</p>
            </div>
            <button
              type="button"
              onClick={handleAnalyze}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-800 transition-colors hover:bg-red-100 dark:border-red-800 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-950"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </button>
          </div>

          {/* Still show rule-based checks if AI fails */}
          {liveRulePreview.length > 0 && (
            <div className="mt-4 border-t border-red-200 pt-4 dark:border-red-900/60">
              <p className="text-xs font-semibold text-red-900 dark:text-red-200">
                Instant rule-based signals found in the text:
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-red-800 dark:text-red-300">
                {liveRulePreview.map((item) => (
                  <li key={item.id}>
                    <strong>{item.flag}:</strong> {item.why}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Analysis loading state */}
      {loading && (
        <div
          aria-live="polite"
          className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900"
        >
          <Loader2
            className="mx-auto h-7 w-7 animate-spin text-teal-700 dark:text-teal-400"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Running rule checks and AI risk review…
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            This usually takes just a few seconds. Nothing is stored on a server.
          </p>
        </div>
      )}

      {/* Result card */}
      {report && !loading && (
        <ScamResultCard
          report={report}
          isSaved={savedIds.has(report.id)}
          isReported={reportedIds.has(report.id)}
          onSave={() => onSaveToHistory(report)}
          onReport={() => onReportJob(report)}
        />
      )}

      {/* Quiet guide below empty form */}
      {!report && !loading && !error && (
        <div className="grid gap-6 border-t border-slate-200 pt-8 md:grid-cols-3 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Instant rule-based checks
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Scans for upfront fee requests, Gmail/Outlook impersonation, WhatsApp-only hiring, early Aadhaar/PAN/OTP asks, urgency, and domain mismatches.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Context-aware AI review
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Evaluates tone, role realism, hiring steps, and subtle wording tricks to produce a clear 0–100 risk estimate and next steps.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Private by default
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              No account needed. Your scan history, reported jobs, and application tracker stay strictly in this browser’s local storage.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
