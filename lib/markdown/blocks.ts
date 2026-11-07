import {
  frontmatterString,
  leadingFrontmatter,
  parseFrontmatter,
  type Frontmatter,
} from "@/lib/markdown/frontmatter";
import { headingInBody, resolveBlockTitle } from "@/lib/markdown/title";

export const MAX_MARKDOWN_BLOCKS = 50;

export type MarkdownBlock = {
  body: string;
  frontmatter: Frontmatter;
  title: string | null;
  heading: string | null;
};

export type MarkdownSplit = {
  blocks: MarkdownBlock[];
  truncated: boolean;
};

const HEADING = /^#{1,2}\s+\S/;

function fenceMarker(line: string): "`" | "~" | null {
  const trimmed = line.trimStart();

  if (trimmed.startsWith("```")) {
    return "`";
  }

  if (trimmed.startsWith("~~~")) {
    return "~";
  }

  return null;
}

function headingIndexes(lines: string[]): number[] {
  const indexes: number[] = [];
  let fence: "`" | "~" | null = null;

  for (let index = 0; index < lines.length; index += 1) {
    const marker = fenceMarker(lines[index]);

    if (marker) {
      if (fence === null) {
        fence = marker;
      } else if (fence === marker) {
        fence = null;
      }

      continue;
    }

    if (fence === null && HEADING.test(lines[index])) {
      indexes.push(index);
    }
  }

  return indexes;
}

function isSeparator(lines: string[], index: number): boolean {
  if (lines[index].trim() !== "---") {
    return false;
  }

  const previous = index === 0 ? "" : lines[index - 1].trim();
  const next = index === lines.length - 1 ? "" : lines[index + 1].trim();

  return previous === "" && next === "";
}

function makeBlock(raw: string, fallback: Frontmatter): MarkdownBlock | null {
  const parsed = parseFrontmatter(raw);
  const frontmatter = { ...fallback, ...parsed.values };
  const body = parsed.body.trim();

  if (!body) {
    return null;
  }

  return {
    body,
    frontmatter,
    title: resolveBlockTitle(frontmatter, body),
    heading: headingInBody(body),
  };
}

/**
 * Si justo antes de un encabezado hay un bloque `--- ... ---`, pertenece a esa
 * receta y no al final de la anterior.
 */
function frontmatterStartBefore(lines: string[], heading: number): number {
  let closing = heading - 1;

  while (closing >= 0 && lines[closing].trim() === "") {
    closing -= 1;
  }

  if (closing < 1 || lines[closing].trim() !== "---") {
    return heading;
  }

  for (let opening = closing - 1; opening >= 0; opening -= 1) {
    if (lines[opening].trim() === "---") {
      return opening;
    }
  }

  return heading;
}

function blocksFromHeadings(
  lines: string[],
  headingStarts: number[],
  fileFrontmatter: Frontmatter,
  allowFileFrontmatter: boolean,
): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  const starts = headingStarts.map((heading) =>
    Math.min(heading, frontmatterStartBefore(lines, heading)),
  );
  const preambleImage = firstMarkdownImage(
    lines.slice(0, headingStarts[0] ?? 0).join("\n"),
  );
  const fileCover = [
    "cover",
    "cover_image",
    "coverimage",
    "image",
    "image_url",
    "imageurl",
    "thumbnail",
    "thumbnail_url",
    "banner",
    "hero",
    "featured_image",
    "featured-image",
  ]
    .map((key) => frontmatterString(fileFrontmatter, key))
    .find((value) => Boolean(value));

  for (let index = 0; index < starts.length; index += 1) {
    const start = starts[index];
    const end = starts[index + 1] ?? lines.length;
    const raw = lines.slice(start, end).join("\n");
    const fallback: Frontmatter =
      index === 0 && allowFileFrontmatter ? { ...fileFrontmatter } : {};

    // Una imagen suelta antes del primer encabezado suele ser la portada de la
    // primera receta. Se usa solo si el frontmatter no declara otra.
    if (index === 0 && preambleImage && !fileCover) {
      fallback.cover = preambleImage;
    }

    const block = makeBlock(raw, fallback);

    if (block) {
      blocks.push(block);
    }
  }

  return blocks;
}

