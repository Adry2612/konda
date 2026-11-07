export const AI_PROVIDER_ERROR_CODES = [
  "unsupported_provider",
  "invalid_key",
  "quota_exceeded",
  "provider_unavailable",
  "provider_rejected",
  "model_unavailable",
  "permission_denied",
  "youtube_unavailable",
  "youtube_rate_limited",
  "transcriber_missing",
  "video_unavailable",
  "social_login_required",
  "social_unavailable",
  "media_unavailable",
  "transcription_failed",
  "transcription_empty",
  "timeout",
  "invalid_result",
] as const;

export type AiProviderErrorCode = (typeof AI_PROVIDER_ERROR_CODES)[number];

export class AiProviderError extends Error {
  readonly code: AiProviderErrorCode;
  readonly providerId: string;
  readonly httpStatus?: number;
  readonly reason?: string;
  readonly model?: string;

  constructor(
    code: AiProviderErrorCode,
    providerId: string,
    message?: string,
    options?: {
      cause?: unknown;
      httpStatus?: number;
      reason?: string;
      model?: string;
    },
  ) {
    super(message ?? code, options);
    this.name = "AiProviderError";
    this.code = code;
    this.providerId = providerId;
    this.httpStatus = options?.httpStatus;
    this.reason = options?.reason;
    this.model = options?.model;
  }
}

export function isAiProviderError(error: unknown): error is AiProviderError {
  return error instanceof AiProviderError;
}
