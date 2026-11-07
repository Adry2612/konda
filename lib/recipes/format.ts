/**
 * Pone en mayúscula la primera letra sin tocar el resto. Se aplica al guardar
 * y al leer para que las recetas antiguas se vean igual que las nuevas.
 */
export function capitalizeIngredientName(name: string): string {
  const trimmed = name.trim();

  if (!trimmed) {
    return trimmed;
  }

  return trimmed.charAt(0).toLocaleUpperCase("es") + trimmed.slice(1);
}
