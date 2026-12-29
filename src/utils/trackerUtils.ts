import { GHOSTED_AFTER_DAYS } from '../types';
import type { ApplicationStatus, JobApplication } from '../types';

/**
 * Validates user-supplied URLs so only http/https links are rendered as hrefs.
 */
export function sanitizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Calculates days elapsed since a yyyy-mm-dd date string.
 */
export function daysSince(dateStr: string, now: Date = new Date()): number {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return 0;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = today.getTime() - parsed.getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

/**
 * Determines whether an application should be automatically marked "Probably ghosted".
 * Triggers when no update has occurred for 14+ days and the status is still Applied or No response.
 */
export function isProbablyGhosted(app: JobApplication, now: Date = new Date()): boolean {
  if (app.status !== 'Applied' && app.status !== 'No response') {
    return false;
  }
  const referenceDate = app.lastUpdated || app.dateApplied;
  return daysSince(referenceDate, now) >= GHOSTED_AFTER_DAYS;
}

export interface TrackerSummary {
  total: number;
  replies: number;
  interviews: number;
  ghosted: number;
}

/**
 * Computes summary counts displayed above the application tracker.
 */
export function computeTrackerSummary(
  apps: JobApplication[],
  now: Date = new Date()
): TrackerSummary {
  let replies = 0;
  let interviews = 0;
  let ghosted = 0;

  for (const app of apps) {
    if (app.status === 'Replied' || app.status === 'Interview' || app.status === 'Offer') {
      replies += 1;
    }
    if (app.status === 'Interview' || app.status === 'Offer') {
      interviews += 1;
    }
    if (isProbablyGhosted(app, now)) {
      ghosted += 1;
    }
  }

  return {
    total: apps.length,
    replies,
    interviews,
    ghosted,
  };
}

export type TrackerStatusFilter = 'All' | 'Probably ghosted' | ApplicationStatus;

/**
 * Filters applications by search query and status filter.
 */
export function filterApplications(
  apps: JobApplication[],
  query: string,
  statusFilter: TrackerStatusFilter,
  now: Date = new Date()
): JobApplication[] {
  const q = query.trim().toLowerCase();
  return apps
    .filter((app) => {
      if (statusFilter === 'Probably ghosted') {
        if (!isProbablyGhosted(app, now)) return false;
      } else if (statusFilter !== 'All' && app.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        app.company.toLowerCase().includes(q) ||
        app.role.toLowerCase().includes(q) ||
        app.notes.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => (b.dateApplied || '').localeCompare(a.dateApplied || ''));
}

/**
 * Formats an ISO or yyyy-mm-dd date cleanly for display.
 */
export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '—';
  const normalized = dateStr.length === 10 ? `${dateStr}T00:00:00` : dateStr;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Returns today's date as yyyy-mm-dd in local time.
 */
export function getTodayIsoDate(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
