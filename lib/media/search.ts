const OPENVERSE_IMAGES_URL = "https://api.openverse.org/v1/images/";

/** Licencias que permiten reutilizar la imagen, también con atribución. */
export const OPEN_LICENSES = ["cc0", "pdm", "by", "by-sa"] as const;
export type OpenLicense = (typeof OPEN_LICENSES)[number];

export const MAX_IMAGE_CANDIDATES = 6;
const SECOND_QUERY_THRESHOLD = 3;
const SEARCH_TIMEOUT_MS = 8_000;

export type ImageCandidate = {
  id: string;
  title: string;
  thumbnailUrl: string;
  imageUrl: string;
  author: string;
  authorUrl: string | null;
  license: OpenLicense;
  licenseUrl: string;
  sourceUrl: string;
  width: number | null;
  height: number | null;
};

type OpenverseImage = {
  id?: unknown;
  title?: unknown;
  url?: unknown;
  thumbnail?: unknown;
  creator?: unknown;
  creator_url?: unknown;
  license?: unknown;
  license_url?: unknown;
  foreign_landing_url?: unknown;
  width?: unknown;
  height?: unknown;
};

type OpenverseResponse = {
  results?: unknown;
};

type SearchOptions = {
  fetchImpl?: typeof fetch;
  limit?: number;
};

export function isOpenLicense(value: unknown): value is OpenLicense {
  return (
    typeof value === "string" &&
    (OPEN_LICENSES as readonly string[]).includes(value)
  );
}

function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  try {
    const url = new URL(value.trim());

    return url.protocol === "https:" && !url.username && !url.password
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function text(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed ? trimmed : null;
}

function dimension(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : null;
}

/**
 * Normaliza un resultado de Openverse. Se descarta cualquier imagen cuya
 * licencia no sea abierta o cuyas URL no sean `https`, para no depender de
 * enlaces inseguros ni de derechos desconocidos.
 */
export function parseOpenverseImage(raw: unknown): ImageCandidate | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const image = raw as OpenverseImage;
  const id = text(image.id);
  const author = text(image.creator);
  const imageUrl = httpsUrl(image.url);
  const thumbnailUrl = httpsUrl(image.thumbnail) ?? imageUrl;
  const sourceUrl = httpsUrl(image.foreign_landing_url);
  const licenseUrl = httpsUrl(image.license_url);

  if (
    !id ||
    !author ||
    !imageUrl ||
    !thumbnailUrl ||
    !sourceUrl ||
    !licenseUrl ||
    !isOpenLicense(image.license)
  ) {
    return null;
  }

  const title = text(image.title) ?? sourceUrl;

  return {
    id,
    title,
    thumbnailUrl,
    imageUrl,
    author,
    authorUrl: httpsUrl(image.creator_url),
    license: image.license,
    licenseUrl,
    sourceUrl,
    width: dimension(image.width),
    height: dimension(image.height),
  };
}

async function requestOpenverse(
  query: string,
  fetchImpl: typeof fetch,
  limit: number,
): Promise<ImageCandidate[]> {
  const url = new URL(OPENVERSE_IMAGES_URL);

  url.searchParams.set("q", query);
  url.searchParams.set("license", OPEN_LICENSES.join(","));
  url.searchParams.set("page_size", String(limit));
  url.searchParams.set("mature", "false");

  const response = await fetchImpl(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Konda/0.1 (recetas)",
    },
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`openverse_${response.status}`);
  }

  const payload = (await response.json()) as OpenverseResponse;

  if (!Array.isArray(payload.results)) {
    return [];
  }

  return payload.results
    .map(parseOpenverseImage)
    .filter((candidate): candidate is ImageCandidate => candidate !== null)
    .slice(0, limit);
}

function uniqueCandidates(
  candidates: ImageCandidate[],
  limit: number,
): ImageCandidate[] {
  const seen = new Set<string>();

  return candidates
    .filter((candidate) => {
      if (seen.has(candidate.id)) {
        return false;
      }

      seen.add(candidate.id);
      return true;
    })
    .slice(0, limit);
}

/**
 * Busca imágenes del plato en Openverse. Si la primera consulta devuelve menos
 * de tres resultados se repite con el ingrediente principal. Un fallo del
 * servicio devuelve una lista vacía: la receta siempre se puede guardar sin
 * portada.
 */
export async function searchRecipeImages(
  input: { title: string; mainIngredient?: string | null },
  options: SearchOptions = {},
): Promise<ImageCandidate[]> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const limit = Math.min(
    MAX_IMAGE_CANDIDATES,
    Math.max(1, options.limit ?? MAX_IMAGE_CANDIDATES),
  );
  const title = input.title.trim();

  if (!title) {
    return [];
  }

  let first: ImageCandidate[] = [];

  try {
    first = await requestOpenverse(title, fetchImpl, limit);
  } catch {
    return [];
  }

  if (first.length >= SECOND_QUERY_THRESHOLD) {
    return uniqueCandidates(first, limit);
  }

  const ingredient = input.mainIngredient?.trim();

  if (!ingredient) {
    return uniqueCandidates(first, limit);
  }

  try {
    const second = await requestOpenverse(
      `${title} ${ingredient}`,
      fetchImpl,
      limit,
    );

    return uniqueCandidates([...first, ...second], limit);
  } catch {
    // La primera consulta sirvió; el fallo de la segunda no la invalida.
    return uniqueCandidates(first, limit);
  }
}

/** Recupera un candidato por su identificador para validarlo antes de guardar. */
export async function fetchImageCandidate(
  id: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ImageCandidate | null> {
  if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) {
    return null;
  }

  const url = new URL(`${OPENVERSE_IMAGES_URL}${encodeURIComponent(id)}/`);

  try {
    const response = await fetchImpl(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "Konda/0.1 (recetas)",
      },
      signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return null;
    }

    return parseOpenverseImage(await response.json());
  } catch {
    return null;
  }
}
