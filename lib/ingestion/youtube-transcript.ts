import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const YT_DLP_CANDIDATES = [
  process.env.YT_DLP_PATH,
  "/opt/homebrew/bin/yt-dlp",
  "/usr/local/bin/yt-dlp",
  "yt-dlp",
].filter((candidate): candidate is string => Boolean(candidate));
const EXTRA_PATH = "/opt/homebrew/bin:/usr/local/bin";
const YT_DLP =
  YT_DLP_CANDIDATES.find(
    (candidate) => candidate === "yt-dlp" || existsSync(candidate),
  ) ?? "yt-dlp";

/**
 * Algunas extensiones del editor (Console Ninja, instrumentadores) inyectan
 * `DYLD_INSERT_LIBRARIES` en el proceso de Node. Los hijos como `yt-dlp`
 * heredan la variable y dyld los mata al no poder cargar esa librería.
 */
export function childProcessEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: `${process.env.PATH ?? ""}:${EXTRA_PATH}`,
  };

  for (const key of [
    "DYLD_INSERT_LIBRARIES",
    "DYLD_LIBRARY_PATH",
    "DYLD_FRAMEWORK_PATH",
    "LD_PRELOAD",
  ]) {
    delete env[key];
  }

  return env;
}
export const MAX_TRANSCRIPT_CHARS = 160_000;
const MIN_SOURCE_CHARS = 40;
const MAX_TRACK_ATTEMPTS = 3;
const YT_DLP_TIMEOUT_MS = 120_000;

export type TranscriptSource = "manual" | "automatic" | "description" | "audio";

export type CaptionCandidate = {
  language: string;
  source: "manual" | "automatic";
};

export type TranscriptSegment = {
  /** Segundo del vídeo en el que empieza el subtítulo. */
  start: number;
  text: string;
};

export type TranscriptChapter = {
  title: string;
  text: string;
  /** Segundo del vídeo en el que empieza el capítulo. */
  startSeconds?: number;
};

export type YouTubeTranscript = {
  text: string;
  language: string;
  source: TranscriptSource;
  /** Solo se incluye cuando el vídeo trae capítulos utilizables. */
  chapters?: TranscriptChapter[];
  /** Subtítulos con su segundo de inicio, cuando la fuente los aporta. */
  segments?: TranscriptSegment[];
};

type YtDlpChapter = {
  start_time?: number | null;
  end_time?: number | null;
  title?: string | null;
};

export type YtDlpMetadata = {
  language?: string | null;
  description?: string | null;
  subtitles?: Record<string, unknown> | null;
  automatic_captions?: Record<string, unknown> | null;
  chapters?: YtDlpChapter[] | null;
};

export class YouTubeTranscriptError extends Error {
  readonly code:
    | "tool_missing"
    | "rate_limited"
    | "video_unavailable"
    | "no_captions"
    | "login_required"
    | "media_unavailable"
    | "transcription_failed"
    | "transcription_empty"
    | "failed";

  constructor(
    code: YouTubeTranscriptError["code"],
    options?: { cause?: unknown },
  ) {
    super(code, options);
    this.name = "YouTubeTranscriptError";
    this.code = code;
  }
}

const SPANISH = /^es(-|$)/i;
const ENGLISH = /^en(-|$)/i;
const ORIGINAL = /-orig$/i;

function isOriginal(language: string): boolean {
  return ORIGINAL.test(language);
}

function sourcePriority(language: string): number {
  return isOriginal(language) ? 0 : 1;
}

function languagePriority(
  language: string,
  videoLanguage: string | undefined,
): number {
  if (SPANISH.test(language)) {
    return 0;
  }

  if (ENGLISH.test(language)) {
    return 1;
  }

  if (
    videoLanguage &&
    language.toLowerCase() === videoLanguage.toLowerCase()
  ) {
    return 2;
  }

  return 3;
}

function collect(
  tracks: Record<string, unknown> | null | undefined,
  source: CaptionCandidate["source"],
): CaptionCandidate[] {
  return Object.keys(tracks ?? {}).map((language) => ({ language, source }));
}

/**
 * Devuelve todas las pistas ordenadas por fiabilidad. La primera posición son
 * las pistas originales (`*-orig`), que corresponden al audio real y no a una
 * traducción automática. El campo `language` de los metadatos no se usa como
 * primera opción porque YouTube lo detecta mal con frecuencia.
 */
