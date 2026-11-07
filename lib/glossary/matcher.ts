import type { Locale } from "@/lib/i18n/config";
import {
  GLOSSARY_ENTRIES,
  GLOSSARY_PROTECTED_PHRASES,
  type GlossaryEntry,
} from "@/lib/glossary/catalog";

export type GlossarySegment = {
  text: string;
  entry?: GlossaryEntry;
};

type Token = {
  value: string;
  start: number;
  end: number;
};

type IndexEntry = {
  entry: GlossaryEntry;
  tokenCount: number;
};

type GlossaryIndex = {
  byKey: Map<string, IndexEntry>;
  maxTokens: number;
};

const TOKEN_PATTERN = /[\p{L}\p{N}]+/gu;
const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"'`)\]]+/giu;
const EMAIL_PATTERN =
  /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu;
const BOUNDARY_PATTERN = /[\p{L}\p{N}_'’-]/u;
const PHRASE_GAP_PATTERN = /^[\s_-]*$/;

const indexes = new Map<Locale, GlossaryIndex>();

/** Normaliza para comparar y buscar: minúsculas y sin acentos. */
export function normalizeGlossaryText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];

  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const start = match.index;

    tokens.push({
      value: normalizeGlossaryText(match[0]),
      start,
      end: start + match[0].length,
    });
  }

  return tokens;
}

function phraseKey(phrase: string): string[] {
  return tokenize(phrase).map((token) => token.value);
}

function buildIndex(): GlossaryIndex {
  const byKey = new Map<string, IndexEntry>();
  let maxTokens = 0;

  for (const entry of GLOSSARY_ENTRIES) {
    const phrases = new Set<string>();

    for (const locale of ["es", "en"] as const) {
      phrases.add(entry.term[locale]);
      for (const alias of entry.aliases[locale]) {
        phrases.add(alias);
      }
    }

    for (const phrase of phrases) {
      const tokens = phraseKey(phrase);

      if (tokens.length === 0) {
        continue;
      }

      const key = tokens.join(" ");

      if (!byKey.has(key)) {
        byKey.set(key, { entry, tokenCount: tokens.length });
      }

      maxTokens = Math.max(maxTokens, tokens.length);
    }
  }

  return { byKey, maxTokens };
}

/**
 * El índice incluye ambos idiomas del catálogo: una receta en español debe
 * anotarse aunque la interfaz esté en inglés. Se cachea por locale para no
 * reconstruirlo en cada render.
 */
export function getGlossaryIndex(locale: Locale): GlossaryIndex {
  const cached = indexes.get(locale);

  if (cached) {
    return cached;
  }

  const index = buildIndex();
  indexes.set(locale, index);

  return index;
}

type Range = { start: number; end: number };

function protectedPhraseRanges(text: string, tokens: Token[]): Range[] {
  const ranges: Range[] = [];

  for (const phrase of GLOSSARY_PROTECTED_PHRASES) {
    const key = phraseKey(phrase);

    if (key.length === 0) {
      continue;
    }

    for (let position = 0; position <= tokens.length - key.length; position += 1) {
      let matches = true;

      for (let offset = 0; offset < key.length; offset += 1) {
        if (tokens[position + offset].value !== key[offset]) {
          matches = false;
          break;
        }
      }

      if (!matches) {
        continue;
      }

      for (let offset = 0; offset < key.length - 1; offset += 1) {
        const gap = text.slice(
          tokens[position + offset].end,
          tokens[position + offset + 1].start,
        );

        if (!PHRASE_GAP_PATTERN.test(gap)) {
          matches = false;
          break;
        }
      }

      if (!matches) {
        continue;
      }

      ranges.push({
        start: tokens[position].start,
        end: tokens[position + key.length - 1].end,
      });
    }
  }

  return ranges;
}

function protectedRanges(text: string, tokens: Token[]): Range[] {
  const ranges: Range[] = [];

  for (const pattern of [URL_PATTERN, EMAIL_PATTERN]) {
    for (const match of text.matchAll(pattern)) {
      const start = match.index;
      ranges.push({ start, end: start + match[0].length });
    }
  }

  ranges.push(...protectedPhraseRanges(text, tokens));

  return ranges;
}

function isProtected(position: number, ranges: Range[]): boolean {
  return ranges.some(
    (range) => position >= range.start && position < range.end,
  );
}

function hasBlockedBoundary(
  text: string,
  start: number,
  end: number,
): boolean {
  const before = start > 0 ? text[start - 1] : "";
  const after = end < text.length ? text[end] : "";

  return BOUNDARY_PATTERN.test(before) || BOUNDARY_PATTERN.test(after);
}

function onlyWhitespace(value: string): boolean {
  return /^\s+$/.test(value);
}

/**
 * Anota las coincidencias del catálogo conservando el texto original. La
 * coincidencia más larga gana y los rangos ocupados no se vuelven a anotar.
 */
export function annotateText(
  text: string,
  locale: Locale,
): GlossarySegment[] {
  if (text.length === 0) {
    return [];
  }

  const index = getGlossaryIndex(locale);
  const tokens = tokenize(text);
  const ranges = protectedRanges(text, tokens);
  const occupied = new Uint8Array(tokens.length);
  const matches: Array<{ start: number; end: number; entry: GlossaryEntry }> =
    [];

  for (let position = 0; position < tokens.length; position += 1) {
    if (occupied[position] || isProtected(tokens[position].start, ranges)) {
      continue;
    }

    const maxLength = Math.min(
      index.maxTokens,
      tokens.length - position,
    );

    for (let length = maxLength; length >= 1; length -= 1) {
      let blocked = false;

      for (let offset = 0; offset < length; offset += 1) {
        if (isProtected(tokens[position + offset].start, ranges)) {
          blocked = true;
          break;
        }
      }

      if (blocked) {
        continue;
      }

      let contiguous = true;

      for (let offset = 0; offset < length - 1; offset += 1) {
        const gap = text.slice(
          tokens[position + offset].end,
          tokens[position + offset + 1].start,
        );

        if (!onlyWhitespace(gap)) {
          contiguous = false;
          break;
        }
      }

      if (!contiguous) {
        continue;
      }

      const key = tokens
        .slice(position, position + length)
        .map((token) => token.value)
        .join(" ");
      const hit = index.byKey.get(key);

      if (!hit) {
        continue;
      }

      const matchStart = tokens[position].start;
      const matchEnd = tokens[position + length - 1].end;

      if (hasBlockedBoundary(text, matchStart, matchEnd)) {
        continue;
      }

      matches.push({
        start: matchStart,
        end: matchEnd,
        entry: hit.entry,
      });

      for (let offset = 0; offset < length; offset += 1) {
        occupied[position + offset] = 1;
      }

      position += length - 1;
      break;
    }
  }

  const segments: GlossarySegment[] = [];
  let cursor = 0;

  for (const match of matches) {
    if (match.start > cursor) {
      segments.push({ text: text.slice(cursor, match.start) });
    }

    segments.push({
      text: text.slice(match.start, match.end),
      entry: match.entry,
    });
    cursor = match.end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor) });
  }

  return segments;
}
