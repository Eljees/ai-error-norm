import { classifyGeneric, defaultAction, isRetryableCategory, parseRetryAfterMs } from './types.js';
import type { ProviderNormalizer } from './types.js';

const BEDROCK_NAMES = new Set([
  'ThrottlingException',
  'AccessDeniedException',
  'ValidationException',
  'ModelTimeoutException',
  'ServiceUnavailableException',
  'ResourceNotFoundException',
]);

export const bedrockNormalizer: ProviderNormalizer = {
  name: 'bedrock',
  detect(input) {
    return typeof input.name === 'string' && BEDROCK_NAMES.has(input.name);
  },
  normalize(input) {
    const code = input.name ?? input.code;
    const message = input.message ?? 'AWS Bedrock error';
    const category = code === 'ThrottlingException'
      ? 'rate_limit'
      : code === 'AccessDeniedException'
        ? 'permission'
        : code === 'ModelTimeoutException'
          ? 'timeout'
          : code === 'ServiceUnavailableException'
            ? 'overloaded'
            : classifyGeneric(input.status, `${code ?? ''} ${message}`);
    return {
      provider: 'bedrock',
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
