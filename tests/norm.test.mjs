import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { normalizeAIError } from '../dist/index.mjs';

const require = createRequire(import.meta.url);

test('normalizes OpenAI, Anthropic, Gemini, and Bedrock errors uniformly', () => {
  const oa = normalizeAIError({
    status: 400,
    body: { error: { type: 'invalid_request_error', code: 'context_length_exceeded', message: 'Maximum context length exceeded', param: 'messages' } },
  });
  assert.equal(oa.provider, 'openai');
  assert.equal(oa.category, 'context_overflow');
  assert.equal(oa.retryable, false);

  const ant = normalizeAIError({
    status: 429,
    headers: { 'Retry-After': '3' },
    body: { type: 'error', error: { type: 'rate_limit_error', message: 'Rate limit exceeded' } },
  });
  assert.equal(ant.provider, 'anthropic');
  assert.equal(ant.category, 'rate_limit');
  assert.equal(ant.retryable, true);
  assert.equal(ant.retryAfterMs, 3000);

  const gem = normalizeAIError({
    status: 429,
    body: { error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota exhausted' } },
  });
  assert.equal(gem.provider, 'gemini');
  assert.equal(gem.category, 'rate_limit');

  const cjs = require('../dist/index.cjs');
  const bed = cjs.normalizeAIError({ name: 'AccessDeniedException', message: 'No access to model' });
  assert.equal(bed.provider, 'bedrock');
  assert.equal(bed.category, 'permission');
  assert.equal(bed.retryable, false);
});
