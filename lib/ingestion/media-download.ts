import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  runYtDlp,
  YouTubeTranscriptError,
  type TranscriptDeps,
} from "@/lib/ingestion/youtube-transcript";

export const MAX_MEDIA_BYTES = 100 * 1024 * 1024;
const MEDIA_TIMEOUT_MS = 300_000;

/**
 * Se elige un único archivo con audio: primero audio-only y, si no existe, un
 * contenedor muxado. Nunca se piden pistas separadas que obliguen a usar
 * `ffmpeg`, que no está instalado.
 */
const MEDIA_FORMAT =
  "bestaudio[ext=m4a]/bestaudio[ext=mp3]/best[acodec!=none][vcodec!=none]/best";

const MIME_BY_EXTENSION: Record<string, string> = {
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
  webm: "video/webm",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/opus",
  wav: "audio/wav",
};

export type DownloadedMedia = {
  data: Uint8Array;
  mimeType: string;
  extension: string;
};

export async function downloadMediaForTranscription(
  url: string,
  run?: TranscriptDeps["run"],
): Promise<DownloadedMedia> {
  const directory = await mkdtemp(join(tmpdir(), "konda-media-"));

  try {
    await runYtDlp(
      [
        "-f",
        MEDIA_FORMAT,
        "--no-playlist",
        "--no-warnings",
        "--no-part",
        "-o",
        join(directory, "media.%(ext)s"),
        url,
      ],
      run,
      MEDIA_TIMEOUT_MS,
    );

    const files = await readdir(directory);
    const file = files.find((name) => name.startsWith("media."));

    if (!file) {
      throw new YouTubeTranscriptError("media_unavailable", {
        cause: new Error("sin_archivo"),
      });
    }

    const extension = file.split(".").pop()?.toLowerCase() ?? "";
    const mimeType = MIME_BY_EXTENSION[extension];

    if (!mimeType) {
      throw new YouTubeTranscriptError("media_unavailable", {
        cause: new Error(`formato_no_admitido:${extension}`),
      });
    }

    const buffer = await readFile(join(directory, file));

    if (buffer.byteLength === 0 || buffer.byteLength > MAX_MEDIA_BYTES) {
      throw new YouTubeTranscriptError("media_unavailable", {
        cause: new Error(`tamano_no_admitido:${buffer.byteLength}`),
      });
    }

    return {
      data: new Uint8Array(buffer),
      mimeType,
      extension,
    };
  } catch (error) {
    if (error instanceof YouTubeTranscriptError) {
      throw error;
    }

    throw new YouTubeTranscriptError("media_unavailable", { cause: error });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
