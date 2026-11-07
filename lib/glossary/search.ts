import type { GlossaryEntry, GlossaryEntryType } from "./catalog";
import { normalizeGlossaryText } from "./matcher";

export type GlossaryFilter = "all" | GlossaryEntryType;

export type GlossaryQuery = {
  q: string;
  type: GlossaryFilter;
};

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isFilter(value: string | undefined): value is GlossaryFilter {
  return value === "all" || value === "vocabulary" || value === "technique";
}

export function parseGlossaryQuery(params: RawParams): GlossaryQuery {
  const type = first(params.type);

  return {
    q: (first(params.q) ?? "").trim().slice(0, 120),
    type: isFilter(type) ? type : "all",
  };
}

/**
 * Busca en el término, los alias y la definición del idioma activo, y también
 * en los términos de ambos idiomas para que una receta en español se encuentre
 * aunque la interfaz esté en inglés.
 */
export function filterGlossary(
  entries: readonly GlossaryEntry[],
  query: GlossaryQuery,
  locale: "es" | "en",
): GlossaryEntry[] {
  const needle = normalizeGlossaryText(query.q);
  const filtered = entries.filter((entry) => {
    if (query.type !== "all" && entry.type !== query.type) {
      return false;
    }

    if (!needle) {
      return true;
    }

    const haystack = [
      entry.term.es,
      entry.term.en,
      ...entry.aliases.es,
      ...entry.aliases.en,
      entry.definition[locale],
    ]
      .map(normalizeGlossaryText)
      .join(" ");

    return haystack.includes(needle);
  });

  return filtered.sort((left, right) =>
    left.term[locale].localeCompare(right.term[locale], locale),
  );
}
