import type { RuleFinding, ScamInput } from '../types';

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.in',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'rediffmail.com',
  'proton.me',
  'protonmail.com',
  'mail.com',
  'yandex.com',
  'icloud.com',
]);

const WELL_KNOWN_COMPANIES = [
  'tcs',
  'tata consultancy',
  'infosys',
  'wipro',
  'hcl',
  'tech mahindra',
  'cognizant',
  'accenture',
  'capgemini',
  'deloitte',
  'pwc',
  'kpmg',
  'ey',
  'ernst & young',
  'ibm',
  'amazon',
  'flipkart',
  'google',
  'microsoft',
  'meta',
  'apple',
  'oracle',
  'cisco',
  'reliance',
  'jio',
  'hdfc',
  'icici',
  'sbi',
  'axis bank',
  'kotak',
  'paytm',
  'zomato',
  'swiggy',
  'uber',
  'ola',
  'byju',
  'meesho',
  'nykaa',
  'myntra',
  'adani',
  'l&t',
  'larsen',
  'mahindra',
  'airtel',
  'vodafone',
  'genpact',
  'concentrix',
  'teleperformance',
  'indigo',
  'air india',
];

const COMPANY_SUFFIXES = new Set([
  'pvt',
  'ltd',
  'private',
  'limited',
  'inc',
  'llc',
  'llp',
  'corp',
  'corporation',
  'company',
  'co',
  'technologies',
  'technology',
  'tech',
  'solutions',
  'services',
  'india',
  'group',
  'global',
  'consulting',
  'consultancy',
  'systems',
  'software',
  'enterprises',
  'enterprise',
  'digital',
  'labs',
  'hr',
  'careers',
  'jobs',
  'official',
]);

/**
 * Extracts a domain from an email string if valid.
 */
export function extractEmailDomain(email: string): string | null {
  const cleaned = email.trim().toLowerCase();
  const match = cleaned.match(/^[^\s@]+@([a-z0-9.-]+\.[a-z]{2,})$/);
  return match ? match[1] : null;
}

/**
 * Pulls embedded email addresses out of pasted job text when no optional email is provided.
 */
export function findEmailsInText(text: string): string[] {
  const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
  return Array.from(new Set(matches.map((e) => e.toLowerCase())));
}

/**
 * Builds normalized brand tokens from a company name for domain matching.
 */
function getCompanyTokens(companyName: string): string[] {
  const raw = companyName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !COMPANY_SUFFIXES.has(token));
  return raw;
}

/**
 * Checks whether an email domain reasonably matches the claimed company name.
 */
export function doesDomainMatchCompany(domain: string, companyName: string): boolean {
  const baseDomain = domain.toLowerCase().split('.').slice(0, -1).join('');
  const cleanedDomain = baseDomain.replace(/[^a-z0-9]/g, '');
  const tokens = getCompanyTokens(companyName);

  const rawWords = companyName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 1 &&
        !['pvt', 'ltd', 'private', 'limited', 'inc', 'llc', 'llp', 'india', 'the'].includes(w)
    );

  if (tokens.length === 0 && rawWords.length === 0) return true;

  // Match any significant token or joined name
  const joined = tokens.join('');
  if (joined && (cleanedDomain.includes(joined) || joined.includes(cleanedDomain))) return true;
  if (tokens.some((t) => t.length >= 3 && cleanedDomain.includes(t))) return true;

  // Acronym check across full company name (e.g., "Tata Consultancy Services" -> "tcs")
  if (rawWords.length >= 2) {
    const fullAcronym = rawWords.map((w) => w[0]).join('');
    if (fullAcronym.length >= 2 && cleanedDomain === fullAcronym) return true;
    if (fullAcronym.length >= 3 && cleanedDomain.includes(fullAcronym)) return true;
  }

  return false;
}

/**
 * Detects whether the text mentions a major Indian or global brand.
 */
