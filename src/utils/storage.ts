import type { JobApplication, ReportedJob, ScamReport } from '../types';

const KEYS = {
  history: 'trusthire_scan_history_v1',
  reported: 'trusthire_reported_jobs_v1',
  applications: 'trusthire_applications_v1',
  theme: 'trusthire_theme_v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadHistory(): ScamReport[] {
  const data = readJson<unknown>(KEYS.history, []);
  return Array.isArray(data) ? (data as ScamReport[]) : [];
}

export function saveHistory(items: ScamReport[]): boolean {
  return writeJson(KEYS.history, items.slice(0, 100));
}

export function clearHistoryStorage(): void {
  try {
    window.localStorage.removeItem(KEYS.history);
  } catch {
    // Ignore storage removal errors
  }
}

export function loadReportedJobs(): ReportedJob[] {
  const data = readJson<unknown>(KEYS.reported, []);
  return Array.isArray(data) ? (data as ReportedJob[]) : [];
}

export function saveReportedJobs(items: ReportedJob[]): boolean {
  return writeJson(KEYS.reported, items.slice(0, 100));
}

export function loadApplications(): JobApplication[] {
  const data = readJson<unknown>(KEYS.applications, []);
  return Array.isArray(data) ? (data as JobApplication[]) : [];
}

export function saveApplications(items: JobApplication[]): boolean {
  return writeJson(KEYS.applications, items);
}

export type ThemeMode = 'light' | 'dark';

export function loadTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(KEYS.theme);
    if (stored === 'dark' || stored === 'light') return stored;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Default to light
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore storage write errors
  }
}

/**
 * Generates a compact unique ID locally without external libraries.
 */
export function createLocalId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}
