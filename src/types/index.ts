/**
 * Shared TypeScript types and constants for TrustHire.
 */

export type TabId = 'scam' | 'ghost' | 'docs' | 'tracker' | 'learn' | 'history';

export type Verdict = 'Likely Safe' | 'Suspicious' | 'High Risk';

export type GhostLikelihood = 'Low' | 'Medium' | 'High';

export type RuleSeverity = 'low' | 'medium' | 'high';

export type ApplicationStatus =
  | 'Applied'
  | 'Replied'
  | 'Interview'
  | 'Offer'
  | 'Rejected'
  | 'No response';

export interface RuleFinding {
  id: string;
  flag: string;
  why: string;
  severity: RuleSeverity;
}

export interface RedFlagItem {
  flag: string;
  why: string;
  source: 'rule' | 'ai';
  severity?: RuleSeverity;
}

export interface ScamInput {
  jobText: string;
  companyName: string;
  recruiterEmail: string;
  jobLink: string;
}

export interface GeminiScamResponse {
  riskScore: number;
  verdict: Verdict;
  redFlags: { flag: string; why: string }[];
  greenFlags: string[];
  whatToDoNext: string[];
  confidenceNote: string;
}

export interface ScamReport {
  id: string;
  createdAt: string;
  companyName: string;
  recruiterEmail: string;
  jobLink: string;
  jobText: string;
  riskScore: number;
  verdict: Verdict;
  ruleFindings: RuleFinding[];
  aiFlags: { flag: string; why: string }[];
  greenFlags: string[];
  whatToDoNext: string[];
  confidenceNote: string;
}

export interface ReportedJob {
  id: string;
  reportedAt: string;
  companyName: string;
  recruiterEmail: string;
  jobLink: string;
  jobText: string;
  riskScore: number;
  verdict: Verdict;
  topReason: string;
}

export interface GhostInput {
  jobText: string;
  datePosted: string;
  repostCount: string;
  salaryRange: string;
}

export interface GeminiGhostResponse {
  ghostLikelihood: GhostLikelihood;
  reasons: string[];
  suggestion: string;
}

export interface GhostReport {
  id: string;
  createdAt: string;
  datePosted: string;
  repostCount: string;
  salaryRange: string;
  ruleFindings: RuleFinding[];
  ghostLikelihood: GhostLikelihood;
  reasons: string[];
  suggestion: string;
}

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  jobLink: string;
  dateApplied: string;
  lastUpdated: string;
  status: ApplicationStatus;
  notes: string;
}

export interface FollowUpMessage {
  subject: string;
  body: string;
}

export interface SampleJobPost {
  id: string;
  label: string;
  category: 'scam' | 'genuine';
  companyName: string;
  recruiterEmail: string;
  jobLink: string;
  jobText: string;
  datePosted?: string;
  repostCount?: string;
  salaryRange?: string;
}

export const MAX_JOB_TEXT_LENGTH = 8000;
export const LONG_TEXT_WARNING_THRESHOLD = 4500;
export const GHOSTED_AFTER_DAYS = 14;

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Applied',
  'Replied',
  'Interview',
  'Offer',
  'Rejected',
  'No response',
];

export const SCAM_DISCLAIMER =
  'This tool estimates risk. It cannot prove a job is real or fake. Verify the company on its official website and never pay money to get a job.';

export type DocumentRiskLevel = 'Low Risk' | 'Needs Review' | 'High Risk';

export interface DocumentStructuredField {
  label: string;
  value: string;
}

export interface DocumentAnalysisResult {
  summary: string;
  riskLevel: DocumentRiskLevel;
  keyPoints: string[];
  structuredData: DocumentStructuredField[];
  redFlags: { flag: string; why: string }[];
  answer: string;
}

export interface DocumentMimeSpec {
  ext: string;
  label: string;
  mimeType: string;
}

export const SUPPORTED_DOCUMENT_TYPES: DocumentMimeSpec[] = [
  { ext: '.pdf', label: 'PDF', mimeType: 'application/pdf' },
  {
    ext: '.docx',
    label: 'Word',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
  {
    ext: '.xlsx',
    label: 'Excel',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  },
  {
    ext: '.pptx',
    label: 'PowerPoint',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  },
];

export const ALLOWED_DOCUMENT_MIMES = new Set(
  SUPPORTED_DOCUMENT_TYPES.map((t) => t.mimeType)
);

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB inline limit

