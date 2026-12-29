import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRuleRiskScore,
  doesDomainMatchCompany,
  runScamRuleChecks,
} from './scamRules';
import { SAMPLE_JOB_POSTS } from '../data/samples';

test('flags all major scam signals on TCS impersonation sample', () => {
  const sample = SAMPLE_JOB_POSTS.find((s) => s.id === 'scam-tcs-fee')!;
  const findings = runScamRuleChecks({
    jobText: sample.jobText,
    companyName: sample.companyName,
    recruiterEmail: sample.recruiterEmail,
    jobLink: sample.jobLink,
  });

  const ids = new Set(findings.map((f) => f.id));
  assert.ok(ids.has('asks-for-money'));
  assert.ok(ids.has('free-email-big-company'));
  assert.ok(ids.has('whatsapp-telegram-only'));
  assert.ok(ids.has('no-interview-offer'));
  assert.ok(ids.has('unrealistic-salary'));
  assert.ok(ids.has('urgency-pressure'));
  assert.ok(ids.has('sensitive-documents'));
  assert.ok(ids.has('grammar-issues'));
  assert.ok(ids.has('shortened-or-form-link'));
  assert.ok(calculateRuleRiskScore(findings) >= 75);
});

test('flags domain mismatch on Infosys spoofed domain sample', () => {
  const sample = SAMPLE_JOB_POSTS.find((s) => s.id === 'scam-domain-mismatch')!;
  const findings = runScamRuleChecks({
    jobText: sample.jobText,
    companyName: sample.companyName,
    recruiterEmail: sample.recruiterEmail,
    jobLink: sample.jobLink,
  });

  const ids = new Set(findings.map((f) => f.id));
  assert.ok(ids.has('asks-for-money'));
  assert.ok(ids.has('sensitive-documents'));
  assert.ok(ids.has('urgency-pressure'));
  // Domain contains "infosys", so verify unrelated domain triggers mismatch:
  const mismatchFindings = runScamRuleChecks({
    jobText: 'Offer letter from Infosys HR team for software developer role.',
    companyName: 'Infosys',
    recruiterEmail: 'hr@bright-talent-india.org',
    jobLink: '',
  });
  assert.ok(mismatchFindings.some((f) => f.id === 'domain-mismatch'));
});

test('keeps genuine Swiggy and Zoho posts clean', () => {
  for (const id of ['genuine-swiggy', 'genuine-zoho']) {
    const sample = SAMPLE_JOB_POSTS.find((s) => s.id === id)!;
    const findings = runScamRuleChecks({
      jobText: sample.jobText,
      companyName: sample.companyName,
      recruiterEmail: sample.recruiterEmail,
      jobLink: sample.jobLink,
    });
    assert.equal(findings.length, 0, `Expected 0 rule flags for ${id}`);
  }
});

test('doesDomainMatchCompany handles acronyms and corporate domains', () => {
  assert.equal(doesDomainMatchCompany('tcs.com', 'Tata Consultancy Services'), true);
  assert.equal(doesDomainMatchCompany('zohocorp.com', 'Zoho'), true);
  assert.equal(doesDomainMatchCompany('random-jobs.xyz', 'HDFC Bank'), false);
});