function blocksFromSeparators(
  lines: string[],
  fileFrontmatter: Frontmatter,
  allowFileFrontmatter: boolean,
): MarkdownBlock[] {
  const segments: string[][] = [];
  let current: string[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    if (isSeparator(lines, index)) {
      segments.push(current);
      current = [];
      continue;
    }

    current.push(lines[index]);
  }

  segments.push(current);

  return segments.flatMap((segment, index) => {
    const raw = segment.join("\n").trim();

    if (!raw) {
      return [];
    }

    const fallback =
      index === 0 && allowFileFrontmatter ? fileFrontmatter : {};
    const block = makeBlock(raw, fallback);

    return block ? [block] : [];
  });
}

/**
 * Divide un recetario markdown en bloques de receta. Los encabezados `#` y
 * `##` mandan cuando existen; si no, se usan separadores `---` rodeados de
 * líneas en blanco. El preámbulo anterior al primer encabezado se ignora.
 */
export function splitMarkdown(source: string): MarkdownSplit {
  const text = source
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .trim();

  if (!text) {
    return { blocks: [], truncated: false };
  }

  const fileFrontmatterRaw = leadingFrontmatter(text);
  const fileFrontmatter = fileFrontmatterRaw
    ? parseFrontmatter(text).values
    : {};
  const body = fileFrontmatterRaw
    ? parseFrontmatter(text).body
    : text;
  const lines = body.split("\n");
  const headingStarts = headingIndexes(lines);

  const found =
    headingStarts.length > 0
      ? blocksFromHeadings(
          lines,
          headingStarts,
          fileFrontmatter,
          Boolean(fileFrontmatterRaw),
        )
      : blocksFromSeparators(
          lines,
          fileFrontmatter,
          Boolean(fileFrontmatterRaw),
        );

  const truncated = found.length > MAX_MARKDOWN_BLOCKS;

  return {
    blocks: truncated ? found.slice(0, MAX_MARKDOWN_BLOCKS) : found,
    truncated,
  };
}

const MARKDOWN_IMAGE =
  /!\[[^\]]*\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+["'][^"']*["'])?\s*\)/;
const HTML_IMAGE = /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/i;
const HTML_SRCSET = /<img\b[^>]*\bsrcset\s*=\s*["']([^"']+)["'][^>]*>/i;
const REFERENCE_IMAGE = /!\[([^\]]*)\]\[([^\]]*)\]/;
const REFERENCE_DEFINITION =
  /^\s{0,3}\[([^\]]+)\]:\s*<?([^\s>]+)>?(?:\s+["'][^"']*["'])?\s*$/gm;
const SHORTCUT_IMAGE = /!\[([^\]]+)\](?!\()/;

function referenceDefinitions(body: string): Map<string, string> {
  const definitions = new Map<string, string>();

  for (const match of body.matchAll(REFERENCE_DEFINITION)) {
    const id = match[1].trim().toLowerCase();

    if (id && !definitions.has(id)) {
      definitions.set(id, match[2].trim());
    }
  }

  return definitions;
}

/**
 * Primer recurso de imagen del bloque: sintaxis markdown, etiqueta HTML o
 * referencia con definición. Las URLs con espacios deben ir entre `<>`.
 */
export function firstMarkdownImage(body: string): string | null {
  const inline = MARKDOWN_IMAGE.exec(body);

  if (inline) {
    return (inline[1] ?? inline[2] ?? "").trim() || null;
  }

  const html = HTML_IMAGE.exec(body);

  if (html) {
    return html[1].trim() || null;
  }

  const srcset = HTML_SRCSET.exec(body);

  if (srcset) {
    const first = srcset[1].split(",")[0]?.trim().split(/\s+/)[0];

    if (first) {
      return first;
    }
  }

  const reference = REFERENCE_IMAGE.exec(body);

  if (reference) {
    const id = (reference[2].trim() || reference[1].trim()).toLowerCase();
    const url = referenceDefinitions(body).get(id);

    if (url) {
      return url;
    }
  }

  const shortcut = SHORTCUT_IMAGE.exec(body);

  if (shortcut) {
    const url = referenceDefinitions(body).get(
      shortcut[1].trim().toLowerCase(),
    );

    if (url) {
      return url;
    }
  }

  return null;
}
