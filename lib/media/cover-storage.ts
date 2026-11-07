export const MAX_COVER_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const DOWNLOAD_TIMEOUT_MS = 10_000;
const ACCEPT_TYPES = "image/jpeg, image/png, image/webp, image/avif, image/gif";
const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 Konda/1.0";

const COVER_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
} as const;

export type CoverContentType = keyof typeof COVER_TYPES;

export type CoverExtension = (typeof COVER_TYPES)[CoverContentType];

export type CoverImageFile = {
  bytes: ArrayBuffer;
  contentType: CoverContentType;
  extension: CoverExtension;
};

const CONTENT_TYPE_ALIASES: Record<string, CoverContentType> = {
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
  "image/x-png": "image/png",
};

const EXTENSION_TYPES: Record<string, CoverContentType> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
};

/** Normaliza el tipo declarado y descarta los que no sabemos guardar. */
export function normalizeCoverContentType(
  raw: string | null | undefined,
): CoverContentType | null {
  if (!raw) {
    return null;
  }

  const value = raw.split(";")[0]?.trim().toLowerCase();

  if (!value) {
    return null;
  }

  const normalized = CONTENT_TYPE_ALIASES[value] ?? value;

  return normalized in COVER_TYPES
    ? (normalized as CoverContentType)
    : null;
}

export function coverExtensionFor(
  contentType: CoverContentType,
): CoverExtension {
  return COVER_TYPES[contentType];
}

export function contentTypeForCoverExtension(
  extension: string,
): CoverContentType | null {
  return EXTENSION_TYPES[extension.trim().toLowerCase()] ?? null;
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, end));
}

/**
 * Reconoce el formato por los primeros bytes. Sirve para hosts que devuelven
 * `application/octet-stream` o un tipo genérico, y para no fiarse de una
 * extensión que no coincide con el contenido.
 */
export function sniffCoverContentType(
  bytes: Uint8Array,
): CoverContentType | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }

  if (bytes.length >= 4 && ascii(bytes, 0, 4) === "GIF8") {
    return "image/gif";
  }

  if (
    bytes.length >= 12 &&
    ascii(bytes, 0, 4) === "RIFF" &&
    ascii(bytes, 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  if (
    bytes.length >= 12 &&
    ascii(bytes, 4, 8) === "ftyp" &&
    (ascii(bytes, 8, 12) === "avif" || ascii(bytes, 8, 12) === "avis")
  ) {
    return "image/avif";
  }

  return null;
}

function isPrivateIpv4(host: string): boolean {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);

  if (!match) {
    return false;
  }

  const [a, b] = match.slice(1).map(Number);

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
}

function isPrivateHost(host: string): boolean {
  const normalised = host.toLowerCase().replace(/^\[|\]$/g, "");

  return (
    normalised === "localhost" ||
    normalised.endsWith(".localhost") ||
    normalised.endsWith(".local") ||
    normalised === "::1" ||
    normalised.startsWith("fc") ||
    normalised.startsWith("fd") ||
    normalised.startsWith("fe8") ||
    normalised.startsWith("fe9") ||
    normalised.startsWith("fea") ||
    normalised.startsWith("feb") ||
    isPrivateIpv4(normalised)
  );
}

/**
 * Solo se descargan imágenes de hosts públicos y sin credenciales. Por defecto
 * exige `https`; las imágenes declaradas en un markdown pueden venir de un
 * `http` antiguo y se resuelven con `allowHttp`.
 */
export function publicImageUrl(
  value: string | URL,
  allowHttp = false,
): URL | null {
  try {
    const raw =
      typeof value === "string" && value.trim().startsWith("//")
        ? `https:${value.trim()}`
        : value;
    const url = raw instanceof URL ? raw : new URL(raw);
    const allowed =
      url.protocol === "https:" || (allowHttp && url.protocol === "http:");

    if (!allowed || url.username || url.password) {
      return null;
    }

    if (isPrivateHost(url.hostname)) {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}

/** Solo se descargan imágenes `https` de hosts públicos y sin credenciales. */
export function publicHttpsUrl(value: string | URL): URL | null {
  return publicImageUrl(value, false);
}

async function fetchFollowingRedirects(
  initial: URL,
  fetchImpl: typeof fetch,
  allowHttp: boolean,
): Promise<Response | null> {
  let current = initial;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const response = await fetchImpl(current, {
      headers: { Accept: ACCEPT_TYPES, "User-Agent": USER_AGENT },
      redirect: "manual",
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      const next = location
        ? publicImageUrl(new URL(location, current), allowHttp)
        : null;

      if (!next) {
        return null;
      }

      current = next;
      continue;
    }

    return response;
  }

  return null;
}

/**
 * Descarga la imagen original con límites de tiempo, tamaño, tipo y host.
 * Devuelve `null` ante cualquier anomalía para que la receta pueda guardarse
 * sin portada.
 */
export async function downloadCoverImage(
  rawUrl: string,
  fetchImpl: typeof fetch = fetch,
  options: { allowHttp?: boolean } = {},
): Promise<CoverImageFile | null> {
  const url = publicImageUrl(rawUrl, options.allowHttp ?? false);

  if (!url) {
    return null;
  }

  try {
    const response = await fetchFollowingRedirects(
      url,
      fetchImpl,
      options.allowHttp ?? false,
    );

    if (!response?.ok) {
      return null;
    }

    const declaredSize = Number(response.headers.get("content-length"));

    if (Number.isFinite(declaredSize) && declaredSize > MAX_COVER_BYTES) {
      return null;
    }

    const declaredType = normalizeCoverContentType(
      response.headers.get("content-type"),
    );
    const bytes = await response.arrayBuffer();

    if (bytes.byteLength === 0 || bytes.byteLength > MAX_COVER_BYTES) {
      return null;
    }

    const sniffed = sniffCoverContentType(new Uint8Array(bytes));
    const contentType = sniffed ?? declaredType;

    if (!contentType) {
      return null;
    }

    return {
      bytes,
      contentType,
      extension: coverExtensionFor(contentType),
    };
  } catch {
    return null;
  }
}
