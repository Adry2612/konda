import { MAX_TIP_LENGTH, MAX_TIPS } from "@/lib/schemas/recipe";

/**
 * Normaliza los consejos que llegan del proveedor: descarta valores que no
 * son texto, recorta los excesivamente largos, elimina duplicados y limita
 * la lista. Un resultado inválido se convierte en lista vacía.
 */
export function normalizeTips(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const seen = new Set<string>();
  const tips: string[] = [];

  for (const item of raw) {
    if (typeof item !== "string") {
      continue;
    }

    const tip = item.trim();

    if (!tip || tip.length > MAX_TIP_LENGTH) {
      continue;
    }

    const key = tip.toLocaleLowerCase();

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    tips.push(tip);

    if (tips.length >= MAX_TIPS) {
      break;
    }
  }

  return tips;
}

/** Aplica la normalización de consejos a un objeto de receta sin mutarlo. */
export function withNormalizedTips<T extends Record<string, unknown>>(
  recipe: T,
): T {
  return { ...recipe, tips: normalizeTips(recipe.tips) };
}

/** Aplica la normalización a la envoltura `{ recipes: [...] }` de la IA. */
export function withNormalizedTipsPayload(payload: unknown): unknown {
  if (!payload || typeof payload !== "object") {
    return payload;
  }

  const recipes = (payload as { recipes?: unknown }).recipes;

  if (!Array.isArray(recipes)) {
    return payload;
  }

  return {
    ...(payload as Record<string, unknown>),
    recipes: recipes.map((recipe) =>
      recipe && typeof recipe === "object"
        ? withNormalizedTips(recipe as Record<string, unknown>)
        : recipe,
    ),
  };
}
