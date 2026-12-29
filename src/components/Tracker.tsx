import {
  AlertCircle,
  Bell,
  Briefcase,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { APPLICATION_STATUSES, GHOSTED_AFTER_DAYS } from '../types';
import type { ApplicationStatus, FollowUpMessage, JobApplication } from '../types';
import { generateFollowUpEmail } from '../utils/api';
import { createLocalId } from '../utils/storage';
import {
  computeTrackerSummary,
  daysSince,
  filterApplications,
  formatDisplayDate,
  getTodayIsoDate,
  isProbablyGhosted,
  sanitizeUrl,
} from '../utils/trackerUtils';
import type { TrackerStatusFilter } from '../utils/trackerUtils';

interface TrackerProps {
  applications: JobApplication[];
  onSaveApplications: (next: JobApplication[]) => void;
  onNotify: (message: string) => void;
}

interface FormState {
  company: string;
  role: string;
  jobLink: string;
  dateApplied: string;
  status: ApplicationStatus;
  notes: string;
}

function emptyForm(): FormState {
  return {
    company: '',
    role: '',
    jobLink: '',
    dateApplied: getTodayIsoDate(),
    status: 'Applied',
    notes: '',
  };
}

function getStatusBadgeClass(status: ApplicationStatus, ghosted: boolean): string {
  if (ghosted) {
    return 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900';
  }
  switch (status) {
    case 'Offer':
    case 'Interview':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900';
    case 'Replied':
      return 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900';
    case 'Rejected':
    case 'No response':
      return 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-900';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';
  }
}

export function Tracker({
  applications,
  onSaveApplications,
  onNotify,
}: TrackerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TrackerStatusFilter>('All');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [formError, setFormError] = useState<string | null>(null);

  // Follow-up email generator modal state
  const [followUpApp, setFollowUpApp] = useState<JobApplication | null>(null);
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [followUpError, setFollowUpError] = useState<string | null>(null);
  const [followUpResult, setFollowUpResult] = useState<FollowUpMessage | null>(null);
  const [copiedFollowUp, setCopiedFollowUp] = useState(false);

  const summary = useMemo(() => computeTrackerSummary(applications), [applications]);
  const filteredApps = useMemo(
    () => filterApplications(applications, searchQuery, statusFilter),
    [applications, searchQuery, statusFilter]
  );

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setShowForm(true);
  };

  const openEditForm = (app: JobApplication) => {
    setEditingId(app.id);
    setForm({
      company: app.company,
      role: app.role,
      jobLink: app.jobLink,
      dateApplied: app.dateApplied,
      status: app.status,
      notes: app.notes,
    });
    setFormError(null);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormError(null);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const company = form.company.trim();
    const role = form.role.trim();
    if (!company || !role) {
      setFormError('Please enter both the company name and the role title.');
      return;
    }
    if (!form.dateApplied) {
      setFormError('Please choose the date you applied.');
      return;
    }

    const today = getTodayIsoDate();

    if (editingId) {
      const updated = applications.map((item) =>
        item.id === editingId
          ? {
              ...item,
              company,
              role,
              jobLink: form.jobLink.trim(),
              dateApplied: form.dateApplied,
              status: form.status,
              notes: form.notes.trim(),
              // If the user explicitly changed status/details, refresh lastUpdated
              lastUpdated:
                item.status !== form.status ? today : item.lastUpdated || form.dateApplied,
            }
          : item
      );
      onSaveApplications(updated);
      onNotify(`Updated application for ${company}.`);
    } else {
      const newApp: JobApplication = {
        id: createLocalId('app'),
        company,
        role,
        jobLink: form.jobLink.trim(),
        dateApplied: form.dateApplied,
        lastUpdated: form.dateApplied,
        status: form.status,
        notes: form.notes.trim(),
      };
      onSaveApplications([newApp, ...applications]);
      onNotify(`Added ${role} at ${company}.`);
    }

    handleCloseForm();
  };

  const handleDelete = (app: JobApplication) => {
    const next = applications.filter((item) => item.id !== app.id);
    onSaveApplications(next);
    onNotify(`Removed ${app.company} from tracker.`);
  };

  const handleQuickStatusChange = (app: JobApplication, nextStatus: ApplicationStatus) => {
    const today = getTodayIsoDate();
    const updated = applications.map((item) =>
      item.id === app.id
        ? { ...item, status: nextStatus, lastUpdated: today }
        : item
    );
    onSaveApplications(updated);
    onNotify(`Marked ${app.company} as ${nextStatus}.`);
  };

  const handleGenerateFollowUp = async (app: JobApplication) => {
    setFollowUpApp(app);
    setFollowUpResult(null);
    setFollowUpError(null);
    setCopiedFollowUp(false);
    setFollowUpLoading(true);

    try {
      const elapsed = daysSince(app.dateApplied);
      const message = await generateFollowUpEmail(app, elapsed);
      setFollowUpResult(message);
    } catch (err) {
      setFollowUpError(
        err instanceof Error
          ? err.message
          : 'Could not generate a follow-up message. Please try again.'
      );
    } finally {
      setFollowUpLoading(false);
    }
  };

  const handleCopyFollowUp = async () => {
    if (!followUpResult) return;
    try {
      await navigator.clipboard.writeText(
        `Subject: ${followUpResult.subject}\n\n${followUpResult.body}`
      );
      setCopiedFollowUp(true);
      setTimeout(() => setCopiedFollowUp(false), 2000);
    } catch {
      setCopiedFollowUp(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1
            className="text-3xl font-bold tracking-[-0.015em] text-slate-900 dark:text-slate-50"
            style={{ textWrap: 'balance' }}
          >
            Application tracker
          </h1>
          <p className="text-[15px] text-slate-600 dark:text-slate-400">
            Track where you applied. Roles with no update after {GHOSTED_AFTER_DAYS} days are flagged automatically so you can follow up.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add application
        </button>
      </div>

      {/* Summary metrics row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total applications
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {summary.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Replies
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-sky-700 dark:text-sky-400">
            {summary.replies}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Interviews
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {summary.interviews}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Ghosted
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
            {summary.ghosted}
          </p>
        </div>
      </div>

      {/* Ghosted follow-up banner */}
      {summary.ghosted > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/80 dark:bg-amber-950/40">
          <div className="flex items-start gap-3">
            <Bell
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                Follow up now
              </p>
              <p className="text-sm text-amber-900 dark:text-amber-300">
                {summary.ghosted} application{summary.ghosted === 1 ? ' has' : 's have'} had no update for {GHOSTED_AFTER_DAYS}+ days and {summary.ghosted === 1 ? 'is' : 'are'} marked Probably ghosted.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter('Probably ghosted')}
            className="min-h-[40px] shrink-0 rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-100 whitespace-nowrap dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-950"
          >
            Show probably ghosted
          </button>
        </div>
      )}

      {/* Add / Edit inline form panel */}
      {showForm && (
        <form
          onSubmit={handleSubmitForm}
          aria-label={editingId ? 'Edit job application' : 'Add job application'}
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingId ? 'Edit application' : 'New application'}
            </h2>
            <button
              type="button"
              onClick={handleCloseForm}
              aria-label="Close application form"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tracker-company"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Company *
              </label>
              <input
                id="tracker-company"
                type="text"
                maxLength={150}
                value={form.company}
                onChange={(e) => setForm((prev) => ({ ...prev, company: e.target.value }))}
                placeholder="e.g. Razorpay"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="tracker-role"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Role *
              </label>
              <input
                id="tracker-role"
                type="text"
                maxLength={150}
                value={form.role}
                onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
                placeholder="e.g. Backend Engineer"
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="tracker-date"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Date applied *
              </label>
              <input
                id="tracker-date"
                type="date"
                value={form.dateApplied}
                onChange={(e) => setForm((prev) => ({ ...prev, dateApplied: e.target.value }))}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="tracker-status"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Status
              </label>
              <select
                id="tracker-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    status: e.target.value as ApplicationStatus,
                  }))
                }
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="tracker-link"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Job link <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="tracker-link"
                type="text"
                maxLength={500}
                value={form.jobLink}
                onChange={(e) => setForm((prev) => ({ ...prev, jobLink: e.target.value }))}
                placeholder="https://careers.company.com/..."
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="tracker-notes"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Notes <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="tracker-notes"
                rows={2}
                maxLength={500}
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Referral name, portal used, interview reminders..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-teal-500 dark:focus:bg-slate-950"
              />
            </div>
          </div>

          {formError && (
            <p
              role="alert"
              className="mt-3 flex items-center gap-1.5 text-sm font-medium text-red-700 dark:text-red-400"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {formError}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="min-h-[42px] rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {editingId ? 'Save changes' : 'Save application'}
            </button>
            <button
              type="button"
              onClick={handleCloseForm}
              className="min-h-[42px] rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search & Status filter toolbar */}
      {applications.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search applications"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, role, or notes"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="tracker-filter" className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Filter by status
            </label>
            <select
              id="tracker-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as TrackerStatusFilter)}
              className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-teal-500"
            >
              <option value="All">All ({applications.length})</option>
              <option value="Probably ghosted">Probably ghosted ({summary.ghosted})</option>
              {APPLICATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Empty state */}
      {applications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <Briefcase
            className="mx-auto h-9 w-9 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
            No applications tracked yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Save every job you apply for so TrustHire can remind you when a company goes quiet for more than 14 days.
          </p>
          <button
            type="button"
            onClick={openAddForm}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add your first application
          </button>
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No applications match your current search or filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('All');
            }}
            className="mt-3 text-sm font-medium text-teal-700 underline underline-offset-2 hover:text-teal-800 dark:text-teal-400"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredApps.map((app) => {
            const ghosted = isProbablyGhosted(app);
            const safeLink = sanitizeUrl(app.jobLink);
            const elapsed = daysSince(app.lastUpdated || app.dateApplied);

            return (
              <article
                key={app.id}
                className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                        {app.role}
                      </h2>
                      <span
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
                          app.status,
                          ghosted
                        )}`}
                      >
                        {ghosted ? 'Probably ghosted' : app.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {app.company}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Applied{' '}
                        <span className="font-mono text-xs tabular-nums">
                          {formatDisplayDate(app.dateApplied)}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-xs tabular-nums">
                        {elapsed === 0 ? 'Today' : `${elapsed}d since update`}
                      </span>
                      {safeLink && (
                        <>
                          <span aria-hidden="true">·</span>
                          <a
                            href={safeLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                          >
                            Job link
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </>
                      )}
                    </div>

                    {app.notes && (
                      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {app.notes}
                      </p>
                    )}
                  </div>

                  {/* Row controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Change status for ${app.company} ${app.role}`}
                      value={app.status}
                      onChange={(e) =>
                        handleQuickStatusChange(app, e.target.value as ApplicationStatus)
                      }
                      className="min-h-[38px] rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {APPLICATION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleGenerateFollowUp(app)}
                      aria-label={`Generate follow-up message for ${app.company} ${app.role}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 whitespace-nowrap dark:border-teal-900 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-950"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      Generate follow-up message
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditForm(app)}
                      aria-label={`Edit ${app.company} ${app.role}`}
                      className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(app)}
                      aria-label={`Delete ${app.company} ${app.role}`}
                      className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-400 dark:hover:border-red-900 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Follow-up message dialog */}
      {followUpApp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="followup-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="followup-dialog-title"
                  className="text-lg font-semibold text-slate-900 dark:text-slate-50"
                >
                  Follow-up email draft
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {followUpApp.role} · {followUpApp.company}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFollowUpApp(null)}
                aria-label="Close follow-up dialog"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5">
              {followUpLoading && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Loader2
                    className="h-6 w-6 animate-spin text-teal-700 dark:text-teal-400"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400">
                    Writing a short, polite follow-up note…
                  </p>
                </div>
              )}

              {followUpError && !followUpLoading && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                  <p>{followUpError}</p>
                  <button
                    type="button"
                    onClick={() => handleGenerateFollowUp(followUpApp)}
                    className="mt-3 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 dark:border-red-800 dark:bg-slate-900 dark:text-red-300"
                  >
                    Try again
                  </button>
                </div>
              )}

              {followUpResult && !followUpLoading && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Subject
                    </p>
                    <p className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
                      {followUpResult.subject}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Message
                    </p>
                    <div className="mt-1 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                      {followUpResult.body}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setFollowUpApp(null)}
                      className="min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyFollowUp}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                    >
                      {copiedFollowUp ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                      {copiedFollowUp ? 'Copied email' : 'Copy email'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