export function pickCaptionCandidates(
  metadata: YtDlpMetadata,
): CaptionCandidate[] {
  const merged = new Map<string, CaptionCandidate>();

  for (const candidate of [
    ...collect(metadata.subtitles, "manual"),
    ...collect(metadata.automatic_captions, "automatic"),
  ]) {
    const key = candidate.language.toLowerCase();
    const existing = merged.get(key);

    if (!existing || (existing.source === "automatic" && candidate.source === "manual")) {
      merged.set(key, candidate);
    }
  }

  const videoLanguage = metadata.language ?? undefined;

  return [...merged.values()].sort(
    (a, b) =>
      sourcePriority(a.language) - sourcePriority(b.language) ||
      languagePriority(a.language, videoLanguage) -
        languagePriority(b.language, videoLanguage) ||
      (a.source === b.source ? 0 : a.source === "manual" ? -1 : 1) ||
      a.language.localeCompare(b.language),
  );
}

function cleanCaptionLine(line: string): string {
  return line
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function parseTimestamp(value: string): number | null {
  const match = value.match(/(\d{1,2}):(\d{2}):(\d{2})[.,](\d{3})/);

  if (!match) {
    return null;
  }

  const [, hours, minutes, seconds, millis] = match;

  return (
    Number(hours) * 3600 +
    Number(minutes) * 60 +
    Number(seconds) +
    Number(millis) / 1000
  );
}

/**
 * Convierte un WebVTT en segmentos con su segundo de inicio. Sirve para
 * alinear la transcripción con los capítulos del vídeo.
 */
export function parseVttSegments(raw: string): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  let start: number | null = null;
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join(" ").replace(/\s+/g, " ").trim();

    if (start !== null && text) {
      const last = segments[segments.length - 1];

      if (!last || last.text !== text) {
        segments.push({ start, text });
      }
    }

    buffer = [];
  };

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed) {
      flush();
      start = null;
      continue;
    }

    if (trimmed.includes("-->")) {
      flush();
      start = parseTimestamp(trimmed);
      continue;
    }

    if (trimmed.startsWith("WEBVTT")) continue;
    if (/^(Kind|Language|NOTE|STYLE|REGION)\b/.test(trimmed)) continue;
    if (/^\d+$/.test(trimmed)) continue;

    const clean = cleanCaptionLine(trimmed);

    if (clean) {
      buffer.push(clean);
    }
  }

  flush();

  return segments;
}

/**
 * Convierte un WebVTT en texto plano. Elimina cabeceras, tiempos, etiquetas
 * y líneas repetidas que genera la transcripción automática.
 */
export function parseVtt(raw: string): string {
  const lines = raw.split(/\r?\n/);
  const kept: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) continue;
    if (trimmed.startsWith("WEBVTT")) continue;
    if (/^(Kind|Language|NOTE|STYLE|REGION)\b/.test(trimmed)) continue;
    if (trimmed.includes("-->")) continue;
    if (/^\d+$/.test(trimmed)) continue;

    const clean = trimmed
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\s+/g, " ")
      .trim();

    if (!clean) continue;
    if (kept.length > 0 && kept[kept.length - 1] === clean) continue;

    kept.push(clean);
  }

  return kept.join(" ").replace(/\s+/g, " ").trim();
}

function errorText(error: unknown): string {
  const source = error as {
    stderr?: string | Buffer;
    stdout?: string | Buffer;
    message?: string;
  } | null;

  return [source?.stderr, source?.stdout, source?.message]
    .filter(Boolean)
    .map((value) => value!.toString())
    .join("\n");
}

