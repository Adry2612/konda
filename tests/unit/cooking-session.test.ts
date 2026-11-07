import { describe, expect, it } from "vitest";
import {
  advanceTimers,
  createSession,
  goToStep,
  pauseTimer,
  remainingMs,
  resetTimer,
  restoreSession,
  serializeSession,
  startTimer,
  toggleEquipment,
  toggleIngredient,
  type CookingRecipeShape,
} from "@/lib/cooking/session";

const recipe: CookingRecipeShape = {
  id: "receta-1",
  ingredients: [{ id: "i1" }, { id: "i2" }],
  equipment: ["Sartén", "Cacerola"],
  steps: [
    { id: "s1", durationSeconds: 60 },
    { id: "s2", durationSeconds: null },
    { id: "s3", durationSeconds: 300 },
  ],
};

describe("sesión de cocina", () => {
  it("crea temporizadores solo para pasos con duración", () => {
    const session = createSession(recipe, 1_000);

    expect(session.stepIndex).toBe(0);
    expect(Object.keys(session.timers)).toEqual(["s1", "s3"]);
    expect(session.checkedIngredients).toEqual([]);
    expect(session.checkedEquipment).toEqual([]);
    expect(session.timers.s1.remainingMs).toBe(60_000);
    expect(session.startedAt).toBe(1_000);
  });

  it("inicia, pausa y reanuda sin perder el tiempo restante", () => {
    const started = startTimer(createSession(recipe, 0), "s1", 0);

    expect(remainingMs(started.timers.s1, 30_000)).toBe(30_000);

    const paused = pauseTimer(started, "s1", 30_000);

    expect(paused.timers.s1.running).toBe(false);
    expect(paused.timers.s1.remainingMs).toBe(30_000);
    expect(remainingMs(paused.timers.s1, 90_000)).toBe(30_000);

    const resumed = startTimer(paused, "s1", 100_000);

    expect(resumed.timers.s1.endsAt).toBe(130_000);
    expect(remainingMs(resumed.timers.s1, 110_000)).toBe(20_000);
  });

  it("avisa una sola vez al llegar a cero", () => {
    const started = startTimer(createSession(recipe, 0), "s1", 0);

    const first = advanceTimers(started, 60_000);

    expect(first.finished).toEqual(["s1"]);
    expect(first.session.timers.s1.running).toBe(false);
    expect(first.session.timers.s1.remainingMs).toBe(0);

    const second = advanceTimers(first.session, 61_000);

    expect(second.finished).toEqual([]);
    expect(second.session).toBe(first.session);
  });

  it("reinicia el temporizador a su duración original", () => {
    const started = startTimer(createSession(recipe, 0), "s1", 0);
    const reset = resetTimer(started, "s1", 10_000);

    expect(reset.timers.s1.remainingMs).toBe(60_000);
    expect(reset.timers.s1.running).toBe(false);
    expect(reset.timers.s1.notified).toBe(false);
  });

  it("marca y desmarca ingredientes", () => {
    const session = createSession(recipe, 0);
    const checked = toggleIngredient(session, "i1", 1);

    expect(checked.checkedIngredients).toEqual(["i1"]);

    const unchecked = toggleIngredient(checked, "i1", 2);

    expect(unchecked.checkedIngredients).toEqual([]);
  });

  it("marca y desmarca utensilios", () => {
    const session = createSession(recipe, 0);
    const checked = toggleEquipment(session, "Sartén", 1);

    expect(checked.checkedEquipment).toEqual(["Sartén"]);

    const unchecked = toggleEquipment(checked, "Sartén", 2);

    expect(unchecked.checkedEquipment).toEqual([]);
  });

  it("limita el índice de paso al rango de la receta", () => {
    const session = createSession(recipe, 0);

    expect(goToStep(session, 2).stepIndex).toBe(2);
    expect(goToStep(session, 99).stepIndex).toBe(2);
    expect(goToStep(session, -5).stepIndex).toBe(0);
  });

  it("serializa y restaura una sesión completa", () => {
    const started = startTimer(createSession(recipe, 0), "s1", 0);
    const session = toggleIngredient(
      toggleEquipment(started, "Sartén", 5),
      "i2",
      5,
    );
    const restored = restoreSession(serializeSession(session), recipe, 5);

    expect(restored).not.toBeNull();
    expect(restored?.recipeId).toBe("receta-1");
    expect(restored?.checkedIngredients).toEqual(["i2"]);
    expect(restored?.checkedEquipment).toEqual(["Sartén"]);
    expect(restored?.timers.s1.endsAt).toBe(60_000);
    expect(restored?.timers.s1.running).toBe(true);
  });

  it("migra un estado incompleto con valores por defecto", () => {
    const restored = restoreSession(
      JSON.stringify({
        recipeId: "receta-1",
        stepIndex: 99,
        checkedIngredients: ["i1", "desconocido"],
      }),
      recipe,
      1_000,
    );

    expect(restored?.stepIndex).toBe(2);
    expect(restored?.checkedIngredients).toEqual(["i1"]);
    expect(restored?.checkedEquipment).toEqual([]);
    expect(restored?.timers.s1.remainingMs).toBe(60_000);
    expect(restored?.timers.s3.remainingMs).toBe(300_000);
  });

  it("descarta sesiones de otra receta o con JSON inválido", () => {
    expect(restoreSession("{no-json", recipe)).toBeNull();
    expect(
      restoreSession(JSON.stringify({ recipeId: "otra" }), recipe),
    ).toBeNull();
  });
});
