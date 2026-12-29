import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractJsonObject,
  parseDocumentResponse,
  parseFollowUpResponse,
  parseGhostResponse,
  parseScamResponse,
} from './safeJson';

test('extractJsonObject strips markdown fences cleanly', () => {
  const raw = '```json\n{"riskScore": 82, "verdict": "High Risk"}\n```';
  const obj = extractJsonObject(raw);
  assert.equal(obj.riskScore, 82);
  assert.equal(obj.verdict, 'High Risk');
});

test('parseScamResponse clamps score and validates verdict', () => {
  const parsed = parseScamResponse(
    JSON.stringify({
      riskScore: 150,
      verdict: 'Unknown',
      redFlags: [{ flag: 'Asks for fee', why: 'Real firms do not charge fees.' }],
      greenFlags: [],
      whatToDoNext: ['Stop replying'],
      confidenceNote: 'High confidence estimate.',
    })
  );
  assert.equal(parsed.riskScore, 100);
  assert.equal(parsed.verdict, 'High Risk');
  assert.equal(parsed.redFlags.length, 1);
});

test('parseGhostResponse falls back safely on unexpected enum value', () => {
  const parsed = parseGhostResponse(
    JSON.stringify({
      ghostLikelihood: 'Certain',
      reasons: ['Posted 90 days ago'],
      suggestion: 'Focus on fresher roles.',
    })
  );
  assert.equal(parsed.ghostLikelihood, 'Medium');
  assert.equal(parsed.reasons[0], 'Posted 90 days ago');
});

test('parseFollowUpResponse rejects empty body', () => {
  assert.throws(() => parseFollowUpResponse('{"subject":"Hi","body":""}'));
  const valid = parseFollowUpResponse(
    '{"subject":"Following up","body":"Hello hiring team, checking in on my application."}'
  );
  assert.equal(valid.subject, 'Following up');
});

test('parseDocumentResponse validates riskLevel and extracts structured fields', () => {
  const parsed = parseDocumentResponse(
    JSON.stringify({
      summary: 'Offer letter for Associate Engineer.',
      riskLevel: 'InvalidValue',
      keyPoints: ['Hybrid Bengaluru role', 'Standard probation period'],
      structuredData: [
        { label: 'CTC', value: '8 LPA' },
        { label: '', value: 'ignored' },
      ],
      redFlags: [{ flag: 'Deposit fee', why: 'Never pay to join.' }],
      answer: 'There is a refundable fee mentioned on page 2.',
    })
  );
  assert.equal(parsed.riskLevel, 'Needs Review');
  assert.equal(parsed.structuredData.length, 1);
  assert.equal(parsed.structuredData[0].label, 'CTC');
  assert.equal(parsed.redFlags.length, 1);
  assert.equal(parsed.answer, 'There is a refundable fee mentioned on page 2.');
});

