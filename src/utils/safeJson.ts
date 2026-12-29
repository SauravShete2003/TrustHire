import type {
  DocumentAnalysisResult,
  DocumentRiskLevel,
  DocumentStructuredField,
  FollowUpMessage,
  GeminiGhostResponse,
  GeminiScamResponse,
  GhostLikelihood,
  Verdict,
} from '../types';

const VALID_VERDICTS: Verdict[] = ['Likely Safe', 'Suspicious', 'High Risk'];
const VALID_GHOST_LEVELS: GhostLikelihood[] = ['Low', 'Medium', 'High'];
const VALID_DOC_RISKS: DocumentRiskLevel[] = ['Low Risk', 'Needs Review', 'High Risk'];

/**
 * Safely extracts and parses a JSON object from raw model output,
 * stripping optional markdown code fences or surrounding text.
 */
export function extractJsonObject(raw: string): Record<string, unknown> {
  if (!raw || typeof raw !== 'string') {
    throw new Error('The AI response was empty. Please try again.');
  }

  let cleaned = raw.trim();

  // Strip ```json ... ``` or ``` ... ``` fences
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  // Try direct parse first
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fall through to brace extraction
  }

  // Extract outermost JSON object
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const slice = cleaned.slice(firstBrace, lastBrace + 1);
    const parsed = JSON.parse(slice);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  }

  throw new Error('Could not read a valid JSON result from the analysis service.');
}

function asStringArray(value: unknown, maxItems = 12): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, maxItems);
}

/**
 * Validates and normalizes the scam check JSON response.
 */
export function parseScamResponse(raw: string): GeminiScamResponse {
  const obj = extractJsonObject(raw);

  const rawScore = Number(obj.riskScore);
  const riskScore = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore)))
    : 50;

  let verdict: Verdict = 'Suspicious';
  if (typeof obj.verdict === 'string' && VALID_VERDICTS.includes(obj.verdict as Verdict)) {
    verdict = obj.verdict as Verdict;
  } else if (riskScore >= 65) {
    verdict = 'High Risk';
  } else if (riskScore <= 30) {
    verdict = 'Likely Safe';
  }

  const redFlags: { flag: string; why: string }[] = [];
  if (Array.isArray(obj.redFlags)) {
    for (const item of obj.redFlags.slice(0, 12)) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const flag = typeof rec.flag === 'string' ? rec.flag.trim() : '';
        const why = typeof rec.why === 'string' ? rec.why.trim() : '';
        if (flag && why) {
          redFlags.push({ flag, why });
        }
      }
    }
  }

  return {
    riskScore,
    verdict,
    redFlags,
    greenFlags: asStringArray(obj.greenFlags, 10),
    whatToDoNext: asStringArray(obj.whatToDoNext, 8),
    confidenceNote:
      typeof obj.confidenceNote === 'string' && obj.confidenceNote.trim()
        ? obj.confidenceNote.trim()
        : 'Based on the text provided; verify independently on the official company careers page.',
  };
}

/**
 * Validates and normalizes the ghost job detector JSON response.
 */
export function parseGhostResponse(raw: string): GeminiGhostResponse {
  const obj = extractJsonObject(raw);

  let ghostLikelihood: GhostLikelihood = 'Medium';
  if (
    typeof obj.ghostLikelihood === 'string' &&
    VALID_GHOST_LEVELS.includes(obj.ghostLikelihood as GhostLikelihood)
  ) {
    ghostLikelihood = obj.ghostLikelihood as GhostLikelihood;
  }

  const reasons = asStringArray(obj.reasons, 10);
  const suggestion =
    typeof obj.suggestion === 'string' && obj.suggestion.trim()
      ? obj.suggestion.trim()
      : 'Consider reaching out politely to verify if the role is actively interviewing before spending significant time.';

  return {
    ghostLikelihood,
    reasons,
    suggestion,
  };
}

/**
 * Validates and normalizes the generated follow-up email JSON response.
 */
export function parseFollowUpResponse(raw: string): FollowUpMessage {
  const obj = extractJsonObject(raw);
  const subject =
    typeof obj.subject === 'string' && obj.subject.trim()
      ? obj.subject.trim()
      : 'Following up on my job application';
  const body = typeof obj.body === 'string' ? obj.body.trim() : '';
  if (!body) {
    throw new Error('The generated follow-up message was empty. Please try again.');
  }
  return { subject, body };
}

/**
 * Validates and normalizes the document analysis JSON response.
 */
export function parseDocumentResponse(raw: string): DocumentAnalysisResult {
  const obj = extractJsonObject(raw);

  const summary =
    typeof obj.summary === 'string' && obj.summary.trim()
      ? obj.summary.trim()
      : 'Reviewed the uploaded document.';

  let riskLevel: DocumentRiskLevel = 'Needs Review';
  if (
    typeof obj.riskLevel === 'string' &&
    VALID_DOC_RISKS.includes(obj.riskLevel as DocumentRiskLevel)
  ) {
    riskLevel = obj.riskLevel as DocumentRiskLevel;
  }

  const structuredData: DocumentStructuredField[] = [];
  if (Array.isArray(obj.structuredData)) {
    for (const item of obj.structuredData.slice(0, 20)) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const label = typeof rec.label === 'string' ? rec.label.trim() : '';
        const value = typeof rec.value === 'string' ? rec.value.trim() : '';
        if (label && value) {
          structuredData.push({ label, value });
        }
      }
    }
  }

  const redFlags: { flag: string; why: string }[] = [];
  if (Array.isArray(obj.redFlags)) {
    for (const item of obj.redFlags.slice(0, 12)) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const flag = typeof rec.flag === 'string' ? rec.flag.trim() : '';
        const why = typeof rec.why === 'string' ? rec.why.trim() : '';
        if (flag && why) {
          redFlags.push({ flag, why });
        }
      }
    }
  }

  return {
    summary,
    riskLevel,
    keyPoints: asStringArray(obj.keyPoints, 12),
    structuredData,
    redFlags,
    answer: typeof obj.answer === 'string' ? obj.answer.trim() : '',
  };
}

