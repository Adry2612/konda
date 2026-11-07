export const COOKING_SESSION_VERSION = 1;
const STORAGE_PREFIX = "konda.cooking.";

export type CookingTimer = {
  stepId: string;
  durationMs: number;
  endsAt: number | null;
  remainingMs: number;
  running: boolean;
  notified: boolean;
};

export type CookingSession = {
  version: 1;
  recipeId: string;
  stepIndex: number;
  stepCount: number;
  startedAt: number;
  updatedAt: number;
  timers: Record<string, CookingTimer>;
  checkedIngredients: string[];
  checkedEquipment: string[];
};

export type CookingRecipeShape = {
  id: string;
  ingredients: Array<{ id: string }>;
  equipment?: string[];
  steps: Array<{ id: string; durationSeconds: number | null }>;
};

export function createSession(
  recipe: CookingRecipeShape,
  now: number = Date.now(),
): CookingSession {
  const timers: Record<string, CookingTimer> = {};

  for (const step of recipe.steps) {
    if (step.durationSeconds === null || step.durationSeconds <= 0) {
      continue;
    }

    const durationMs = step.durationSeconds * 1000;

    timers[step.id] = {
      stepId: step.id,
      durationMs,
      endsAt: null,
      remainingMs: durationMs,
      running: false,
      notified: false,
    };
  }

  return {
    version: COOKING_SESSION_VERSION,
    recipeId: recipe.id,
    stepIndex: 0,
    stepCount: recipe.steps.length,
    startedAt: now,
    updatedAt: now,
    timers,
    checkedIngredients: [],
    checkedEquipment: [],
  };
}

export function remainingMs(timer: CookingTimer, now: number): number {
  if (timer.running && timer.endsAt !== null) {
    return Math.max(0, timer.endsAt - now);
  }

  return Math.max(0, timer.remainingMs);
}

export function startTimer(
  session: CookingSession,
  stepId: string,
  now: number = Date.now(),
): CookingSession {
  const timer = session.timers[stepId];

  if (!timer) {
    return session;
  }

  const base = timer.remainingMs > 0 ? timer.remainingMs : timer.durationMs;

  return {
    ...session,
    updatedAt: now,
    timers: {
      ...session.timers,
      [stepId]: {
        ...timer,
        endsAt: now + base,
        remainingMs: base,
        running: true,
        notified: false,
      },
    },
  };
}

export function pauseTimer(
  session: CookingSession,
  stepId: string,
  now: number = Date.now(),
): CookingSession {
  const timer = session.timers[stepId];

  if (!timer || !timer.running) {
    return session;
  }

  return {
    ...session,
    updatedAt: now,
    timers: {
      ...session.timers,
      [stepId]: {
        ...timer,
        remainingMs: remainingMs(timer, now),
        endsAt: null,
        running: false,
      },
    },
  };
}

export function resetTimer(
  session: CookingSession,
  stepId: string,
  now: number = Date.now(),
): CookingSession {
  const timer = session.timers[stepId];

  if (!timer) {
    return session;
  }

  return {
    ...session,
    updatedAt: now,
    timers: {
      ...session.timers,
      [stepId]: {
        ...timer,
        endsAt: null,
        remainingMs: timer.durationMs,
        running: false,
        notified: false,
      },
    },
  };
}

/**
 * Avanza los temporizadores hasta `now`. Devuelve los pasos que acaban de
 * llegar a cero para avisar una sola vez.
 */
export function advanceTimers(
  session: CookingSession,
  now: number = Date.now(),
): { session: CookingSession; finished: string[] } {
  const finished: string[] = [];
  let changed = false;

  const timers: Record<string, CookingTimer> = {};

  for (const [stepId, timer] of Object.entries(session.timers)) {
    if (
      timer.running &&
      timer.endsAt !== null &&
      now >= timer.endsAt
    ) {
      if (!timer.notified) {
        finished.push(stepId);
      }

      timers[stepId] = {
        ...timer,
        endsAt: null,
        remainingMs: 0,
        running: false,
        notified: true,
      };
      changed = true;
    } else {
      timers[stepId] = timer;
    }
  }

  if (!changed) {
    return { session, finished };
  }

  return {
    session: { ...session, timers, updatedAt: now },
    finished,
  };
}

