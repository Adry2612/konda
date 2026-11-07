import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { SocialPlatform } from "@/lib/ingestion/source";
import { runYtDlp } from "@/lib/ingestion/youtube-transcript";

/**
 * H.264 es el códec que reproducen todos los navegadores; TikTok también
 * ofrece H.265 y el navegador lo rechaza. Si no hay H.264, se usa el mejor
 * archivo muxado disponible para no necesitar `ffmpeg`.
 */
export const STREAM_FORMAT =
  "best[acodec!=none][vcodec^=h264]/best[acodec!=none][vcodec!=none]/best";

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;
const METADATA_TIMEOUT_MS = 60_000;
const DOWNLOAD_TIMEOUT_MS = 120_000;

const ALLOWED_HEADERS = new Set([
  "accept",
  "accept-language",
  "origin",
  "referer",
  "user-agent",
]);

const VIDEO_TYPES: Record<string, string> = {
  m4v: "video/mp4",
  mov: "video/quicktime",
  mp4: "video/mp4",
  webm: "video/webm",
};

export type StreamSource =
  | {
      kind: "remote";
      url: string;
      headers: Record<string, string>;
      contentType: string;
    }
  | {
      kind: "file";
      path: string;
      contentType: string;
    };

type CacheEntry = {
  source: StreamSource;
  expiresAt: number;
  cleanupPath?: string;
};

type YtDlpMetadata = {
  url?: unknown;
  format_id?: unknown;
  http_headers?: unknown;
  ext?: unknown;
};

export type VideoStreamDeps = {
  run?: (args: string[]) => Promise<string>;
  now?: () => number;
  tempRoot?: string;
  mkdtemp?: typeof mkdtemp;
  readdir?: typeof readdir;
  rm?: typeof rm;
};

const cache = new Map<string, CacheEntry>();

function cacheKey(platform: SocialPlatform, url: string): string {
  return `${platform}:${url}`;
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function parseMetadata(output: string): YtDlpMetadata | null {
  const line = output
    .split("\n")
    .map((item) => item.trim())
    .find((item) => item.startsWith("{"));

  if (!line) {
    return null;
  }

  try {
    const parsed = JSON.parse(line) as unknown;

    return parsed && typeof parsed === "object"
      ? (parsed as YtDlpMetadata)
      : null;
  } catch {
    return null;
  }
}

function headerRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).flatMap(([key, item]) =>
      typeof item === "string" && ALLOWED_HEADERS.has(key.toLowerCase())
        ? [[key, item]]
        : [],
    ),
  );
}

function contentTypeFor(extension: string): string {
  return VIDEO_TYPES[extension.toLowerCase()] ?? "video/mp4";
}

function extensionOf(file: string): string {
  return file.split(".").pop()?.toLowerCase() ?? "mp4";
}

async function cleanupEntry(
  entry: CacheEntry,
  deps: VideoStreamDeps,
): Promise<void> {
  if (!entry.cleanupPath) {
    return;
  }

  await (deps.rm ?? rm)(entry.cleanupPath, {
    recursive: true,
    force: true,
  });
}

async function resolveRemote(
  platform: SocialPlatform,
  url: string,
  deps: VideoStreamDeps,
): Promise<StreamSource | null> {
  const output = await runYtDlp(
    ["-j", "-f", STREAM_FORMAT, "--no-playlist", "--no-warnings", url],
    deps.run,
    METADATA_TIMEOUT_MS,
  );
  const metadata = parseMetadata(output);

  if (!metadata) {
    return null;
  }

  const extension =
    typeof metadata.ext === "string" ? metadata.ext : "mp4";

  if (platform === "instagram") {
    const direct =
      typeof metadata.url === "string" ? metadata.url.trim() : null;

    if (!direct || !isHttpsUrl(direct)) {
      return null;
    }

    return {
      kind: "remote",
      url: direct,
      headers: headerRecord(metadata.http_headers),
      contentType: contentTypeFor(extension),
    };
  }

  return null;
}

async function resolveTikTokFile(
  url: string,
  deps: VideoStreamDeps,
): Promise<{ source: StreamSource; cleanupPath: string } | null> {
  const output = await runYtDlp(
    ["-j", "-f", STREAM_FORMAT, "--no-playlist", "--no-warnings", url],
    deps.run,
    METADATA_TIMEOUT_MS,
  );
  const metadata = parseMetadata(output);

  if (!metadata) {
    return null;
  }

  const formatId =
    typeof metadata.format_id === "string" ? metadata.format_id : null;
  const tempRoot = deps.tempRoot ?? tmpdir();
  const directory = await (deps.mkdtemp ?? mkdtemp)(
    join(tempRoot, "konda-stream-"),
  );

  try {
    await runYtDlp(
      [
        "-f",
        formatId ?? STREAM_FORMAT,
        "--no-playlist",
        "--no-warnings",
        "--no-part",
        "-o",
        join(directory, "media.%(ext)s"),
        url,
      ],
      deps.run,
      DOWNLOAD_TIMEOUT_MS,
    );

    const files = await (deps.readdir ?? readdir)(directory);
    const file = files.find((name) => name.startsWith("media."));

    if (!file) {
      await (deps.rm ?? rm)(directory, { recursive: true, force: true });
      return null;
    }

    return {
      source: {
        kind: "file",
        path: join(directory, file),
        contentType: contentTypeFor(extensionOf(file)),
      },
      cleanupPath: directory,
    };
  } catch (error) {
    await (deps.rm ?? rm)(directory, { recursive: true, force: true });
    throw error;
  }
}

/**
 * Resuelve cómo servir un vídeo social. Instagram se reproduce desde su CDN
 * con una URL temporal; TikTok se descarga a un directorio temporal porque su
 * CDN rechaza las peticiones directas. La caché evita repetir `yt-dlp` durante
 * diez minutos y los archivos temporales se borran al caducar.
 */
export async function resolveStreamSource(
  platform: SocialPlatform,
  url: string,
  deps: VideoStreamDeps = {},
): Promise<StreamSource | null> {
  const key = cacheKey(platform, url);
  const now = deps.now?.() ?? Date.now();
  const cached = cache.get(key);

  if (cached) {
    if (cached.expiresAt > now) {
      return cached.source;
    }

    cache.delete(key);
    await cleanupEntry(cached, deps);
  }

  try {
    if (platform === "instagram") {
      const source = await resolveRemote(platform, url, deps);

      if (!source) {
        return null;
      }

      if (cache.size >= MAX_CACHE_ENTRIES) {
        cache.clear();
      }

      cache.set(key, { source, expiresAt: now + CACHE_TTL_MS });

      return source;
    }

    const resolved = await resolveTikTokFile(url, deps);

    if (!resolved) {
      return null;
    }

    if (cache.size >= MAX_CACHE_ENTRIES) {
      cache.clear();
    }

    cache.set(key, {
      source: resolved.source,
      expiresAt: now + CACHE_TTL_MS,
      cleanupPath: resolved.cleanupPath,
    });

    return resolved.source;
  } catch {
    return null;
  }
}

/** Solo para pruebas y para limpiar la caché al cerrar el proceso. */
export async function resetVideoStreamCache(
  deps: VideoStreamDeps = {},
): Promise<void> {
  for (const entry of cache.values()) {
    await cleanupEntry(entry, deps);
  }

  cache.clear();
}
