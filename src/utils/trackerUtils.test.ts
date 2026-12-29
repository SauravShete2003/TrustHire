import test from 'node:test';
import assert from 'node:assert/strict';
import type { JobApplication } from '../types';
import {
  computeTrackerSummary,
  filterApplications,
  isProbablyGhosted,
  sanitizeUrl,
} from './trackerUtils';

const NOW = new Date('2026-12-28T12:00:00');

const APPS: JobApplication[] = [
  {
    id: '1',
    company: 'Acme India',
    role: 'Frontend Dev',
    jobLink: 'https://acme.in/jobs/1',
    dateApplied: '2026-12-01',
    lastUpdated: '2026-12-01',
    status: 'Applied',
    notes: 'Applied on portal',
  },
  {
    id: '2',
    company: 'Razorpay',
    role: 'SDE 1',
    jobLink: 'razorpay.com/jobs',
    dateApplied: '2026-12-20',
    lastUpdated: '2026-12-24',
    status: 'Interview',
    notes: 'Round 1 done',
  },
  {
    id: '3',
    company: 'Freshworks',
    role: 'Product Analyst',
    jobLink: '',
    dateApplied: '2026-12-22',
    lastUpdated: '2026-12-23',
    status: 'Replied',
    notes: 'HR emailed',
  },
];

test('marks Applied jobs with 14+ days without update as Probably ghosted', () => {
  assert.equal(isProbablyGhosted(APPS[0], NOW), true);
  assert.equal(isProbablyGhosted(APPS[1], NOW), false);
  assert.equal(isProbablyGhosted(APPS[2], NOW), false);
});

test('computes tracker summary totals accurately', () => {
  const summary = computeTrackerSummary(APPS, NOW);
  assert.deepEqual(summary, {
    total: 3,
    replies: 2,
    interviews: 1,
    ghosted: 1,
  });
});

test('filters by Probably ghosted and search query', () => {
  assert.equal(filterApplications(APPS, '', 'Probably ghosted', NOW).length, 1);
  assert.equal(filterApplications(APPS, 'razor', 'All', NOW).length, 1);
  assert.equal(filterApplications(APPS, 'missing', 'All', NOW).length, 0);
});

test('sanitizeUrl rejects dangerous schemes and keeps https', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeUrl('data:text/html,hi'), null);
  assert.equal(sanitizeUrl('https://careers.swiggy.com/'), 'https://careers.swiggy.com/');
  assert.equal(sanitizeUrl('razorpay.com/jobs'), 'https://razorpay.com/jobs');
});
