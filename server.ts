import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  parseDocumentResponse,
  parseFollowUpResponse,
  parseGhostResponse,
  parseScamResponse,
} from './src/utils/safeJson';
import {
  ALLOWED_DOCUMENT_MIMES,
  MAX_DOCUMENT_BYTES,
  MAX_JOB_TEXT_LENGTH,
} from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client. The API key stays exclusively on the server.
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('gemini_api_key is not configured')) {
    return {
      status: 503,
      message:
        'AI analysis is temporarily unavailable because the server API key is not configured. Rule-based checks are still shown.',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'The analysis service is busy right now. Please wait a few seconds and try again.',
    };
  }
  if (
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid')
  ) {
    return {
      status: 502,
      message: 'Unable to authenticate with the analysis service right now. Please try again later.',
    };
  }
  if (lower.includes('json')) {
    return {
      status: 502,
      message: 'We received an incomplete analysis format. Please click retry.',
    };
  }
  return {
    status: 500,
    message: 'Something went wrong while analyzing this text. Please try again.',
  };
}

function truncateField(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

const app = express();
app.disable('x-powered-by');
const smallJsonParser = express.json({ limit: '64kb' });
const documentJsonParser = express.json({ limit: '16mb' });

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Stateless document analyzer — accepts PDF, DOCX, XLSX, PPTX up to 10 MB inline.
// Files are sent only to Gemini with store: false and never saved on disk or logged.
app.post('/api/analyze-document', documentJsonParser, async (req, res) => {
  try {
    const fileName = truncateField(req.body?.fileName, 200) || 'uploaded-document';
    const mimeType = truncateField(req.body?.mimeType, 160);
    const dataBase64 = typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64.trim() : '';
    const question = truncateField(req.body?.question, 800);

    if (!ALLOWED_DOCUMENT_MIMES.has(mimeType)) {
      res.status(400).json({
        error: 'Unsupported file type. Please upload a PDF (.pdf), Word (.docx), Excel (.xlsx), or PowerPoint (.pptx) file.',
      });
      return;
    }

    if (!dataBase64 || !/^[A-Za-z0-9+/=]+$/.test(dataBase64)) {
      res.status(400).json({
        error: 'The uploaded file content could not be read. Please choose the file again.',
      });
      return;
    }

    const estimatedBytes = Math.floor((dataBase64.length * 3) / 4);
    if (estimatedBytes > MAX_DOCUMENT_BYTES) {
      res.status(413).json({
        error: 'File is too large. Please upload a document smaller than 10 MB.',
      });
      return;
    }

    const ai = getGeminiClient();
    const promptLines = [
      `Analyze the uploaded job-related document ("${fileName}") for a job seeker in India.`,
      '1. Summarize the document clearly in plain language.',
      '2. Estimate riskLevel ("Low Risk", "Needs Review", or "High Risk") based on any scam signs, hidden fees, upfront deposits, unenforceable bonds, suspicious contact domains, or missing legal details.',
      '3. List keyPoints (concise takeaways).',
      '4. Extract structuredData as { label, value } pairs (for example: Company, Role, Compensation / CTC, Notice Period, Bond / Clawback, Joining Date, Work Location, Recruiter Email, Fees Mentioned — include only fields actually found in the file).',
      '5. List any redFlags as { flag, why } objects (empty array if none).',
      question
        ? `6. Answer this specific user question strictly grounded in the document: "${question}". Put the answer in the "answer" field.`
        : '6. Leave the "answer" field as an empty string "".',
      'Return strict JSON only matching the requested schema. Do not invent facts not present in the document.',
    ];

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        {
          type: 'document',
          mime_type: mimeType,
          data: dataBase64,
        },
        {
          type: 'text',
          text: promptLines.join('\n'),
        },
      ],
      system_instruction:
        'You are a careful document reviewer helping job seekers in India read offer letters, job descriptions, salary sheets, and HR presentations. Ground every statement strictly in the uploaded file. Return strict JSON only.',
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            riskLevel: { type: 'string', enum: ['Low Risk', 'Needs Review', 'High Risk'] },
            keyPoints: { type: 'array', items: { type: 'string' } },
            structuredData: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  value: { type: 'string' },
                },
                required: ['label', 'value'],
              },
            },
            redFlags: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  flag: { type: 'string' },
                  why: { type: 'string' },
                },
                required: ['flag', 'why'],
              },
            },
            answer: { type: 'string' },
          },
          required: ['summary', 'riskLevel', 'keyPoints', 'structuredData', 'redFlags', 'answer'],
        },
      },
    });

    const parsed = parseDocumentResponse(interaction.output_text ?? '');
    res.json(parsed);
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.use(smallJsonParser);