function mentionsMajorCompany(text: string, companyName: string): boolean {
  const combined = `${companyName} ${text}`.toLowerCase();
  return WELL_KNOWN_COMPANIES.some((brand) => {
    const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(combined);
  });
}

/**
 * Runs all 9 rule-based scam checks on a job post.
 * Pure function with zero browser or API dependencies.
 */
export function runScamRuleChecks(input: ScamInput): RuleFinding[] {
  const text = input.jobText.trim();
  const lower = text.toLowerCase();
  const findings: RuleFinding[] = [];

  // 1. Asks for money (registration, training, security deposit, kit/laptop, refundable amount)
  const moneyPattern =
    /\b(registration\s+fee|training\s+fee|security\s+deposit|refundable\s+(?:amount|deposit|fee)|processing\s+fee|interview\s+fee|document\s+verification\s+fee|id\s+card\s+fee|uniform\s+fee|laptop\s+(?:fee|deposit|purchase|charges?)|kit\s+(?:fee|charges?|purchase)|joining\s+fee|pay\s+(?:rs\.?|inr|₹)?\s*\d+|send\s+(?:rs\.?|inr|₹)?\s*\d+|upi\s+(?:payment|transfer|id)|advance\s+payment|gate\s+pass\s+fee|seat\s+booking\s+fee)\b/i;
  if (moneyPattern.test(lower)) {
    findings.push({
      id: 'asks-for-money',
      flag: 'Asks for money or a fee',
      why: 'Legitimate employers never ask candidates to pay registration, training, laptop, kit, or refundable security fees.',
      severity: 'high',
    });
  }

  // 2. Recruiter email from free providers while claiming to be a big company
  const explicitDomain = extractEmailDomain(input.recruiterEmail);
  const candidateEmails = explicitDomain
    ? [input.recruiterEmail.trim().toLowerCase()]
    : findEmailsInText(text);
  const candidateDomains = candidateEmails
    .map((e) => extractEmailDomain(e))
    .filter((d): d is string => Boolean(d));

  const freeDomainFound = candidateDomains.find((d) => FREE_EMAIL_DOMAINS.has(d));
  const claimedBigBrand = mentionsMajorCompany(text, input.companyName);

  if (freeDomainFound && claimedBigBrand) {
    findings.push({
      id: 'free-email-big-company',
      flag: `Uses free email (${freeDomainFound}) for a well-known company`,
      why: 'Major employers send offers and interview invites from their official company domain, not Gmail, Yahoo, or Outlook.',
      severity: 'high',
    });
  } else if (freeDomainFound && input.companyName.trim().length > 0) {
    findings.push({
      id: 'free-email-provider',
      flag: `Recruiter uses a free email provider (${freeDomainFound})`,
      why: 'Established companies normally use a verified work domain. Confirm the recruiter independently before sharing documents.',
      severity: 'medium',
    });
  }

  // 3. Contact only via WhatsApp or Telegram
  const messagingPattern = /\b(whatsapp|telegram|wa\.me|t\.me)\b/i;
  const officialEmailPresent = candidateDomains.some((d) => !FREE_EMAIL_DOMAINS.has(d));
  const onlyMessagingPattern =
    /(?:(?:only|strictly|contact|message|dm|ping|send\s+(?:resume|cv|details)|apply|join|reach\s+us)\s+(?:via|on|through|at)?\s*(?:whatsapp|telegram|wa\.me|t\.me)|(?:whatsapp|telegram)\s+only)/i;
  if (
    messagingPattern.test(lower) &&
    (onlyMessagingPattern.test(lower) || (!officialEmailPresent && !input.jobLink.trim()))
  ) {
    findings.push({
      id: 'whatsapp-telegram-only',
      flag: 'Contact directed via WhatsApp or Telegram',
      why: 'Scammers move conversations to WhatsApp or Telegram to avoid email trails and impersonate HR staff easily.',
      severity: 'high',
    });
  }

  // 4. Offer given without interview or "selected instantly"
  const noInterviewPattern =
    /\b(no\s+interview|without\s+(?:any\s+)?interview|direct\s+(?:joining|selection|offer)|selected\s+instantly|instant\s+(?:selection|offer|joining)|guaranteed\s+(?:job|selection|placement)|100%\s+(?:selection|placement|job\s+guarantee)|shortlisted\s+without\s+applying|direct\s+appointment\s+letter)\b/i;
  if (noInterviewPattern.test(lower)) {
    findings.push({
      id: 'no-interview-offer',
      flag: 'Offer promised without a real interview',
      why: 'Genuine hiring processes assess your skills before issuing an offer letter. Instant selection is a strong scam signal.',
      severity: 'high',
    });
  }

  // 5. Unrealistic salary for fresher or easy work
  const easyWorkPattern =
    /\b(typing|data\s+entry|copy\s*[&-]\s*paste|like\s+and\s+(?:review|subscribe|share)|google\s+reviews?|youtube\s+like|part[\s-]*time\s+mobile|simple\s+task|no\s+experience\s+needed|any\s+graduate|10th\s+pass|12th\s+pass|fresher|freshers|work\s+from\s+home.*?\d+\s*(?:hours?|hrs?))\b/i;
  const highMonthlyPay = lower.match(
    /(?:₹|rs\.?|inr)\s*([0-9,]+)\s*(?:per\s*day|\/day|daily|per\s*week|\/week|weekly|per\s*month|\/month|pm|monthly)/i
  );
  const dailyLargeAmount = lower.match(/(?:earn|get|salary|income|payout)[^\n.]{0,30}(?:₹|rs\.?|inr)\s*([0-9,]{4,6})/i);
  const lpaMatch = lower.match(/\b(\d{1,2}(?:\.\d+)?)\s*lpa\b/i);

  let unrealisticPay = false;
  if (easyWorkPattern.test(lower)) {
    if (highMonthlyPay) {
      const numeric = Number(highMonthlyPay[1].replace(/,/g, ''));
      const unit = highMonthlyPay[0].toLowerCase();
      if (
        (unit.includes('day') && numeric >= 2500) ||
        (unit.includes('week') && numeric >= 15000) ||
        ((unit.includes('month') || unit.includes('pm')) && numeric >= 45000)
      ) {
        unrealisticPay = true;
      }
    } else if (dailyLargeAmount) {
      const numeric = Number(dailyLargeAmount[1].replace(/,/g, ''));
      if (numeric >= 3000) {
        unrealisticPay = true;
      }
    } else if (lpaMatch && Number(lpaMatch[1]) >= 8) {
      unrealisticPay = true;
    } else if (/\b(earn\s+lakhs?|double\s+your\s+income|unlimited\s+earning)\b/i.test(lower)) {
      unrealisticPay = true;
    }
  }

  if (unrealisticPay) {
    findings.push({
      id: 'unrealistic-salary',
      flag: 'Unusually high pay for simple or fresher work',
      why: 'Promising high daily or monthly payouts for typing, data entry, reviews, or zero-experience tasks is a common bait tactic.',
      severity: 'high',
    });
  }

  // 6. Urgency or pressure
  const urgencyPattern =
    /\b(limited\s+seats?|only\s+\d+\s+(?:seats?|slots?|openings?)\s+left|pay\s+today|reply\s+within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?)|offer\s+expires?\s+(?:today|tonight|soon|in\s+\d+)|last\s+chance|urgent\s+joining\s+today|act\s+fast|hurry\s+up|immediate\s+payment|confirm\s+within\s+\d+\s*(?:hours?|hrs?))\b/i;
  if (urgencyPattern.test(lower)) {
    findings.push({
      id: 'urgency-pressure',
      flag: 'High-pressure urgency wording',
      why: 'Pressuring you to reply within hours or pay today leaves no time to verify the company or consult someone you trust.',
      severity: 'medium',
    });
  }

  // 7. Request for sensitive documents too early
  const sensitiveDocsPattern =
    /\b(aadhaar|aadhar|pan\s+card|bank\s+(?:account\s+)?details?|account\s+number|ifsc|otp|debit\s+card|credit\s+card|cvv|passbook|cancelled\s+cheque|net\s+banking|upi\s+pin|passport\s+scan)\b/i;
  if (sensitiveDocsPattern.test(lower)) {
    findings.push({
      id: 'sensitive-documents',
      flag: 'Requests sensitive ID or banking details early',
      why: 'Never share Aadhaar, PAN, bank details, cancelled cheques, or OTPs before passing interviews and verifying an official offer.',
      severity: 'high',
    });
  }

  // 8. Spelling and grammar issues typical of scams
  const scamTypoPatterns = [
    /\bkindly\s+(?:revert|do\s+the\s+needful|share\s+ur|pay\s+ur|msg\s+me)\b/i,
    /\bcongratulation\b(?!s)/i,
    /\bur\s+(?:selected|resume|details|payment|offer|job)\b/i,
    /\bplz\b|\bpls\s+(?:pay|send|msg|contact)\b/i,
    /\bvacenc(?:y|ies)\b|\boppertunit(?:y|ies)\b|\bintervieww\b|\bsalery\b|\bregistraton\b|\bverificaton\b|\bofferr\b|\bimmediatly\b|\brequirment\b|\bdocumnt\b/i,
    /!{3,}/,
    /\bdear\s+(?:candidate|job\s+seeker|applicant|sir\/madam)\b.*?(?:selected|congrat)/i,
  ];
  const matchedSignals = scamTypoPatterns.filter((pattern) => pattern.test(text)).length;
  const allCapsWordCount = (text.match(/\b[A-Z]{5,}\b/g) ?? []).filter(
    (w) => !['INDIA', 'ALERT', 'ADMIN', 'EMAIL', 'APPLY', 'METRO', 'PHONE', 'SKILLS', 'REACT', 'NODEJS', 'CLOUD'].includes(w)
  ).length;

  if (matchedSignals >= 2 || (matchedSignals >= 1 && allCapsWordCount >= 4)) {
    findings.push({
      id: 'grammar-issues',
      flag: 'Informal wording, typos, or heavy punctuation',
      why: 'Frequent spelling mistakes, repeated exclamation marks, or shorthand like "ur" and "plz" often appear in scam templates.',
      severity: 'medium',
    });
  }

  // 9. Email domain does not match the company name
  if (
    explicitDomain &&
    input.companyName.trim().length > 0 &&
    !FREE_EMAIL_DOMAINS.has(explicitDomain) &&
    !doesDomainMatchCompany(explicitDomain, input.companyName)
  ) {
    findings.push({
      id: 'domain-mismatch',
      flag: `Email domain (${explicitDomain}) does not match "${input.companyName.trim()}"`,
      why: 'Look-alike or unrelated email domains are frequently used to impersonate legitimate recruiters.',
      severity: 'high',
    });
  }

  // Check if job link uses a URL shortener or suspicious scheme
  const linkTrimmed = input.jobLink.trim().toLowerCase();
  if (linkTrimmed && /(bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|forms\.gle|docs\.google\.com\/forms)/i.test(linkTrimmed)) {
    findings.push({
      id: 'shortened-or-form-link',
      flag: 'Job link uses a URL shortener or public form',
      why: 'Shortened links hide the real destination. Official openings are hosted on the company career site or major job boards.',
      severity: 'medium',
    });
  }

  return findings;
}

/**
 * Computes a baseline numeric risk score from rule-based findings alone.
 */
export function calculateRuleRiskScore(findings: RuleFinding[]): number {
  let score = 0;
  for (const item of findings) {
    if (item.severity === 'high') score += 24;
    else if (item.severity === 'medium') score += 12;
    else score += 6;
  }
  return Math.min(95, score);
}
