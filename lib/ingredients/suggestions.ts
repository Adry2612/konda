import { searchIngredientCatalog } from "@/lib/ingredients/catalog";
import { normalizeIngredientName } from "@/lib/ingredients/normalize";

export type IngredientHistoryItem = {
  name: string;
  normalizedName: string;
};

export type IngredientSuggestion = {
  name: string;
  normalizedName: string;
  source: "history" | "catalog";
};

/**
 * Combina el historial del usuario con el catálogo curado. El historial manda:
 * conserva la forma que la persona ya usa y evita duplicados normalizados.
 */
export function buildIngredientSuggestions({
  query,
  locale,
  history,
  limit = 8,
}: {
  query: string;
  locale: "es" | "en";
  history: IngredientHistoryItem[];
  limit?: number;
}): IngredientSuggestion[] {
  const normalizedQuery = normalizeIngredientName(query);

  if (!normalizedQuery) {
    return [];
  }

  const suggestions: IngredientSuggestion[] = [];
  const seen = new Set<string>();

  for (const item of history) {
    const normalizedName =
      item.normalizedName || normalizeIngredientName(item.name);

    if (!normalizedName.includes(normalizedQuery) || seen.has(normalizedName)) {
      continue;
    }

    seen.add(normalizedName);
    suggestions.push({
      name: item.name,
      normalizedName,
      source: "history",
    });

    if (suggestions.length >= limit) {
      return suggestions;
    }
  }

  for (const item of searchIngredientCatalog(query, locale, limit)) {
    if (seen.has(item.normalizedName)) {
      continue;
    }

    seen.add(item.normalizedName);
    suggestions.push({ ...item, source: "catalog" });

    if (suggestions.length >= limit) {
      break;
    }
  }

  return suggestions;
}
