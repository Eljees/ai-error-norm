import { performance } from 'node:perf_hooks';
import { normalizeAIError } from '../dist/index.mjs';
const samples = [
  { status: 429, headers: { 'retry-after': '2' }, body: { type: 'error', error: { type: 'rate_limit_error', message: 'Slow down' } } },
  { status: 400, body: { error: { code: 'context_length_exceeded', type: 'invalid_request_error', message: 'Too many tokens', param: 'messages' } } },
  { status: 429, body: { error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota hit' } } },
  { name: 'ThrottlingException', message: 'Rate exceeded' },
];
const iterations = 25_000;
const start = performance.now();
for (let i = 0; i < iterations; i += 1) normalizeAIError(samples[i % samples.length]);
const elapsedMs = performance.now() - start;
console.log(JSON.stringify({ workload: '25,000 provider error normalizations', elapsedMs: Number(elapsedMs.toFixed(2)), opsPerSec: Math.round((iterations / elapsedMs) * 1000) }, null, 2));
