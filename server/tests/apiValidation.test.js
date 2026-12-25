import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanText,
  isUuid,
  isValidIsoDate,
  validateLegacyWorkspace,
  validateReviewedMeeting,
} from '../services/apiValidation.js';
import { createUserRateLimiter } from '../middleware/userRateLimit.js';
import {
  SAMPLE_MEETINGS,
  SAMPLE_DECISIONS,
  SAMPLE_ACTIONS,
  SAMPLE_TIMELINE,
} from '../../src/data/sampleData.js';

test('validates calendar dates instead of accepting date-shaped strings', () => {
  assert.equal(isValidIsoDate('2024-02-29'), true);
  assert.equal(isValidIsoDate('2025-02-29'), false);
  assert.equal(isValidIsoDate('2025-13-01'), false);
});

test('accepts valid idempotency UUIDs and rejects malformed values', () => {
  assert.equal(isUuid('b73b3838-0082-4c48-9030-1c35bed26d74'), true);
  assert.equal(isUuid('not-a-uuid'), false);
  assert.equal(isUuid('00000000-0000-0000-0000-000000000000'), false);
});

test('trims bounded text and rejects empty or oversized required values', () => {
  assert.equal(cleanText('  decision  ', { max: 20 }), 'decision');
  assert.equal(cleanText('   ', { max: 20 }), null);
  assert.equal(cleanText('toolong', { max: 3 }), null);
});

test('validates reviewed meeting data and nested task dates before persistence', () => {
  const meeting = {
    title: 'Planning',
    date: '2026-12-24',
    transcript: 'Team agreed to ship the search update.',
    summary: '',
    participants: [],
    decisions: [{
      title: 'Ship search update',
      status: 'Approved',
      alternatives: [],
      action_items: [{
        title: 'Prepare release notes',
        status: 'To do',
        due_date: '2026-12-30',
      }],
    }],
  };
  assert.equal(validateReviewedMeeting(meeting), null);
  assert.match(
    validateReviewedMeeting({
      ...meeting,
      decisions: [{
        ...meeting.decisions[0],
        action_items: [{ title: 'Prepare release notes', due_date: '2026-02-30' }],
      }],
    }),
    /due dates/
  );
});

test('rejects malformed or oversized legacy workspace exports before database import', () => {
  assert.match(validateLegacyWorkspace({ meetings: [{ title: 'Missing ID' }] }), /ID and a title/);
  assert.match(validateLegacyWorkspace({ meetings: [], decisions: [], actions: [], extra: 'x'.repeat(2_000_001) }), /2 MB/);
  assert.equal(validateLegacyWorkspace({
    meetings: [{ id: 'old-1', title: 'Planning', date: '2026-12-24', transcript: '' }],
    decisions: [],
    actions: [],
  }), null);
});

test('accepts the project legacy workspace data shape for explicit import', () => {
  assert.equal(validateLegacyWorkspace({
    meetings: SAMPLE_MEETINGS,
    decisions: SAMPLE_DECISIONS,
    actions: SAMPLE_ACTIONS,
    timeline: SAMPLE_TIMELINE,
  }), null);
});

test('limits Gemini analysis per authenticated user within a request window', () => {
  const limiter = createUserRateLimiter({ limit: 1, windowMs: 60_000 });
  let passed = 0;
  let responseStatus = 0;
  let retryAfter = '';
  const response = {
    setHeader(name, value) {
      if (name === 'Retry-After') retryAfter = value;
    },
    status(code) {
      responseStatus = code;
      return this;
    },
    json() {
      return this;
    },
  };
  const request = { user: { id: 'auth-user-a' } };
  limiter(request, response, () => { passed += 1; });
  limiter(request, response, () => { passed += 1; });
  limiter({ user: { id: 'auth-user-b' } }, response, () => { passed += 1; });
  assert.equal(passed, 2);
  assert.equal(responseStatus, 429);
  assert.notEqual(retryAfter, '');
});
