import {
  MAX_TRANSCRIPT_CHARS,
  type TranscriptChapter,
  type TranscriptSegment,
} from "@/lib/ingestion/youtube-transcript";

export const MAX_EXTRACTION_UNITS = 12;
export const CHUNK_CHARS = 14_000;
export const CHUNK_OVERLAP = 800;

export type ExtractionUnit = {
  index: number;
  title?: string;
  text: string;
};

export type ExtractionPlan = {
  units: ExtractionUnit[];
  truncated: boolean;
};

type TranscriptForPlan = {
  text: string;
  chapters?: TranscriptChapter[];
  segments?: TranscriptSegment[];
};

/**
 * Punto de corte de frase más cercano al final de la ventana. Si no hay uno
 * razonable se corta por longitud para no devolver fragmentos diminutos.
 */
function sentenceBoundary(text: string): number {
  const minimum = Math.floor(text.length * 0.55);
  let boundary = -1;

  for (const match of text.matchAll(/[.!?…](?=\s)|\n/g)) {
    const index = match.index ?? 0;

    if (index >= minimum) {
      boundary = index + match[0].length;
    }
  }

  return boundary > minimum ? boundary : -1;
}

function splitIntoChunks(text: string): string[] {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + CHUNK_CHARS, text.length);

    if (end < text.length) {
      const boundary = sentenceBoundary(text.slice(start, end));

      if (boundary > 0) {
        end = start + boundary;
      }
    }

    const chunk = text.slice(start, end).trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= text.length) {
      break;
    }

    start = Math.max(end - CHUNK_OVERLAP, start + 1);
  }

  return chunks;
}

/**
 * Une las unidades más pequeñas hasta respetar el máximo. Se fusionan las
 * parejas adyacentes de menor longitud para repartir el trabajo.
 */
function compactChunks(chunks: string[]): string[] {
  const result = [...chunks];

  while (result.length > MAX_EXTRACTION_UNITS) {
    let target = 0;
    let smallest = Number.POSITIVE_INFINITY;

    for (let index = 0; index < result.length - 1; index += 1) {
      const combined = result[index].length + result[index + 1].length;

      if (combined < smallest) {
        smallest = combined;
        target = index;
      }
    }

    result.splice(
      target,
      2,
      `${result[target]}\\n\\n${result[target + 1]}`,
    );
  }

  return result;
}

function formatTimestamp(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");

  return hours > 0 ? `${hours}:${mm}:${ss}` : `${minutes}:${ss}`;
}

/**
 * Devuelve la transcripción con cada segmento prefijado por su marca de tiempo
 * absoluta (`[m:ss]` o `[h:mm:ss]`). El modelo lee la marca más cercana para
 * devolver el segundo de inicio de cada paso.
 */
export function timestampedTranscriptText(
  segments: TranscriptSegment[],
): string {
  return segments
    .map((segment) => `[${formatTimestamp(segment.start)}] ${segment.text}`)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function unitsFromChapters(
  chapters: TranscriptChapter[],
  segments?: TranscriptSegment[],
): ExtractionUnit[] {
  return chapters
    .map((chapter, index) => {
      const next = chapters[index + 1];
      const end = next?.startSeconds ?? Number.POSITIVE_INFINITY;
      const start = chapter.startSeconds ?? 0;
      const text = segments
        ? segments
            .filter(
              (segment) => segment.start >= start && segment.start < end,
            )
            .map((segment) => `[${formatTimestamp(segment.start)}] ${segment.text}`)
            .join(" ")
            .replace(/\s+/g, " ")
            .trim()
        : chapter.text.trim();

      return { index, title: chapter.title, text };
    })
    .filter((unit) => unit.text.length > 0)
    .map((unit, index) => ({ ...unit, index }));
}

/**
 * Decide en cuántas unidades se procesa una transcripción. Los capítulos del
 * vídeo mandan cuando existen; si no, se trocea respetando frases y con
 * solape para no perder una receta que cruce dos fragmentos.
 */
export function planExtractionUnits(
  transcript: TranscriptForPlan,
): ExtractionPlan {
  const segments = transcript.segments ?? [];
  const hasTimestamps = segments.length > 0;
  const plainText = transcript.text.trim();
  const text = hasTimestamps ? timestampedTranscriptText(segments) : plainText;

  if (!text) {
    return { units: [], truncated: false };
  }

  const truncated = text.length > MAX_TRANSCRIPT_CHARS;
  const usable = truncated ? text.slice(0, MAX_TRANSCRIPT_CHARS) : text;

  const chapters = transcript.chapters ?? [];
  const chaptersTotal = chapters.reduce(
    (total, chapter) => total + chapter.text.length,
    0,
  );

  if (
    !truncated &&
    chapters.length >= 2 &&
    chaptersTotal >= plainText.length * 0.9
  ) {
    return {
      units: unitsFromChapters(chapters, hasTimestamps ? segments : undefined).map(
        (unit, index) => ({
          ...unit,
          index,
        }),
      ),
      truncated,
    };
  }

  const chunks = compactChunks(splitIntoChunks(usable));

  return {
    units: chunks.map((chunk, index) => ({ index, text: chunk })),
    truncated,
  };
}
