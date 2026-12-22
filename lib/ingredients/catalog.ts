import { normalizeIngredientName } from "@/lib/ingredients/normalize";

export type IngredientCatalogEntry = {
  es: string;
  en: string;
  aliases?: string[];
};

/**
 * Catálogo pequeño y revisable de ingredientes comunes. No sustituye a los
 * nombres del usuario: alimenta las sugerencias del alta de la despensa.
 */
export const INGREDIENT_CATALOG: readonly IngredientCatalogEntry[] = [
  { es: "aceite de oliva", en: "olive oil" },
  { es: "ajo", en: "garlic" },
  { es: "cebolla", en: "onion", aliases: ["cebolla morada"] },
  { es: "tomate", en: "tomato", aliases: ["tomates"] },
  { es: "patata", en: "potato" },
  { es: "zanahoria", en: "carrot" },
  { es: "pimiento", en: "pepper", aliases: ["pimiento rojo", "pimiento verde"] },
  { es: "calabacín", en: "zucchini", aliases: ["calabacin"] },
  { es: "berenjena", en: "eggplant" },
  { es: "puerro", en: "leek" },
  { es: "apio", en: "celery" },
  { es: "champiñón", en: "mushroom", aliases: ["champinon", "setas"] },
  { es: "espinaca", en: "spinach" },
  { es: "lechuga", en: "lettuce" },
  { es: "pepino", en: "cucumber" },
  { es: "limón", en: "lemon", aliases: ["limon"] },
  { es: "naranja", en: "orange" },
  { es: "manzana", en: "apple" },
  { es: "plátano", en: "banana", aliases: ["platano"] },
  { es: "fresa", en: "strawberry", aliases: ["fresas"] },
  { es: "arroz", en: "rice" },
  { es: "pasta", en: "pasta", aliases: ["espagueti", "macarrones"] },
  { es: "harina", en: "flour" },
  { es: "pan", en: "bread" },
  { es: "huevo", en: "egg", aliases: ["huevos"] },
  { es: "leche", en: "milk" },
  { es: "mantequilla", en: "butter" },
  { es: "nata", en: "cream" },
  { es: "queso", en: "cheese" },
  { es: "yogur", en: "yogurt" },
  { es: "pollo", en: "chicken" },
  { es: "ternera", en: "beef" },
  { es: "cerdo", en: "pork" },
  { es: "cordero", en: "lamb" },
  { es: "jamón", en: "ham", aliases: ["jamon"] },
  { es: "bacon", en: "bacon", aliases: ["panceta"] },
  { es: "salmón", en: "salmon", aliases: ["salmon"] },
  { es: "atún", en: "tuna", aliases: ["atun"] },
  { es: "bacalao", en: "cod" },
  { es: "gamba", en: "shrimp", aliases: ["gambas", "langostino"] },
  { es: "mejillón", en: "mussel", aliases: ["mejillon"] },
  { es: "garbanzo", en: "chickpea", aliases: ["garbanzos"] },
  { es: "lenteja", en: "lentil", aliases: ["lentejas"] },
  { es: "alubia", en: "bean", aliases: ["alubias", "judía"] },
  { es: "guisante", en: "pea", aliases: ["guisantes"] },
  { es: "maíz", en: "corn", aliases: ["maiz"] },
  { es: "nuez", en: "walnut", aliases: ["nueces"] },
  { es: "almendra", en: "almond", aliases: ["almendras"] },
  { es: "azúcar", en: "sugar", aliases: ["azucar"] },
  { es: "miel", en: "honey" },
  { es: "chocolate", en: "chocolate" },
  { es: "sal", en: "salt" },
  { es: "pimienta", en: "black pepper", aliases: ["pimienta negra"] },
  { es: "pimentón", en: "paprika", aliases: ["pimenton"] },
  { es: "comino", en: "cumin" },
  { es: "orégano", en: "oregano", aliases: ["oregano"] },
  { es: "perejil", en: "parsley" },
  { es: "albahaca", en: "basil" },
  { es: "romero", en: "rosemary" },
  { es: "tomillo", en: "thyme" },
  { es: "laurel", en: "bay leaf" },
  { es: "vinagre", en: "vinegar" },
  { es: "vino blanco", en: "white wine" },
  { es: "caldo", en: "stock", aliases: ["caldo de pollo", "caldo de verduras"] },
  { es: "levadura", en: "yeast" },
  { es: "maicena", en: "cornstarch" },
  { es: "cacao", en: "cocoa" },
  { es: "avena", en: "oats" },
];

export type CatalogMatch = {
  name: string;
  normalizedName: string;
};

function normalizedValues(entry: IngredientCatalogEntry): string[] {
  return [entry.es, entry.en, ...(entry.aliases ?? [])]
    .map(normalizeIngredientName)
    .filter(Boolean);
}

/**
 * Busca en el catálogo por prefijo o subcadena normalizada. Devuelve el nombre
 * canónico del idioma activo, sin duplicados.
 */
export function searchIngredientCatalog(
  query: string,
  locale: "es" | "en",
  limit = 8,
): CatalogMatch[] {
  const normalizedQuery = normalizeIngredientName(query);

  if (!normalizedQuery) {
    return [];
  }

  const startsWith: CatalogMatch[] = [];
  const contains: CatalogMatch[] = [];
  const seen = new Set<string>();

  for (const entry of INGREDIENT_CATALOG) {
    const name = entry[locale];
    const normalizedName = normalizeIngredientName(name);

    if (seen.has(normalizedName)) {
      continue;
    }

    const values = normalizedValues(entry);

    if (!values.some((value) => value.includes(normalizedQuery))) {
      continue;
    }

    seen.add(normalizedName);

    const match = { name, normalizedName };

    if (values.some((value) => value.startsWith(normalizedQuery))) {
      startsWith.push(match);
    } else {
      contains.push(match);
    }
  }

  return [...startsWith, ...contains].slice(0, limit);
}
