import {
  coverExtensionFor,
  downloadCoverImage,
  normalizeCoverContentType,
  sniffCoverContentType,
  type CoverImageFile,
} from "@/lib/media/cover-storage";

export const MAX_MARKDOWN_IMAGE_BYTES = 2 * 1024 * 1024;

const DATA_URI =
  /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=_\-\s]+)$/i;
const INLINE_IMAGE =
  /^!\[[^\]]*\]\(\s*(?:<([^>]+)>|([^)\s]+))(?:\s+["'][^"']*["'])?\s*\)$/;
const HTML_IMAGE = /^<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>$/i;

/**
 * Un frontmatter puede contener la URL pelada o el propio markdown de la
 * imagen (`cover: ![portada](https://...)`). Se aceptan ambas formas.
 */
function unwrapImageReference(raw: string): string {
  const value = raw
    .trim()
    .replace(/&amp;/gi, "&")
    .replace(/&#0*38;/g, "&")
    .replace(/&quot;/gi, '"');
  const markdown = INLINE_IMAGE.exec(value);

  if (markdown) {
    return (markdown[1] ?? markdown[2] ?? "").trim();
  }

  const html = HTML_IMAGE.exec(value);

  if (html) {
    return html[1].trim();
  }

  const angle = /^<([^>]+)>$/.exec(value);

  if (angle) {
    return angle[1].trim();
  }

  return value;
}

function base64Bytes(raw: string): Buffer {
  const normalized = raw
    .replace(/\s+/g, "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  return Buffer.from(normalized, "base64");
}

function fromDataUri(raw: string): CoverImageFile | null {
  const match = DATA_URI.exec(raw.trim());

  if (!match) {
    return null;
  }

  const declared = normalizeCoverContentType(match[1]);

  if (!declared) {
    return null;
  }

  const bytes = base64Bytes(match[2]);

  if (bytes.byteLength === 0 || bytes.byteLength > MAX_MARKDOWN_IMAGE_BYTES) {
    return null;
  }

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);

  const sniffed = sniffCoverContentType(copy);
  const contentType = sniffed ?? declared;

  return {
    bytes: copy.buffer,
    contentType,
    extension: coverExtensionFor(contentType),
  };
}

/**
 * Resuelve la imagen de portada de un bloque: acepta una URL pública (https o
 * http antiguo) o una data URI de un formato de imagen admitido, y aplica los
 * mismos límites que las portadas normales.
 */
export async function resolveMarkdownImage(
  raw: string | null | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<CoverImageFile | null> {
  const value = raw ? unwrapImageReference(raw) : "";

  if (!value) {
    return null;
  }

  if (value.toLowerCase().startsWith("data:")) {
    return fromDataUri(value);
  }

  return downloadCoverImage(value, fetchImpl, { allowHttp: true });
}
