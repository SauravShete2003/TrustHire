import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSalaryRangeExtremelyWide,
  runGhostRuleChecks,
} from './ghostRules';
import { GHOST_SAMPLE_POST, SAMPLE_JOB_POSTS } from '../data/samples';

test('detects ghost job signals on evergreen stale sample', () => {
  const findings = runGhostRuleChecks(
    {
      jobText: GHOST_SAMPLE_POST.jobText,
      datePosted: GHOST_SAMPLE_POST.datePosted,
      repostCount: GHOST_SAMPLE_POST.repostCount,
      salaryRange: GHOST_SAMPLE_POST.salaryRange,
    },
    new Date('2026-12-28T00:00:00')
  );

  const ids = new Set(findings.map((f) => f.id));
  assert.ok(ids.has('posted-long-ago'));
  assert.ok(ids.has('reposted-often'));
  assert.ok(ids.has('pipeline-wording'));
  assert.ok(ids.has('wide-salary-range'));
  assert.ok(ids.has('generic-requirements'));
});

test('keeps genuine fresh Swiggy role clear of ghost signals', () => {
  const swiggy = SAMPLE_JOB_POSTS.find((s) => s.id === 'genuine-swiggy')!;
  const findings = runGhostRuleChecks(
    {
      jobText: swiggy.jobText,
      datePosted: '2026-12-20',
      repostCount: '1',
      salaryRange: '12 - 16 LPA',
    },
    new Date('2026-12-28T00:00:00')
  );

  assert.equal(findings.length, 0);
});

test('isSalaryRangeExtremelyWide checks pay spread correctly', () => {
  assert.equal(isSalaryRangeExtremelyWide('3 - 18 LPA'), true);
  assert.equal(isSalaryRangeExtremelyWide('12 - 16 LPA'), false);
  assert.equal(isSalaryRangeExtremelyWide('Not disclosed'), false);
});
