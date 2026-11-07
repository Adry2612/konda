import { capitalizeIngredientName } from "@/lib/recipes/format";
import type { RecipeIngredient } from "@/lib/schemas/recipe";

const DIACRITICS = /[\u0300-\u036f]/g;

/**
 * Glosario de regionalismos culinarios que el modelo no siempre normaliza.
 * Las claves van en minúsculas, sin acentos y en singular; el valor es el
 * nombre habitual en España.
 */
const GLOSSARY: Record<string, string> = {
  // Cortes de carne
  "asado de tira": "costillas de ternera",
  "tira de asado": "costillas de ternera",
  vacio: "falda",
  "carne molida": "carne picada",
  "carne picada especial": "carne picada",
  "bife de chorizo": "solomillo",
  "lomo vetado": "entrecot",
  // Verduras y frutas
  palta: "aguacate",
  choclo: "maíz",
  "choclo tierno": "maíz",
  frutilla: "fresa",
  durazno: "melocotón",
  zapallo: "calabaza",
  zapallito: "calabacín",
  aji: "guindilla",
  papa: "patata",
  poroto: "alubia",
  frijol: "alubia",
  frejol: "alubia",
  arveja: "guisantes",
  betarraga: "remolacha",
  morron: "pimiento",
  anana: "piña",
  damasco: "albaricoque",
  // Básicos
  "crema de leche": "nata",
  mani: "cacahuete",
  camaron: "gambas",
};

export function normalizeSpanishName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function singularVariants(normalized: string): string[] {
  const variants = [normalized];

  if (normalized.endsWith("es") && normalized.length > 4) {
    variants.push(normalized.slice(0, -2));
  }

  if (
    !normalized.endsWith("es") &&
    normalized.endsWith("s") &&
    normalized.length > 3
  ) {
    variants.push(normalized.slice(0, -1));
  }

  return variants;
}

function lookup(normalized: string): string | null {
  for (const variant of singularVariants(normalized)) {
    const replacement = GLOSSARY[variant];

    if (replacement) {
      return replacement;
    }
  }

  return null;
}

/**
 * Devuelve el nombre español de un ingrediente o `null` si ya usa el nombre
 * habitual en España. Solo sustituye el nombre completo o su última palabra,
 * para no reescribir platos que solo contienen el regionalismo de pasada.
 */
export function spanishNameFor(name: string): string | null {
  const normalized = normalizeSpanishName(name);

  if (!normalized) {
    return null;
  }

  const direct = lookup(normalized);

  if (direct) {
    return capitalizeIngredientName(direct);
  }

  const words = normalized.split(" ");
  const lastWord = words.at(-1);

  if (lastWord && words.length > 1) {
    const last = lookup(lastWord);

    if (last) {
      return capitalizeIngredientName(last);
    }
  }

  return null;
}

/**
 * Sustituye el nombre por el habitual en España y conserva la nota original.
 * No se guarda el nombre antiguo: la receta debe leerse entera en español.
 */
export function applySpanishName(
  ingredient: RecipeIngredient,
): RecipeIngredient {
  const replacement = spanishNameFor(ingredient.name);

  if (!replacement || replacement === ingredient.name) {
    return ingredient;
  }

  return {
    ...ingredient,
    name: replacement,
  };
}

export function applySpanishNames(
  ingredients: RecipeIngredient[],
): RecipeIngredient[] {
  return ingredients.map(applySpanishName);
}
