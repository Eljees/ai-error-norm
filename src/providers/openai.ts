import { classifyGeneric, defaultAction, isRecord, isRetryableCategory, parseRetryAfterMs } from './types.js';
import type { ProviderNormalizer } from './types.js';

export const openaiNormalizer: ProviderNormalizer = {
  name: 'openai',
  detect(input) {
    if (!isRecord(input.body) || !isRecord(input.body['error'])) return false;
    const err = input.body['error'];
    return typeof err['type'] === 'string' && /requests|tokens|invalid_request|server_error|authentication/i.test(err['type']) || typeof err['param'] !== 'undefined';
  },
  normalize(input) {
    const err = isRecord(input.body) && isRecord(input.body['error']) ? input.body['error'] : {};
    const code = typeof err['code'] === 'string' ? err['code'] : input.code;
    const message = typeof err['message'] === 'string' ? err['message'] : (input.message ?? 'OpenAI API error');
    const category = code === 'insufficient_quota'
      ? 'quota_exceeded'
      : code === 'context_length_exceeded'
        ? 'context_overflow'
        : classifyGeneric(input.status, `${code ?? ''} ${message}`);
    return {
      provider: 'openai',
      category,
      status: input.status,
      code,
      message,
      retryable: isRetryableCategory(category),
      retryAfterMs: parseRetryAfterMs(input.headers),
      suggestedAction: defaultAction(category),
      raw: input.body ?? input,
    };
  },
};
