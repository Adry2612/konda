import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  credentials: { provider: "gemini", apiKey: "clave", validatedAt: "2026-01-01" } as
    | { provider: string; apiKey: string; validatedAt: string }
    | null,
  saveRecipeDraft: vi.fn(),
  discardPendingRecipe: vi.fn(),
  push: vi.fn(),
  readSseEvents: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: vi.fn() }),
}));

vi.mock("@/lib/ai/credentials", () => ({
  aiRequestHeaders: () => ({}),
  getAiCredentialsSnapshot: () => mocks.credentials,
  subscribeAiCredentials: () => () => undefined,
}));

vi.mock("@/lib/capture/sse", () => ({
  readSseEvents: mocks.readSseEvents,
}));

vi.mock("@/app/(app)/recipes/new/actions", () => ({
  saveRecipeDraft: mocks.saveRecipeDraft,
}));

vi.mock("@/app/(app)/recipes/pending/actions", () => ({
  discardPendingRecipe: mocks.discardPendingRecipe,
}));

import { usePendingReview } from "@/hooks/pending/use-pending-review";

const pending = {
  id: "p1",
  title: "Tortilla de patatas",
  sourceName: "recetas.md",
  body: "# Tortilla de patatas\nIngredientes y pasos.",
  coverUrl: null,
  createdAt: "2026-11-07T10:00:00.000Z",
};

const draft = {
  title: "Tortilla de patatas",
  description: null,
  prepMinutes: 10,
  cookMinutes: 20,
  waitMinutes: null,
  servings: 4,
  servingsEstimated: false,
  difficulty: "easy",
  mealType: "lunch",
  dishType: "quick",
  foodType: "savory",
  isFit: false,
  category: "eggs",
  cookingMethod: "pan",
  mainIngredient: "Patata",
  ingredients: [
    { name: "Patata", quantity: 1, unit: "kg", note: null, firstStep: 1 },
  ],
  steps: [
    {
      instruction: "Cuaja la tortilla.",
      durationSeconds: 300,
      temperatures: [],
    },
  ],
  miseEnPlace: null,
  tags: [],
  equipment: ["Sartén"],
  tips: ["No cuajes demasiado la tortilla."],
  macros: {
    kcal: 150,
    protein: 8,
    carbs: 12,
    fat: 9,
    estimated: true,
    basis: "per100g",
    totalGrams: 650,
  },
  sourceUrl: null,
  sourceKind: "text",
  styled: null,
  sourceThumbnailUrl: null,
};

function stubExtraction(events: Array<{ event: string; data: unknown }>) {
  mocks.readSseEvents.mockImplementation(async function* () {
    for (const event of events) {
      yield event;
    }
  });
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => "text/event-stream" },
      body: {},
    }),
  );
}

describe("usePendingReview", () => {
  beforeEach(() => {
    mocks.credentials = {
      provider: "gemini",
      apiKey: "clave",
      validatedAt: "2026-01-01",
    };
    mocks.saveRecipeDraft.mockReset().mockResolvedValue({ ok: true, id: "r1" });
    mocks.discardPendingRecipe.mockReset().mockResolvedValue({ ok: true });
    mocks.push.mockReset();
    mocks.readSseEvents.mockReset();
    vi.unstubAllGlobals();
  });

  it("extrae con SSE y deja el borrador listo para revisar", async () => {
    stubExtraction([
      { event: "stage", data: { id: "structuring" } },
      { event: "result", data: { recipes: [draft] } },
    ]);

    const { result } = renderHook(() => usePendingReview(pending));

    await act(async () => {
      await result.current.actions.extract();
    });

    await waitFor(() =>
      expect(result.current.state.phase).toBe("review"),
    );

    expect(result.current.state.draft?.title).toBe("Tortilla de patatas");
    expect(result.current.state.error).toBeNull();
    expect(fetch).toHaveBeenCalledWith(
      "/api/ai/extract",
      expect.objectContaining({
        body: JSON.stringify({
          input: { kind: "text", text: pending.body },
        }),
      }),
    );
  });

  it("mantiene la pendiente y expone el código cuando la extracción falla", async () => {
    stubExtraction([
      { event: "error", data: { error: "invalid_result" } },
    ]);

    const { result } = renderHook(() => usePendingReview(pending));

    await act(async () => {
      await result.current.actions.extract();
    });

    expect(result.current.state.phase).toBe("idle");
    expect(result.current.state.error).toBe("invalid_result");
    expect(result.current.state.draft).toBeNull();
  });

  it("guarda y navega a la receta", async () => {
    stubExtraction([{ event: "result", data: { recipes: [draft] } }]);
    mocks.saveRecipeDraft.mockResolvedValue({ ok: true, id: "r2" });

    const { result } = renderHook(() => usePendingReview(pending));

    await act(async () => {
      await result.current.actions.extract();
    });
    await act(async () => {
      await result.current.actions.save();
    });

    expect(mocks.saveRecipeDraft).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Tortilla de patatas" }),
      null,
      "p1",
    );
    expect(mocks.push).toHaveBeenCalledWith("/recipes/r2");
  });

  it("descarta y vuelve a la cola", async () => {
    const { result } = renderHook(() => usePendingReview(pending));

    await act(async () => {
      await result.current.actions.discard();
    });

    expect(mocks.discardPendingRecipe).toHaveBeenCalledWith("p1");
    expect(mocks.push).toHaveBeenCalledWith("/recipes/pending");
  });

  it("explica el estado sin clave sin perder la pendiente", async () => {
    mocks.credentials = null;

    const { result } = renderHook(() => usePendingReview(pending));

    await act(async () => {
      await result.current.actions.extract();
    });

    expect(result.current.state.hasKey).toBe(false);
    expect(result.current.state.error).toBe("no_key");
    expect(result.current.state.phase).toBe("idle");
  });
});
