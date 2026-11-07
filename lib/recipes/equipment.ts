import { capitalizeIngredientName } from "@/lib/recipes/format";
import { normalizeSpanishName } from "@/lib/recipes/spanish-names";

const GLOSSARY: Record<string, string> = {
  licuadora: "batidora de vaso",
  olla: "cacerola",
  "olla a presion": "olla a presión",
  "air fryer": "freidora de aire",
  airfryer: "freidora de aire",
  "procesador de alimentos": "robot de cocina",
  "sarten electrica": "sartén eléctrica",
};

const MAX_EQUIPMENT = 12;

function cleanName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/**
 * Normaliza los utensilios de una receta: nombres de España, sin duplicados
 * por nombre normalizado y sin elementos que en realidad sean ingredientes.
 */
export function normalizeEquipment(
  items: unknown,
  ingredientNames: string[] = [],
): string[] {
  if (!Array.isArray(items)) {
    return [];
  }

  const ingredients = new Set(
    ingredientNames.map((name) => normalizeSpanishName(name)),
  );
  const seen = new Set<string>();
  const equipment: string[] = [];

  for (const item of items) {
    if (typeof item !== "string") {
      continue;
    }

    const cleaned = cleanName(item);

    if (!cleaned) {
      continue;
    }

    const key = normalizeSpanishName(cleaned);
    const replacement = GLOSSARY[key];
    const name = capitalizeIngredientName(
      replacement ? cleanName(replacement) : cleaned,
    );
    const normalized = normalizeSpanishName(name);

    if (
      !normalized ||
      ingredients.has(normalized) ||
      seen.has(normalized)
    ) {
      continue;
    }

    seen.add(normalized);
    equipment.push(name);

    if (equipment.length >= MAX_EQUIPMENT) {
      break;
    }
  }

  return equipment;
}
