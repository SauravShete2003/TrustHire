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

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    if (!response.ok) {
      throw new Error('The analysis service returned an unexpected response. Please try again.');
    }
  }

  if (!response.ok) {
    const serverMessage =
      typeof data.error === 'string' && data.error.trim()
        ? data.error.trim()
        : 'Analysis failed. Please wait a moment and try again.';
    throw new Error(serverMessage);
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

