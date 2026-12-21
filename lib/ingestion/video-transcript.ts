import { downloadMediaForTranscription } from "@/lib/ingestion/media-download";
import {
  chaptersFromMetadata,
  downloadTrack,
  fromDescription,
  pickCaptionCandidates,
  runYtDlp,
  YouTubeTranscriptError,
  type TranscriptDeps,
  type YtDlpMetadata,
  type YouTubeTranscript,
} from "@/lib/ingestion/youtube-transcript";

const MIN_SOURCE_CHARS = 40;
const MAX_TRACK_ATTEMPTS = 3;

type Thumbnail = {
  url?: string | null;
  preference?: number | null;
};

export type VideoMetadata = YtDlpMetadata & {
  webpage_url?: string | null;
  original_url?: string | null;
  thumbnail?: string | null;
  thumbnails?: Thumbnail[] | null;
  title?: string | null;
  duration?: number | null;
  extractor?: string | null;
};

export type VideoIngestion = {
  canonicalUrl: string;
  thumbnailUrl: string | null;
  transcript: YouTubeTranscript | null;
};

export type VideoIngestionDeps = TranscriptDeps & {
  transcribe?: (media: {
    data: Uint8Array;
    mimeType: string;
  }) => Promise<string>;
  onTranscribing?: () => void;
};

function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  try {
    const url = new URL(value);

    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function bestThumbnail(metadata: VideoMetadata): string | null {
  const direct = httpsUrl(metadata.thumbnail);

  if (direct) {
    return direct;
  }

  const candidates = [...(metadata.thumbnails ?? [])]
    .filter((item) => httpsUrl(item.url))
    .sort((a, b) => (b.preference ?? 0) - (a.preference ?? 0));

  return candidates.length > 0 ? httpsUrl(candidates[0].url) : null;
}

export function canonicalVideoUrl(
  metadata: VideoMetadata,
  fallback: string,
): string {
  return httpsUrl(metadata.webpage_url) ?? httpsUrl(metadata.original_url) ?? fallback;
}

async function fetchMetadata(
  url: string,
  deps: VideoIngestionDeps,
): Promise<VideoMetadata> {
  let raw: string;

  try {
    raw = await runYtDlp(
      ["--dump-json", "--skip-download", "--no-playlist", "--no-warnings", url],
      deps.run,
    );
  } catch (error) {
    throw error instanceof YouTubeTranscriptError
      ? error
      : new YouTubeTranscriptError("failed", { cause: error });
  }

  const jsonLine = raw
    .split("\n")
    .find((line) => line.trim().startsWith("{"));

  if (!jsonLine) {
    throw new YouTubeTranscriptError("failed", {
      cause: new Error("sin_metadata"),
    });
  }

  try {
    return JSON.parse(jsonLine) as VideoMetadata;
  } catch (error) {
    throw new YouTubeTranscriptError("failed", { cause: error });
  }
}

/**
 * Obtiene metadatos, subtítulos, descripción o una transcripción del audio de
 * un vídeo social. La URL canónica y la miniatura se devuelven aunque no haya
 * texto, para que el handler pueda decidir el error adecuado.
 */
export async function fetchVideoIngestion(
  url: string,
  deps: VideoIngestionDeps = {},
): Promise<VideoIngestion> {
  const metadata = await fetchMetadata(url, deps);
  const canonicalUrl = canonicalVideoUrl(metadata, url);
  const thumbnailUrl = bestThumbnail(metadata);
  const base = { canonicalUrl, thumbnailUrl };
  const candidates = pickCaptionCandidates(metadata);
  let sawRateLimit = false;

  for (const candidate of candidates.slice(0, MAX_TRACK_ATTEMPTS)) {
    try {
      const download = await downloadTrack(canonicalUrl, candidate, deps.run);

      if (download) {
        const chapters = chaptersFromMetadata(metadata, download.segments);

        return {
          ...base,
          transcript: {
            text: download.text,
            language: candidate.language,
            source: candidate.source,
            segments: download.segments,
            ...(chapters ? { chapters } : {}),
          },
        };
      }
    } catch (error) {
      if (error instanceof YouTubeTranscriptError) {
        if (error.code === "tool_missing" || error.code === "video_unavailable") {
          throw error;
        }

        if (error.code === "rate_limited") {
          sawRateLimit = true;
        }

        continue;
      }

      throw new YouTubeTranscriptError("failed", { cause: error });
    }
  }

  const description = fromDescription(metadata);

  if (description) {
    return { ...base, transcript: description };
  }

  if (deps.transcribe) {
    deps.onTranscribing?.();

    try {
      const media = await downloadMediaForTranscription(canonicalUrl, deps.run);
      const text = (await deps.transcribe(media)).trim();

      if (text.length >= MIN_SOURCE_CHARS) {
        return {
          ...base,
          transcript: {
            text,
            language: metadata.language ?? "audio",
            source: "audio",
          },
        };
      }

      throw new YouTubeTranscriptError("transcription_empty");
    } catch (error) {
      if (error instanceof YouTubeTranscriptError) {
        throw error;
      }

      throw new YouTubeTranscriptError("transcription_failed", {
        cause: error,
      });
    }
  }

  if (sawRateLimit) {
    throw new YouTubeTranscriptError("rate_limited", {
      cause: new Error("pistas_agotadas"),
    });
  }

  return { ...base, transcript: null };
}