export function classifyFailure(error: unknown): YouTubeTranscriptError {
  if ((error as NodeJS.ErrnoException | null)?.code === "ENOENT") {
    return new YouTubeTranscriptError("tool_missing", { cause: error });
  }

  const text = errorText(error);

  if (/429|too many requests/i.test(text)) {
    return new YouTubeTranscriptError("rate_limited", { cause: error });
  }

  if (
    /login required|please log in|checkpoint required|requires authentication|cookies/i.test(
      text,
    )
  ) {
    return new YouTubeTranscriptError("login_required", { cause: error });
  }

  if (
    /requested format not available|no video formats|ffmpeg|postprocessing/i.test(
      text,
    )
  ) {
    return new YouTubeTranscriptError("media_unavailable", { cause: error });
  }

  // YouTube pide iniciar sesión cuando sospecha un bot. No es que el vídeo
  // no exista: conviene reintentar más tarde, no mandar a pegar el texto.
  if (/not a bot|confirm you.re not a bot|sign in to confirm/i.test(text)) {
    return new YouTubeTranscriptError("rate_limited", { cause: error });
  }

  if (
    /private video|video unavailable|this video is unavailable|removed by the uploader|age-restricted|members-only|not available in your country/i.test(
      text,
    )
  ) {
    return new YouTubeTranscriptError("video_unavailable", { cause: error });
  }

  if (process.env.NODE_ENV !== "production") {
    const detail =
      text
        .split("\n")
        .map((line) => line.trim())
        .find((line) => /^ERROR|^WARNING/i.test(line)) ?? text;

    console.warn(`[transcript] yt-dlp falló: ${detail.slice(0, 300)}`);
  }

  return new YouTubeTranscriptError("failed", { cause: error });
}

export type TranscriptDeps = {
  /** Ejecutor inyectable para pruebas; por defecto usa `yt-dlp`. */
  run?: (args: string[]) => Promise<string>;
};

export async function runYtDlp(
  args: string[],
  run?: TranscriptDeps["run"],
  timeoutMs: number = YT_DLP_TIMEOUT_MS,
): Promise<string> {
  if (run) {
    return run(args);
  }

  try {
    const { stdout } = await execFileAsync(YT_DLP, args, {
      timeout: timeoutMs,
      maxBuffer: 20 * 1024 * 1024,
      env: childProcessEnv(),
    });

    return stdout;
  } catch (error) {
    throw classifyFailure(error);
  }
}

const CACHE_TTL_MS = 60 * 60 * 1000;
// Un fallo puede ser transitorio (YouTube pide login, una pista no responde).
// Cinco minutos bloqueaban los reintentos aunque el vídeo ya se pudiera leer.
const NEGATIVE_CACHE_TTL_MS = 30 * 1000;
const MAX_CACHE_ENTRIES = 50;
const cache = new Map<
  string,
  { value: YouTubeTranscript | null; expiresAt: number }
>();

export function clearYouTubeTranscriptCache(): void {
  cache.clear();
}

/**
 * Una descripción con hashtags, menciones, enlaces o emojis puede superar el
 * mínimo de caracteres sin contener ninguna receta. Solo se considera texto
 * aprovechable lo que queda al retirar ese ruido.
 */
