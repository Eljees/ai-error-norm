import { classifyGeneric, defaultAction, isRecord, isRetryableCategory, parseRetryAfterMs } from './types.js';
import type { ProviderNormalizer } from './types.js';

export const anthropicNormalizer: ProviderNormalizer = {
  name: 'anthropic',
  detect(input) {
    if (!isRecord(input.body)) return false;
    return input.body['type'] === 'error' && isRecord(input.body['error']);
  },
  normalize(input) {
    const err = isRecord(input.body) && isRecord(input.body['error']) ? input.body['error'] : {};
    const type = typeof err['type'] === 'string' ? err['type'] : input.code;
    const message = typeof err['message'] === 'string' ? err['message'] : (input.message ?? 'Anthropic API error');
    const category = type === 'overloaded_error'
      ? 'overloaded'
      : type === 'rate_limit_error'
        ? 'rate_limit'
        : type === 'authentication_error'
          ? 'authentication'
          : classifyGeneric(input.status, `${type ?? ''} ${message}`);
    return {
      provider: 'anthropic',
      category,
      status: input.status,
      code: type,
      message,
      retryable: isRetryableCategory(category),
      retryAfterMs: parseRetryAfterMs(input.headers),
      suggestedAction: defaultAction(category),
      raw: input.body ?? input,
    };
  },
};
