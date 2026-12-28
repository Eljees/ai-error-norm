export type AIErrorCategory =
  | 'rate_limit'
  | 'context_overflow'
  | 'authentication'
  | 'permission'
  | 'quota_exceeded'
  | 'content_filter'
  | 'invalid_request'
  | 'overloaded'
  | 'timeout'
  | 'server_error'
  | 'unknown';

export interface NormalizedAIError {
  readonly provider: string;
  readonly category: AIErrorCategory;
  readonly status?: number | undefined;
  readonly code?: string | undefined;
  readonly message: string;
  readonly retryable: boolean;
  readonly retryAfterMs?: number | undefined;
  readonly suggestedAction: string;
  readonly raw: unknown;
}

export interface RawErrorInput {
  readonly status?: number | undefined;
  readonly headers?: Readonly<Record<string, string | undefined>> | undefined;
  readonly body?: unknown;
  readonly message?: string | undefined;
  readonly code?: string | undefined;
  readonly name?: string | undefined;
}

export interface ProviderNormalizer {
  readonly name: string;
  detect(input: RawErrorInput): boolean;
  normalize(input: RawErrorInput): NormalizedAIError;
}

export function parseRetryAfterMs(headers?: Readonly<Record<string, string | undefined>>): number | undefined {
  if (!headers) return undefined;
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === 'retry-after' && v) {
      const sec = Number(v.trim());
      if (Number.isFinite(sec) && sec >= 0) return Math.round(sec * 1000);
      const dateMs = Date.parse(v.trim());
      if (!Number.isNaN(dateMs)) return Math.max(0, dateMs - Date.now());
    }
    if (k.toLowerCase() === 'x-ratelimit-reset-requests' && v) {
      const m = /^(\d+(?:\.\d+)?)(ms|s|m)$/i.exec(v.trim());
      if (m?.[1] && m[2]) {
        const n = Number(m[1]);
        const unit = m[2].toLowerCase();
        return Math.round(unit === 'ms' ? n : unit === 's' ? n * 1000 : n * 60_000);
      }
    }
  }
  return undefined;
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function defaultAction(category: AIErrorCategory): string {
  switch (category) {
    case 'rate_limit': return 'Retry with exponential backoff honoring retryAfterMs.';
    case 'overloaded': return 'Retry after jittered backoff or fail over to backup model.';
    case 'timeout': return 'Retry once with shorter output limit or streaming.';
    case 'server_error': return 'Retry transient 5xx response with backoff.';
    case 'context_overflow': return 'Trim conversation history, RAG chunks, or switch to a larger-context model.';
    case 'authentication': return 'Verify API key configuration and rotation status.';
    case 'permission': return 'Check IAM role, org policy, or model access permissions.';
    case 'quota_exceeded': return 'Top up billing credits or switch provider/account.';
    case 'content_filter': return 'Adjust prompt or handle safety refusal without retrying verbatim.';
    case 'invalid_request': return 'Fix malformed request schema or parameters before retrying.';
    default: return 'Inspect raw provider payload for details.';
  }
}

export function classifyGeneric(status: number | undefined, text: string): AIErrorCategory {
  const lower = text.toLowerCase();
  if (/context_length_exceeded|maximum context length|prompt is too long|token limit|exceeds.*context/i.test(lower)) return 'context_overflow';
  if (/insufficient_quota|credit balance is too low|billing|quota exceeded/i.test(lower)) return 'quota_exceeded';
  if (/content_filter|safety|blocked by.*policy|moderation/i.test(lower)) return 'content_filter';
  if (/overloaded|capacity|temporarily unavailable/i.test(lower)) return 'overloaded';
  if (/timeout|timed out|etimedout/i.test(lower)) return 'timeout';
  if (status === 429) return 'rate_limit';
  if (status === 401) return 'authentication';
  if (status === 403) return 'permission';
  if (status === 529) return 'overloaded';
  if (status !== undefined && status >= 500) return 'server_error';
  if (status === 400 || status === 422) return 'invalid_request';
  return 'unknown';
}

export function isRetryableCategory(category: AIErrorCategory): boolean {
  return category === 'rate_limit' || category === 'overloaded' || category === 'timeout' || category === 'server_error';
}
