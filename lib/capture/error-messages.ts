import type { CaptureErrorCode } from "@/types/capture";

/** Clave i18n de `capture` para cada código de error. */
export function captureErrorMessageKey(code: CaptureErrorCode): string {
  switch (code) {
    case "invalid_key":
      return "errors.invalidKey";
    case "quota_exceeded":
      return "errors.quota";
    case "rate_limited":
      return "errors.rateLimited";
    case "timeout":
      return "errors.timeout";
    case "provider_rejected":
      return "errors.providerRejected";
    case "permission_denied":
      return "errors.permissionDenied";
    case "youtube_unavailable":
      return "errors.youtubeUnavailable";
    case "youtube_rate_limited":
      return "errors.youtubeRateLimited";
    case "transcriber_missing":
      return "errors.transcriberMissing";
    case "video_unavailable":
      return "errors.videoUnavailable";
    case "social_login_required":
      return "errors.socialLoginRequired";
    case "social_unavailable":
      return "errors.socialUnavailable";
    case "media_unavailable":
      return "errors.mediaUnavailable";
    case "transcription_failed":
      return "errors.transcriptionFailed";
    case "transcription_empty":
      return "errors.transcriptionEmpty";
    case "provider_unavailable":
      return "errors.providerUnavailable";
    case "model_unavailable":
      return "errors.modelUnavailable";
    case "invalid_result":
      return "errors.invalidResult";
    case "empty_url":
      return "errors.emptyUrl";
    case "invalid_url":
      return "errors.invalidUrl";
    case "unsupported_url":
      return "errors.unsupportedUrl";
    case "text_too_short":
      return "errors.textTooShort";
    case "no_key":
      return "noKeyBody";
    case "invalid_draft":
      return "errors.invalidDraft";
    case "save_failed":
      return "errors.saveFailed";
    default:
      return "errors.unavailable";
  }
}
