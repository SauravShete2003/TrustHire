import type {
  DocumentAnalysisResult,
  FollowUpMessage,
  GeminiGhostResponse,
  GeminiScamResponse,
  GhostInput,
  JobApplication,
  RuleFinding,
  ScamInput,
} from '../types';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      'Unable to reach the analysis service. Check your internet connection and try again.'
    );
  }

  let raw: string;
  try {
    raw = await response.text();
  } catch {
    throw new Error('Unable to read the analysis service response. Please try again.');
  }

  let data: unknown = null;
  if (raw.trim()) {
    try {
      data = JSON.parse(raw);
    } catch {
      if (response.ok) {
        throw new Error('The analysis service returned an unexpected response. Please try again.');
      }
    }
  }

  if (!response.ok) {
    const record = (data ?? {}) as Record<string, unknown>;
    const serverMessage =
      typeof record.error === 'string' && record.error.trim()
        ? record.error.trim()
        : 'Analysis failed. Please wait a moment and try again.';
    throw new Error(serverMessage);
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('The analysis service returned an unexpected response. Please try again.');
  }

  return data as T;
}

export async function analyzeScamWithAi(
  input: ScamInput,
  ruleFindings: RuleFinding[]
): Promise<GeminiScamResponse> {
  return postJson<GeminiScamResponse>('/api/analyze-scam', {
    jobText: input.jobText,
    companyName: input.companyName,
    recruiterEmail: input.recruiterEmail,
    jobLink: input.jobLink,
    ruleFindings,
  });
}

export async function analyzeGhostWithAi(
  input: GhostInput,
  ruleFindings: RuleFinding[]
): Promise<GeminiGhostResponse> {
  return postJson<GeminiGhostResponse>('/api/analyze-ghost', {
    jobText: input.jobText,
    datePosted: input.datePosted,
    repostCount: input.repostCount,
    salaryRange: input.salaryRange,
    ruleFindings,
  });
}

export async function generateFollowUpEmail(
  app: JobApplication,
  daysElapsed: number
): Promise<FollowUpMessage> {
  return postJson<FollowUpMessage>('/api/generate-followup', {
    company: app.company,
    role: app.role,
    dateApplied: app.dateApplied,
    status: app.status,
    daysElapsed,
    notes: app.notes,
  });
}

export async function analyzeDocumentWithAi(payload: {
  fileName: string;
  mimeType: string;
  dataBase64: string;
  question: string;
}): Promise<DocumentAnalysisResult> {
  return postJson<DocumentAnalysisResult>('/api/analyze-document', payload);
}

