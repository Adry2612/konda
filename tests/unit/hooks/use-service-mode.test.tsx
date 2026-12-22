import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSession,
  goToStep,
  serializeSession,
  sessionStorageKey,
  toggleEquipment,
  toggleIngredient,
} from "@/lib/cooking/session";
import { useServiceMode } from "@/hooks/cooking/use-service-mode";
import type { CookingRecipe } from "@/types/service-mode";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

const recipe: CookingRecipe = {
  id: "r1",
  title: "Ramen",
  servings: 4,
  baseServings: 4,
  equipment: ["Cacerola"],
  ingredients: [
    { id: "i1", name: "Miso", quantity: 2, unit: "cucharadas", note: null },
    { id: "i2", name: "Sal", quantity: null, unit: null, note: "al gusto" },
  ],
  steps: [
    {
      id: "s1",
      instruction: "Calienta el caldo.",
      durationSeconds: 60, startSeconds: null,
      temperatures: [],
    },
    { id: "s2", instruction: "Sirve.", durationSeconds: null, startSeconds: null, temperatures: [] },
  ],
  styled: null,
};

describe("useServiceMode", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mocks.push.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("avanza y retrocede de paso", () => {
    const { result } = renderHook(() => useServiceMode(recipe));

    expect(result.current.state.session.stepIndex).toBe(0);
    expect(result.current.state.step.instruction).toBe("Calienta el caldo.");

    act(() => result.current.actions.goTo(1));

    expect(result.current.state.session.stepIndex).toBe(1);
    expect(result.current.state.step.instruction).toBe("Sirve.");
    expect(result.current.state.isLastStep).toBe(true);

    act(() => result.current.actions.goTo(0));

    expect(result.current.state.session.stepIndex).toBe(0);
  });

  it("inicia, pausa y reanuda el temporizador", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-07T10:00:00.000Z"));

    const { result } = renderHook(() => useServiceMode(recipe));

    act(() => result.current.actions.startTimer());
    expect(result.current.state.timer?.running).toBe(true);

    act(() => {
      vi.advanceTimersByTime(15_000);
    });

    expect(result.current.state.timerRemainingMs).toBe(45_000);

    act(() => result.current.actions.pauseTimer());
    expect(result.current.state.timer?.running).toBe(false);

    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    expect(result.current.state.timerRemainingMs).toBe(45_000);

    act(() => result.current.actions.startTimer());
    expect(result.current.state.timer?.running).toBe(true);
  });

  it("marca ingredientes y equipo", () => {
    const { result } = renderHook(() => useServiceMode(recipe));

    act(() => result.current.actions.toggleIngredient("i1"));
    act(() => result.current.actions.toggleEquipment("Cacerola"));

    expect(result.current.state.session.checkedIngredients).toEqual(["i1"]);
    expect(result.current.state.session.checkedEquipment).toEqual([
      "Cacerola",
    ]);
    expect(result.current.state.checkedCount).toBe(2);
    expect(result.current.state.totalMise).toBe(3);
  });

  it("recupera la sesión guardada al montar", () => {
    const stored = toggleIngredient(
      toggleEquipment(goToStep(createSession(recipe), 1), "Cacerola"),
      "i1",
    );
    window.localStorage.setItem(
      sessionStorageKey(recipe.id),
      serializeSession(stored),
    );

    const { result } = renderHook(() => useServiceMode(recipe));

    expect(result.current.state.session.stepIndex).toBe(1);
    expect(result.current.state.session.checkedIngredients).toEqual(["i1"]);
    expect(result.current.state.session.checkedEquipment).toEqual([
      "Cacerola",
    ]);
  });
});