// Stateless scam checker proxy — stores nothing and logs no user text.
app.post('/api/analyze-scam', async (req, res) => {
  try {
    const jobText = truncateField(req.body?.jobText, MAX_JOB_TEXT_LENGTH);
    const companyName = truncateField(req.body?.companyName, 200);
    const recruiterEmail = truncateField(req.body?.recruiterEmail, 200);
    const jobLink = truncateField(req.body?.jobLink, 500);
    const ruleFindings: { flag: string; why: string; severity: string }[] = Array.isArray(
      req.body?.ruleFindings
    )
      ? req.body.ruleFindings.slice(0, 15).map((f: Record<string, unknown>) => ({
          flag: truncateField(f?.flag, 200),
          why: truncateField(f?.why, 300),
          severity: truncateField(f?.severity, 20),
        }))
      : [];

    if (jobText.length < 15) {
      res.status(400).json({
        error: 'Please paste at least a short job post, HR message, or email to analyze.',
      });
      return;
    }

    const ai = getGeminiClient();
    const prompt = [
      'Analyze the following job post, HR message, or offer email targeted at job seekers in India.',
      'Context metadata:',
      `- Claimed company: ${companyName || 'Not provided'}`,
      `- Recruiter email: ${recruiterEmail || 'Not provided'}`,
      `- Job link: ${jobLink || 'Not provided'}`,
      '',
      'Rule-based checks already detected:',
      ruleFindings.length > 0
        ? ruleFindings.map((f) => `- [${f.severity}] ${f.flag}: ${f.why}`).join('\n')
        : '- None triggered by static rules.',
      '',
      'Job text to analyze:',
      '"""',
      jobText,
      '"""',
      '',
      'Return strict JSON only matching the requested schema. Do NOT repeat rule-based points word-for-word unless adding useful nuance. Be balanced: genuine Indian startups and IT firms should score low (5-25) with clear greenFlags. Obvious scams asking for money, UPI, Aadhaar/PAN/OTP early, or impersonating major brands should score high (75-98). Use plain, calm language.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are a careful job-scam risk analyst helping job seekers in India. Return strict JSON only. Never claim certainty; estimate risk responsibly and never advise paying money to get a job.',
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            riskScore: {
              type: 'integer',
              description: 'Estimated scam risk score from 0 (lowest risk) to 100 (highest risk).',
            },
            verdict: {
              type: 'string',
              enum: ['Likely Safe', 'Suspicious', 'High Risk'],
            },
            redFlags: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  flag: { type: 'string' },
                  why: { type: 'string' },
                },
                required: ['flag', 'why'],
              },
            },
            greenFlags: {
              type: 'array',
              items: { type: 'string' },
            },
            whatToDoNext: {
              type: 'array',
              items: { type: 'string' },
            },
            confidenceNote: { type: 'string' },
          },
          required: ['riskScore', 'verdict', 'redFlags', 'greenFlags', 'whatToDoNext', 'confidenceNote'],
        },
      },
    });

    const parsed = parseScamResponse(interaction.output_text ?? '');
    res.json(parsed);
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Stateless ghost job detector proxy.
app.post('/api/analyze-ghost', async (req, res) => {
  try {
    const jobText = truncateField(req.body?.jobText, MAX_JOB_TEXT_LENGTH);
    const datePosted = truncateField(req.body?.datePosted, 40);
    const repostCount = truncateField(req.body?.repostCount, 20);
    const salaryRange = truncateField(req.body?.salaryRange, 120);
    const ruleFindings: { flag: string; why: string }[] = Array.isArray(req.body?.ruleFindings)
      ? req.body.ruleFindings.slice(0, 12).map((f: Record<string, unknown>) => ({
          flag: truncateField(f?.flag, 200),
          why: truncateField(f?.why, 300),
        }))
      : [];

    if (jobText.length < 15) {
      res.status(400).json({
        error: 'Please paste a job description to check for ghost job signals.',
      });
      return;
    }

    const ai = getGeminiClient();
    const prompt = [
      'Evaluate whether this job posting for the Indian job market shows signs of being a ghost job (inactive, stale, or evergreen resume-collection listing).',
      'Optional metadata:',
      `- Date posted: ${datePosted || 'Not provided'}`,
      `- Times seen reposted: ${repostCount || 'Not provided'}`,
      `- Salary range: ${salaryRange || 'Not provided'}`,
      '',
      'Rule-based signs already spotted:',
      ruleFindings.length > 0
        ? ruleFindings.map((f) => `- ${f.flag}: ${f.why}`).join('\n')
        : '- None triggered by static rules.',
      '',
      'Job post text:',
      '"""',
      jobText,
      '"""',
      '',
      'Never say a job is definitely fake or definitely a ghost job. Use hedged language like "likely", "may indicate", "medium confidence", or "appears active". Return strict JSON only.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You assess hiring-activity signals in job posts for job seekers in India. Always frame findings cautiously (use words like "likely" and "confidence") and return strict JSON only.',
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            ghostLikelihood: {
              type: 'string',
              enum: ['Low', 'Medium', 'High'],
            },
            reasons: {
              type: 'array',
              items: { type: 'string' },
            },
            suggestion: { type: 'string' },
          },
          required: ['ghostLikelihood', 'reasons', 'suggestion'],
        },
      },
    });

    const parsed = parseGhostResponse(interaction.output_text ?? '');
    res.json(parsed);
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Stateless follow-up message generator proxy.
app.post('/api/generate-followup', async (req, res) => {
  try {
    const company = truncateField(req.body?.company, 150);
    const role = truncateField(req.body?.role, 150);
    const dateApplied = truncateField(req.body?.dateApplied, 40);
    const status = truncateField(req.body?.status, 40);
    const notes = truncateField(req.body?.notes, 500);
    const daysElapsed = Number.isFinite(Number(req.body?.daysElapsed))
      ? Math.max(0, Math.min(365, Math.round(Number(req.body?.daysElapsed))))
      : 14;

    if (!company || !role) {
      res.status(400).json({ error: 'Company and role are required to draft a follow-up.' });
      return;
    }

    const ai = getGeminiClient();
    const prompt = [
      'Write a short, polite, natural follow-up email for a job seeker in India checking on their application.',
      `- Company: ${company}`,
      `- Role: ${role}`,
      `- Date applied: ${dateApplied || 'recently'} (${daysElapsed} days ago)`,
      `- Current status: ${status || 'Applied'}`,
      notes ? `- Personal notes: ${notes}` : '',
      '',
      'Keep the body concise (80–120 words), polite, non-pushy, and professional. Use [Your Name] as a sign-off placeholder and do not invent phone numbers or personal details. Return strict JSON only.',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You write crisp, polite job application follow-up emails. Return strict JSON only with "subject" and "body".',
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            subject: { type: 'string' },
            body: { type: 'string' },
          },
          required: ['subject', 'body'],
        },
      },
    });

    const parsed = parseFollowUpResponse(interaction.output_text ?? '');
    res.json(parsed);
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Vite 8 still injects /@vite/client in middlewareMode even with hmr: false and ws: false,
    // which attempts a failing WebSocket connection to port 24678 behind the preview proxy.
    // Disable only the client WebSocket connect call while preserving updateStyle/CSS helpers.
    app.get('/@vite/client', async (req, res, next) => {
      try {
        const transformed = await vite.transformRequest(req.originalUrl);
        if (!transformed) {
          next();
          return;
        }
        const safeCode = transformed.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in middleware mode */'
        );
        res.setHeader('Content-Type', 'application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(safeCode);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, '.');
    const staticDir = fs.existsSync(path.join(distDir, 'index.html'))
      ? distDir
      : path.resolve(__dirname, 'dist');
    app.use(express.static(staticDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TrustHire server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TrustHire server:', err);
  process.exit(1);
});
