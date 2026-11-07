type RecipeTimes = {
  prepMinutes: number | null;
  cookMinutes: number | null;
};

/**
 * Tiempo activo de la receta: preparación más cocción. La espera (marinados,
 * reposos, fermentaciones) no cuenta porque no ocupa a la persona. Devuelve
 * `null` cuando la fuente no indicó ningún tiempo, para no inventar un cero.
 */
export function activeMinutes(times: RecipeTimes): number | null {
  if (times.prepMinutes === null && times.cookMinutes === null) {
    return null;
  }

  return (times.prepMinutes ?? 0) + (times.cookMinutes ?? 0);
}

/** Duración de un paso: segundos, minutos u horas con el formato habitual. */
export function formatStepDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} s`;
  }

  return formatMinutes(Math.round(seconds / 60));
}

/** Formatea minutos como «10 min», «1h 20min» o «2h». */
export function formatMinutes(minutes: number | null): string {
  if (minutes === null) {
    return "—";
  }

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return rest === 0 ? `${hours}h` : `${hours}h ${rest}min`;
}

/**
 * Separa el valor y la unidad para pintarlos con tamaños distintos en la barra
 * de resumen: «10» + «min» o «1h 20» + «min».
 */
export function splitMinutes(minutes: number | null): {
  value: string;
  unit: string;
} {
  if (minutes === null) {
    return { value: "—", unit: "" };
  }

  if (minutes < 60) {
    return { value: String(minutes), unit: "min" };
  }

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return rest === 0
    ? { value: `${hours}h`, unit: "" }
    : { value: `${hours}h ${rest}`, unit: "min" };
}
