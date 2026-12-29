import type { GhostInput, RuleFinding } from '../types';

/**
 * Parses a yyyy-mm-dd string into days elapsed relative to referenceDate.
 */
export function getDaysSinceDate(dateStr: string, referenceDate: Date = new Date()): number | null {
  if (!dateStr.trim()) return null;
  const parsed = new Date(`${dateStr.trim()}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const refStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = refStart.getTime() - parsed.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Checks whether a salary range string appears extremely wide (e.g., 3 - 25 LPA).
 */
export function isSalaryRangeExtremelyWide(salaryRange: string): boolean {
  const cleaned = salaryRange.trim().toLowerCase().replace(/,/g, '');
  if (!cleaned) return false;

  const matches = cleaned.match(/\d+(?:\.\d+)?/g);
  if (!matches || matches.length < 2) return false;

  const low = Number(matches[0]);
  const high = Number(matches[1]);
  if (!Number.isFinite(low) || !Number.isFinite(high) || low <= 0 || high <= low) return false;

  // Treat a >= 2.2x spread (e.g., 4–10 LPA or ₹20k–₹60k) as unusually wide
  return high / low >= 2.2;
}

/**
 * Runs rule-based ghost job checks on a job posting.
 * Pure function with zero browser or API dependencies.
 */
export function runGhostRuleChecks(
  input: GhostInput,
  referenceDate: Date = new Date()
): RuleFinding[] {
  const text = input.jobText.trim();
  const lower = text.toLowerCase();
  const findings: RuleFinding[] = [];

  // 1. Posted very long ago
  const daysOld = getDaysSinceDate(input.datePosted, referenceDate);
  if (daysOld !== null && daysOld >= 60) {
    findings.push({
      id: 'posted-long-ago',
      flag: `Posted about ${daysOld} days ago`,
      why: 'Roles open for 60+ days are more likely to be stale, paused, or kept live to gather resumes.',
      severity: 'high',
    });
  } else if (daysOld !== null && daysOld >= 30) {
    findings.push({
      id: 'posted-over-month',
      flag: `Posted about ${daysOld} days ago`,
      why: 'Listings older than 30 days may already have shortlisted candidates or moved slowly.',
      severity: 'medium',
    });
  }

  // 2. Reposted repeatedly
  const repostNum = Number.parseInt(input.repostCount.trim(), 10);
  if (Number.isFinite(repostNum) && repostNum >= 3) {
    findings.push({
      id: 'reposted-often',
      flag: `Seen reposted ${repostNum} times`,
      why: 'Repeatedly reposted listings can indicate evergreen resume collection or difficulty closing the role.',
      severity: 'high',
    });
  } else if (Number.isFinite(repostNum) && repostNum === 2) {
    findings.push({
      id: 'reposted-twice',
      flag: 'Seen reposted twice',
      why: 'A role reposted more than once can mean the first batch fell through or hiring is not urgent.',
      severity: 'medium',
    });
  }

  // 3. "Always hiring" or "pipeline" wording
  const evergreenPattern =
    /\b(always\s+hiring|always\s+looking|talent\s+pipeline|build(?:ing)?\s+a\s+pipeline|evergreen\s+(?:role|requisition|opening)|future\s+openings?|future\s+opportunities|expression\s+of\s+interest|general\s+application|ongoing\s+recruitment|keep\s+your\s+resume\s+on\s+file|hiring\s+throughout\s+the\s+year|open\s+pool)\b/i;
  if (evergreenPattern.test(lower)) {
    findings.push({
      id: 'pipeline-wording',
      flag: 'Uses "pipeline" or "always hiring" wording',
      why: 'These listings are often meant to collect candidate profiles for future needs rather than fill an immediate seat.',
      severity: 'high',
    });
  }

  // 4. Extremely wide or missing salary range
  const salaryInput = input.salaryRange.trim();
  const hasSalaryInText = /(?:₹|rs\.?|inr|\blpa\b|\bctc\b|\blakhs?\b|\bper\s+month\b)/i.test(text);
  if (salaryInput && isSalaryRangeExtremelyWide(salaryInput)) {
    findings.push({
      id: 'wide-salary-range',
      flag: `Salary range is unusually wide (${salaryInput})`,
      why: 'Very broad pay bands suggest the team has not finalized the role level or budget yet.',
      severity: 'medium',
    });
  } else if (!salaryInput && !hasSalaryInText) {
    findings.push({
      id: 'missing-salary',
      flag: 'No salary or CTC range mentioned',
      why: 'While common in India, missing compensation alongside vague duties makes it harder to tell if the budget is approved.',
      severity: 'low',
    });
  }

  // 5. Vague description with no real responsibilities
  const concreteDutyPattern =
    /\b(build|design|develop|maintain|manage|lead|analyze|analyse|audit|write|deploy|test|collaborate|own|prepare|reconcile|resolve|coordinate|report\s+to|deliver|optimize|automate|implement|research|draft|evaluate|present|improve|partner|drive|ship|support|conduct|review|track|execute|create|plan)\b/i;
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const concreteMatches = text.match(new RegExp(concreteDutyPattern.source, 'gi')) ?? [];
  if (wordCount >= 25 && (wordCount < 65 || concreteMatches.length <= 2)) {
    findings.push({
      id: 'vague-responsibilities',
      flag: 'Vague description with few specific duties',
      why: 'Active hiring teams usually list clear day-to-day deliverables, tools, or the team you will join.',
      severity: 'medium',
    });
  }

  // 6. Generic requirements / boilerplate
  const genericPhrases = [
    /\brockstar\b|\bninja\b|\bguru\b|\bdynamic\s+individual\b/i,
    /\bself[\s-]*starter\b/i,
    /\bfast[\s-]*paced\s+environment\b/i,
    /\bwear\s+many\s+hats\b/i,
    /\bteam\s+player\b/i,
    /\bstrong\s+communication\s+skills\b/i,
    /\bother\s+duties\s+as\s+assigned\b/i,
    /\bdetail[\s-]*oriented\b/i,
    /\bpassionate\s+about\s+excellence\b/i,
  ];
  const genericHits = genericPhrases.filter((p) => p.test(lower)).length;
  if (genericHits >= 3) {
    findings.push({
      id: 'generic-requirements',
      flag: 'Heavy reliance on generic buzzwords',
      why: 'Listings built mostly from generic phrases instead of specific skills are frequently recycled templates.',
      severity: 'medium',
    });
  }

  return findings;
}
