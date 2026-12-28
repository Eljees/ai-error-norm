import { classifyGeneric, defaultAction, isRecord, isRetryableCategory, parseRetryAfterMs } from './types.js';
import type { ProviderNormalizer } from './types.js';

export const geminiNormalizer: ProviderNormalizer = {
  name: 'gemini',
  detect(input) {
    if (!isRecord(input.body) || !isRecord(input.body['error'])) return false;
    return typeof input.body['error']['status'] === 'string' && /^[A-Z_]+$/.test(input.body['error']['status']);
  },
  normalize(input) {
    const err = isRecord(input.body) && isRecord(input.body['error']) ? input.body['error'] : {};
    const grpcStatus = typeof err['status'] === 'string' ? err['status'] : input.code;
    const message = typeof err['message'] === 'string' ? err['message'] : (input.message ?? 'Gemini API error');
    const category = grpcStatus === 'RESOURCE_EXHAUSTED'
      ? 'rate_limit'
      : grpcStatus === 'UNAUTHENTICATED'
        ? 'authentication'
        : grpcStatus === 'PERMISSION_DENIED'
          ? 'permission'
          : grpcStatus === 'DEADLINE_EXCEEDED'
            ? 'timeout'
            : classifyGeneric(input.status, `${grpcStatus ?? ''} ${message}`);
    return {
      provider: 'gemini',
      category,
      status: input.status,
      code: grpcStatus,
      message,
      retryable: isRetryableCategory(category),
      retryAfterMs: parseRetryAfterMs(input.headers),
      suggestedAction: defaultAction(category),
      raw: input.body ?? input,
    };
  },
};