function meaningfulDescription(text: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/www\.\S+/gi, " ")
    .replace(/[@#][\p{L}\p{N}._-]+/gu, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function fromDescription(metadata: YtDlpMetadata): YouTubeTranscript | null {
  const text = (metadata.description ?? "").trim();

  if (meaningfulDescription(text).length < MIN_SOURCE_CHARS) {
    return null;
  }

  return { text, language: "description", source: "description" };
}

type CaptionDownload = {
  text: string;
  segments: TranscriptSegment[];
};

function joinSegments(segments: TranscriptSegment[]): string {
  return segments
    .map((segment) => segment.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function downloadTrack(
  url: string,
  candidate: CaptionCandidate,
  run: TranscriptDeps["run"],
): Promise<CaptionDownload | null> {
  const directory = await mkdtemp(join(tmpdir(), "konda-yt-"));

  try {
    await runYtDlp(
      [
        "--skip-download",
        "--no-playlist",
        "--no-warnings",
        "--sub-format",
        "vtt",
        "--sub-langs",
        candidate.language,
        "-o",
        join(directory, "%(id)s.%(ext)s"),
        candidate.source === "automatic" ? "--write-auto-subs" : "--write-subs",
        url,
      ],
      run,
    );

    const files = await readdir(directory);
    const captionFile = files.find((file) => file.endsWith(".vtt"));

    if (!captionFile) {
      return null;
    }

    const raw = await readFile(join(directory, captionFile), "utf8");
    const segments = parseVttSegments(raw);
    const text = segments.length > 0 ? joinSegments(segments) : parseVtt(raw);

    return text.length >= MIN_SOURCE_CHARS ? { text, segments } : null;
  } catch (error) {
    if (error instanceof YouTubeTranscriptError) {
      throw error;
    }

    throw classifyFailure(error);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

const MIN_CHAPTER_CHARS = 400;

export function chaptersFromMetadata(
  metadata: YtDlpMetadata,
  segments: TranscriptSegment[],
): TranscriptChapter[] | undefined {
  type UsableChapter = { start_time: number; end_time: number; title: string };

  const raw = (metadata.chapters ?? []).filter(
    (chapter): chapter is UsableChapter =>
      typeof chapter.start_time === "number" &&
      typeof chapter.end_time === "number" &&
      typeof chapter.title === "string" &&
      chapter.title.trim().length > 0,
  );

  if (raw.length < 2 || segments.length === 0) {
    return undefined;
  }

  const sorted = [...raw].sort((a, b) => a.start_time - b.start_time);

  const chapters = sorted
    .map((chapter, index) => {
      const next = sorted[index + 1];
      const end = next ? next.start_time : chapter.end_time;
      const text = segments
        .filter(
          (segment) =>
            segment.start >= chapter.start_time && segment.start < end,
        )
        .map((segment) => segment.text)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      return {
        title: chapter.title.trim(),
        text,
        startSeconds: chapter.start_time,
      };
    })
    .filter((chapter) => chapter.text.length > 0);

  if (chapters.length < 2) {
    return undefined;
  }

  // Los capítulos muy cortos suelen ser introducciones o transiciones: se
  // acumulan en el siguiente para no perder su texto ni crear unidades vacías.
  const merged: TranscriptChapter[] = [];

  for (const chapter of chapters) {
    const previous = merged[merged.length - 1];

    if (previous && chapter.text.length < MIN_CHAPTER_CHARS) {
      previous.text = `${previous.text} ${chapter.text}`.trim();
      continue;
    }

    merged.push({ ...chapter });
  }

  if (merged.length >= 2 && merged[0].text.length < MIN_CHAPTER_CHARS) {
    merged[1].text = `${merged[0].text} ${merged[1].text}`.trim();
    merged[1].startSeconds = merged[0].startSeconds ?? merged[1].startSeconds;
    merged.shift();
  }

  return merged.length >= 2 ? merged : undefined;
}

async function fetchUncached(
  url: string,
  run?: TranscriptDeps["run"],
): Promise<YouTubeTranscript | null> {
  let metadataRaw: string;

  try {
    metadataRaw = await runYtDlp(
      ["--dump-json", "--skip-download", "--no-playlist", url],
      run,
    );
  } catch (error) {
    throw error instanceof YouTubeTranscriptError
      ? error
      : classifyFailure(error);
  }

  let metadata: YtDlpMetadata;

  try {
    const jsonLine = metadataRaw
      .split("\n")
      .find((line) => line.trim().startsWith("{"));

    if (!jsonLine) {
      throw new Error("sin_metadata");
    }

    metadata = JSON.parse(jsonLine) as YtDlpMetadata;
  } catch (error) {
    throw new YouTubeTranscriptError("failed", { cause: error });
  }

  const candidates = pickCaptionCandidates(metadata);
  let sawRateLimit = false;

  for (const candidate of candidates.slice(0, MAX_TRACK_ATTEMPTS)) {
    try {
      const download = await downloadTrack(url, candidate, run);

      if (download) {
        const chapters = chaptersFromMetadata(metadata, download.segments);

        return {
          text: download.text,
          language: candidate.language,
          source: candidate.source,
          segments: download.segments,
          ...(chapters ? { chapters } : {}),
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

      throw error;
    }
  }

  const description = fromDescription(metadata);

  if (description) {
    return description;
  }

  if (sawRateLimit) {
    throw new YouTubeTranscriptError("rate_limited", {
      cause: new Error("pistas_agotadas"),
    });
  }

  return null;
}

export async function fetchYouTubeTranscript(
  url: string,
  deps: TranscriptDeps = {},
): Promise<YouTubeTranscript | null> {
  const cached = cache.get(url);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const value = await fetchUncached(url, deps.run);

  cache.set(url, {
    value,
    expiresAt: Date.now() + (value ? CACHE_TTL_MS : NEGATIVE_CACHE_TTL_MS),
  });

  if (cache.size > MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }

  return value;
}
