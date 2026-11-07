const DIACRITICS = /[\u0300-\u036f]/g;

function singularize(word: string): string {
  if (word.length <= 3) {
    return word;
  }

  if (/ces$/.test(word)) {
    return `${word.slice(0, -3)}z`;
  }

  if (/ies$/.test(word)) {
    return `${word.slice(0, -3)}y`;
  }

  if (/(ones|anes|enes|inos|unes)$/.test(word)) {
    return word.slice(0, -2);
  }

  if (/(ses|xes|zes|ches|shes)$/.test(word)) {
    return word.slice(0, -2);
  }

  if (/oes$/.test(word)) {
    return word.slice(0, -2);
  }

  if (/s$/.test(word) && !/ss$/.test(word)) {
    return word.slice(0, -1);
  }

  return word;
}

/**
 * Forma canónica para comparar ingredientes de recetas y despensa:
 * minúsculas, sin acentos, espacios colapsados y última palabra en singular.
 */
export function normalizeIngredientName(value: string): string {
  const clean = value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .replace(/\s+/g, " ");

  if (!clean) {
    return "";
  }

  const words = clean.split(" ");
  words[words.length - 1] = singularize(words[words.length - 1]);

  return words.join(" ");
}
