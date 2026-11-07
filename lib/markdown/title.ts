import { createHash } from "node:crypto";
import {
  frontmatterString,
  type Frontmatter,
} from "@/lib/markdown/frontmatter";

export const MAX_TITLE_LENGTH = 160;

const HEADING = /^#{1,2}\s+(.+?)\s*$/;
const MARKDOWN_PREFIX = /^\s*(?:#{1,6}\s*|[-*+]\s+|>\s*)/;

export function headingInBody(body: string): string | null {
  for (const line of body.split("\n")) {
    const match = HEADING.exec(line);

    if (match) {
      return cleanTitle(match[1]);
    }
  }

  return null;
}

function cleanTitle(raw: string): string {
  return raw
    .replace(/\s+#+\s*$/, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .trim()
    .slice(0, MAX_TITLE_LENGTH);
}

function firstContentLine(body: string): string | null {
  for (const line of body.split("\n")) {
    const value = line.replace(MARKDOWN_PREFIX, "").trim();

    if (value) {
      return cleanTitle(value);
    }
  }

  return null;
}

/**
 * Prioriza el título del frontmatter, después el encabezado del bloque y,
 * por último, la primera línea con contenido. Nunca inventa un título.
 */
export function resolveBlockTitle(
  frontmatter: Frontmatter,
  body: string,
): string | null {
  return (
    frontmatterString(frontmatter, "title") ??
    headingInBody(body) ??
    firstContentLine(body)
  );
}

export function normalizeContent(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim()
    .toLowerCase();
}

/** Huella estable del título y el cuerpo para no reimportar duplicados. */
export function contentHash(title: string, body: string): string {
  const normalized = `${normalizeContent(title)}\n---\n${normalizeContent(body)}`;

  return createHash("sha256").update(normalized).digest("hex");
}
