import {
  AlertCircle,
  Clock,
  Ghost,
  Info,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import { GHOST_SAMPLE_POST } from '../data/samples';
import { LONG_TEXT_WARNING_THRESHOLD, MAX_JOB_TEXT_LENGTH } from '../types';
import type { GhostInput, GhostLikelihood, GhostReport } from '../types';
import { analyzeGhostWithAi } from '../utils/api';
import { runGhostRuleChecks } from '../utils/ghostRules';
import { createLocalId } from '../utils/storage';

function getLikelihoodStyle(level: GhostLikelihood) {
  if (level === 'High') {
    return {
      badge:
        'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-900',
      label: 'Likely ghost job (high likelihood)',
    };
  }
  if (level === 'Medium') {
    return {
      badge:
        'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900',
      label: 'Possible ghost job (medium confidence)',
    };
  }
  return {
    badge:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900',
    label: 'Likely active opening (low likelihood)',
  };
}

export function GhostDetector() {
  const [form, setForm] = useState<GhostInput>({
    jobText: '',
    datePosted: '',
    repostCount: '',
    salaryRange: '',
  });
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<GhostReport | null>(null);

  const handleLoadExample = () => {
    setForm({
      jobText: GHOST_SAMPLE_POST.jobText,
      datePosted: GHOST_SAMPLE_POST.datePosted,
      repostCount: GHOST_SAMPLE_POST.repostCount,
      salaryRange: GHOST_SAMPLE_POST.salaryRange,
    });
    setValidationError(null);
    setError(null);
    setReport(null);
  };

  const handleClear = () => {
    setForm({ jobText: '', datePosted: '', repostCount: '', salaryRange: '' });
    setValidationError(null);
    setError(null);
    setReport(null);
  };

  const handleAnalyze = async () => {
    const trimmed = form.jobText.trim();
    if (!trimmed) {
      setValidationError('Paste a job description to check for ghost job signals.');
      return;
    }
    if (trimmed.length < 15) {
      setValidationError('Please paste a slightly longer job description (at least 15 characters).');
      return;
    }

    setValidationError(null);
    setError(null);
    setLoading(true);

    const ruleFindings = runGhostRuleChecks(form);

    try {
      const ai = await analyzeGhostWithAi(form, ruleFindings);
      setReport({
        id: createLocalId('ghost'),
        createdAt: new Date().toISOString(),
        datePosted: form.datePosted,
        repostCount: form.repostCount,
        salaryRange: form.salaryRange,
        ruleFindings,
        ghostLikelihood: ai.ghostLikelihood,
        reasons: ai.reasons,
        suggestion: ai.suggestion,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not evaluate this listing right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const isLongInput = form.jobText.length > LONG_TEXT_WARNING_THRESHOLD;
  const liveRules = form.jobText.trim().length >= 20 ? runGhostRuleChecks(form) : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          <h1
            className="text-3xl font-bold tracking-[-0.015em] text-slate-900 dark:text-slate-50"
            style={{ textWrap: 'balance' }}
          >
            Spot stale or ghost job listings
          </h1>
          <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
            Not every inactive post is intentional, so TrustHire estimates likelihood rather than claiming a listing is definitely fake.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadExample}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          {GHOST_SAMPLE_POST.label}
        </button>
      </div>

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
                htmlFor="ghost-job-text"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Job post text
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isLongInput
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {form.jobText.length.toLocaleString('en-IN')} /{' '}
                {MAX_JOB_TEXT_LENGTH.toLocaleString('en-IN')}
              </span>
            </div>
            <textarea
              id="ghost-job-text"
              rows={7}
              maxLength={MAX_JOB_TEXT_LENGTH}
              value={form.jobText}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, jobText: e.target.value }));
                if (validationError) setValidationError(null);
              }}
              placeholder="Paste the job description, requirements, and any hiring notes here"
              className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-950"
            />
            {isLongInput && (
              <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">
                Long input detected — trimming company boilerplate helps produce a sharper estimate.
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

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="ghost-date-posted"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Date posted <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="ghost-date-posted"
                type="date"
                value={form.datePosted}
                onChange={(e) => setForm((prev) => ({ ...prev, datePosted: e.target.value }))}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="ghost-repost-count"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Times seen posted <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="ghost-repost-count"
                type="number"
                min={1}
                max={99}
                value={form.repostCount}
                onChange={(e) => setForm((prev) => ({ ...prev, repostCount: e.target.value }))}
                placeholder="e.g. 3"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="ghost-salary-range"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Salary range <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="ghost-salary-range"
                type="text"
                maxLength={120}
                value={form.salaryRange}
                onChange={(e) => setForm((prev) => ({ ...prev, salaryRange: e.target.value }))}
                placeholder="e.g. 6 - 10 LPA"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-70 whitespace-nowrap dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Checking listing…</span>
                </>
              ) : (
                <>
                  <Ghost className="h-4 w-4" aria-hidden="true" />
                  <span>Check ghost signals</span>
                </>
              )}
            </button>

            {(form.jobText || form.datePosted || form.repostCount || form.salaryRange) && (
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[46px] rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </form>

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
          {liveRules.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-red-200 pt-3 text-sm text-red-800 dark:border-red-900/60 dark:text-red-300">
              {liveRules.map((rule) => (
                <li key={rule.id}>
                  <strong>{rule.flag}:</strong> {rule.why}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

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
            Reviewing posting age, specificity, and evergreen signals…
          </p>
        </div>
      )}

      {report && !loading && (
        <section
          aria-label="Ghost job assessment"
          className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="border-b border-slate-200 p-6 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-sm font-semibold ${
                  getLikelihoodStyle(report.ghostLikelihood).badge
                }`}
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                Ghost likelihood: {report.ghostLikelihood}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {getLikelihoodStyle(report.ghostLikelihood).label}
              </span>
            </div>

            <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {report.ghostLikelihood === 'High'
                ? 'This posting shows several signs often linked to stale or pipeline listings.'
                : report.ghostLikelihood === 'Medium'
                  ? 'Mixed signals — this role may still be open, though caution is sensible.'
                  : 'This listing looks reasonably specific and likely reflects an active search.'}
            </h2>
          </div>

          <div className="grid divide-y divide-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-slate-800">
            <div className="p-6">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Rule-based signs spotted ({report.ruleFindings.length})
              </h3>
              {report.ruleFindings.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  No major static ghost-job patterns were triggered from the inputs provided.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {report.ruleFindings.map((item) => (
                    <li key={item.id} className="text-sm">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.flag}
                      </p>
                      <p className="mt-0.5 leading-relaxed text-slate-600 dark:text-slate-400">
                        {item.why}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="p-6">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                AI observations
              </h3>
              {report.reasons.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  No additional wording concerns were highlighted.
                </p>
              ) : (
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {report.reasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-b-xl border-t border-slate-200 bg-slate-50/80 p-6 dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Suggested next step
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {report.suggestion}
              </p>
            </div>
            <p className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Ghost-job signals estimate likelihood only and cannot prove a role is closed or fake. Slow hiring cycles and forgotten posts are common.
              </span>
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
