# ai-error-norm

[![CI](https://github.com/TDW-123/ai-error-norm/actions/workflows/ci.yml/badge.svg)](https://github.com/TDW-123/ai-error-norm/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)

**Universal zero-dependency AI provider error normalizer translating OpenAI, Anthropic, Gemini, and AWS Bedrock errors into one typed object.**

## Why This Exists

Every LLM SDK uses incompatible error shapes, HTTP codes, gRPC statuses, and retry headers. `ai-error-norm` normalizes all of them into a single `NormalizedAIError` with `category`, `retryable`, `retryAfterMs`, and `suggestedAction`.

## Before / After

| Provider Payload | Normalized Output |
| --- | --- |
| OpenAI `context_length_exceeded` / Anthropic `overloaded_error` / Gemini `RESOURCE_EXHAUSTED` / Bedrock `ThrottlingException` | `{ provider, category, retryable, retryAfterMs, suggestedAction }` |

## Benchmark

Measured on Node.js (`npm run bench`):

| Workload | Total Time | Throughput |
| --- | ---: | --- |
| 25,000 provider error normalizations | 12.06 ms | **2,072,539 ops/sec** |

## Quick Start

```ts
import { normalizeAIError } from 'ai-error-norm';

const err = normalizeAIError({
  status: 429,
  headers: { 'Retry-After': '3' },
  body: { type: 'error', error: { type: 'rate_limit_error', message: 'Slow down' } },
});
// { provider: 'anthropic', category: 'rate_limit', retryable: true, retryAfterMs: 3000, ... }
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) to add a provider normalizer in `src/providers/`.

## 15 Good First Issues

1. Add `mistral` error normalizer
2. Add `cohere` error normalizer
3. Add `deepseek` error normalizer
4. Add `groq` error normalizer
5. Add `xai` (Grok) error normalizer
6. Add `azure-openai` error normalizer
7. Add `ollama` local error normalizer
8. Add `vertex-ai` error normalizer
9. Add `openrouter` error normalizer
10. Add `fireworks` error normalizer
11. Add exponential backoff helper (`computeRetryDelayMs()`)
12. Add `anthropic-ratelimit-tokens-reset` header parser
13. Add `openai` `x-ratelimit-reset-tokens` header parser
14. Add `isAIErrorCategory()` type guard helpers
15. Add JSONL batch normalization mode to CLI

## License

[MIT](LICENSE) © TDW-123