export function toggleIngredient(
  session: CookingSession,
  ingredientId: string,
  now: number = Date.now(),
): CookingSession {
  const checked = session.checkedIngredients.includes(ingredientId)
    ? session.checkedIngredients.filter((id) => id !== ingredientId)
    : [...session.checkedIngredients, ingredientId];

  return { ...session, checkedIngredients: checked, updatedAt: now };
}

export function toggleEquipment(
  session: CookingSession,
  equipment: string,
  now: number = Date.now(),
): CookingSession {
  const checked = session.checkedEquipment.includes(equipment)
    ? session.checkedEquipment.filter((item) => item !== equipment)
    : [...session.checkedEquipment, equipment];

  return { ...session, checkedEquipment: checked, updatedAt: now };
}

export function goToStep(
  session: CookingSession,
  stepIndex: number,
  now: number = Date.now(),
): CookingSession {
  const clamped = Math.min(
    Math.max(0, Math.trunc(stepIndex)),
    Math.max(0, session.stepCount - 1),
  );

  if (clamped === session.stepIndex) {
    return session;
  }

  return { ...session, stepIndex: clamped, updatedAt: now };
}

export function sessionStorageKey(recipeId: string): string {
  return `${STORAGE_PREFIX}${recipeId}`;
}

export function serializeSession(session: CookingSession): string {
  return JSON.stringify(session);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : fallback;
}

/**
 * Recupera una sesión guardada y la reconcilia con la receta actual.
 * Tolera estados incompletos de versiones anteriores.
 */
export function restoreSession(
  raw: string | null,
  recipe: CookingRecipeShape,
  now: number = Date.now(),
): CookingSession | null {
  if (!raw) {
    return null;
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || parsed.recipeId !== recipe.id) {
    return null;
  }

  const base = createSession(recipe, finiteNumber(parsed.startedAt, now));
  const ingredientIds = new Set(recipe.ingredients.map((item) => item.id));

  const checkedIngredients = Array.isArray(parsed.checkedIngredients)
    ? parsed.checkedIngredients.filter(
        (id): id is string => typeof id === "string" && ingredientIds.has(id),
      )
    : [];

  const equipmentNames = new Set(recipe.equipment ?? []);
  const checkedEquipment = Array.isArray(parsed.checkedEquipment)
    ? parsed.checkedEquipment.filter(
        (item): item is string =>
          typeof item === "string" && equipmentNames.has(item),
      )
    : [];

  const storedTimers = isRecord(parsed.timers) ? parsed.timers : {};
  const timers: Record<string, CookingTimer> = {};

  for (const [stepId, timer] of Object.entries(base.timers)) {
    const stored = storedTimers[stepId];

    if (!isRecord(stored)) {
      timers[stepId] = timer;
      continue;
    }

    const durationMs = finiteNumber(stored.durationMs, timer.durationMs);
    const remaining = Math.min(
      Math.max(0, finiteNumber(stored.remainingMs, timer.remainingMs)),
      durationMs,
    );
    const running = stored.running === true;
    const endsAt =
      running &&
      typeof stored.endsAt === "number" &&
      Number.isFinite(stored.endsAt)
        ? stored.endsAt
        : null;

    timers[stepId] = {
      stepId,
      durationMs,
      endsAt,
      remainingMs: remaining,
      running: running && endsAt !== null,
      notified: stored.notified === true,
    };
  }

  const stepIndex = Math.min(
    Math.max(0, Math.trunc(finiteNumber(parsed.stepIndex, 0))),
    Math.max(0, base.stepCount - 1),
  );

  return {
    ...base,
    stepIndex,
    timers,
    checkedIngredients,
    checkedEquipment,
    updatedAt: finiteNumber(parsed.updatedAt, now),
  };
}

export function loadSession(
  recipe: CookingRecipeShape,
): CookingSession | null {
  if (typeof window === "undefined") {
    return null;
  }

  return restoreSession(
    window.localStorage.getItem(sessionStorageKey(recipe.id)),
    recipe,
  );
}

export function saveSession(session: CookingSession): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    sessionStorageKey(session.recipeId),
    serializeSession(session),
  );
}

export function clearSession(recipeId: string): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(sessionStorageKey(recipeId));
}
