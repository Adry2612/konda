import type { RecipeDraft } from "@/lib/schemas/recipe";

const MISE_LABEL =
  /^(mise en place|preparaci[oó]n previa|preparativos)\b\s*[:\-–—]?\s*/i;
const MISE_COLON_LABEL = /^(preparaci[oó]n)\s*[:\-–—]\s*/i;

function splitTasks(text: string): string[] {
  return text
    .split(/\n|;|•|(?:^|\s)[-*]\s+|\.\s+/)
    .map((task) =>
      task
        .trim()
        .replace(/^[-*•]\s*/, "")
        .replace(/[.;]+$/, "")
        .trim(),
    )
    .filter((task) => task.length > 0)
    .slice(0, 12);
}

/**
 * Devuelve las tareas si la instrucción empieza por una etiqueta explícita de
 * preparación previa; `null` si no es un mise en place.
 */
export function miseTasksFromStep(instruction: string): string[] | null {
  const label = MISE_LABEL.test(instruction)
    ? MISE_LABEL
    : MISE_COLON_LABEL.test(instruction)
      ? MISE_COLON_LABEL
      : null;

  return label ? splitTasks(instruction.replace(label, "")) : null;
}

/**
 * Algunos modelos devuelven la preparación previa como primer paso numerado
 * en lugar de rellenar `miseEnPlace`. Si el paso empieza por una etiqueta
 * explícita, se mueve al bloque de mise sin inventar tareas.
 */
export function normalizeMiseEnPlace(draft: RecipeDraft): RecipeDraft {
  if (draft.miseEnPlace && draft.miseEnPlace.length > 0) {
    return draft;
  }

  if (draft.steps.length < 2) {
    return draft;
  }

  const [first, ...rest] = draft.steps;
  const tasks = miseTasksFromStep(first.instruction);

  if (tasks === null) {
    return draft;
  }

  return tasks.length > 0
    ? { ...draft, miseEnPlace: tasks, steps: rest }
    : { ...draft, steps: rest };
}
