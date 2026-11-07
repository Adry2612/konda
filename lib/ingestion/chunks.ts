import {
  MAX_TRANSCRIPT_CHARS,
  type TranscriptChapter,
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

function unitsFromChapters(chapters: TranscriptChapter[]): ExtractionUnit[] {
  return chapters
    .map((chapter, index) => ({
      index,
      title: chapter.title,
      text: chapter.text.trim(),
    }))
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
  const text = transcript.text.trim();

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
    chaptersTotal >= text.length * 0.9
  ) {
    return {
      units: unitsFromChapters(chapters).map((unit, index) => ({
        ...unit,
        index,
      })),
      truncated,
    };
  }

  const chunks = compactChunks(splitIntoChunks(usable));

  return {
    units: chunks.map((chunk, index) => ({ index, text: chunk })),
    truncated,
  };
}
