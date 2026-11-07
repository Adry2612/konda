import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AI_CREDENTIALS_STORAGE_KEY } from "@/lib/ai/credentials";
import { recommendPairing } from "@/lib/pairings/engine";
import type {
  DishProfile,
  PairingRecipeCandidate,
  PersistedPairing,
} from "@/lib/pairings/schema";
import { usePairingBlock } from "@/hooks/pairings/use-pairing-block";

vi.mock("next-intl", () => ({
  useLocale: () => "es",
}));

const profile: DishProfile = {
  weight: 5,
  fat: 4,
  acidity: 2,
  sweetness: 0,
  spice: 0,
  umami: 3,
  smoke: 2,
  salt: 2,
  sauce: true,
  protein: "meat",
  course: "main",
  temperature: "hot",
  cuisine: "spanish",
};

const salad: PairingRecipeCandidate = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "Ensalada verde",
  category: "salads",
  mealType: "lunch",
  dishType: "quick",
  mainIngredient: "Lechuga",
  cookingMethod: "raw",
  tags: [],
  prepMinutes: 10,
  cookMinutes: 0,
};

function persisted(): PersistedPairing {
  const recommendations = recommendPairing(profile, {
    locale: "es",
    recipes: [salad],
  });

  return {
    profile,
    profileVersion: recommendations.profileVersion,
    recommendations,
    catalogVersion: recommendations.catalogVersion,
    locale: "es",
    generatedAt: "2026-11-06T10:00:00.000Z",
  };
}

function storeCredentials() {
  window.localStorage.setItem(
    AI_CREDENTIALS_STORAGE_KEY,
    JSON.stringify({
      provider: "gemini",
      apiKey: "clave-de-prueba",
      validatedAt: "2026-10-01T00:00:00.000Z",
    }),
  );
}

describe("usePairingBlock", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("cambia de pestaña y expone la recomendación persistida", () => {
    const pairing = persisted();
    const { result } = renderHook(() =>
      usePairingBlock("recipe-1", pairing),
    );

    expect(result.current.state.recommendation).not.toBeNull();
    expect(result.current.state.tab).toBe("drinks");

    act(() => result.current.actions.setTab("sides"));

    expect(result.current.state.tab).toBe("sides");
  });

  it("filtra por tienda y limpia el presupuesto", () => {
    const pairing = persisted();
    const { result } = renderHook(() =>
      usePairingBlock("recipe-1", pairing),
    );

    act(() => result.current.actions.selectBand("25to50"));
    expect(result.current.state.selectedBand).toBe("25to50");

    act(() => result.current.actions.setStore("mercadona"));

    expect(result.current.state.store).toBe("mercadona");
    expect(result.current.state.selectedBand).toBeNull();
  });

  it("genera la recomendación, pasa por carga y la conserva", async () => {
    storeCredentials();
    const pairing = persisted();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ pairing }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() =>
      usePairingBlock("recipe-1", null),
    );

    await waitFor(() =>
      expect(result.current.state.pairing).not.toBeNull(),
    );

    expect(result.current.state.status).toBe("idle");
    expect(result.current.state.recommendation?.profile).toEqual(profile);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ai/pairings",
      expect.objectContaining({
        body: JSON.stringify({ recipeId: "recipe-1", locale: "es" }),
      }),
    );

    vi.unstubAllGlobals();
  });

  it("expone el código de error y permite reintentar", async () => {
    storeCredentials();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "quota_exceeded" }), {
        status: 429,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() =>
      usePairingBlock("recipe-1", null),
    );

    await waitFor(() => expect(result.current.state.status).toBe("error"));

    expect(result.current.state.errorCode).toBe("quota_exceeded");
    expect(result.current.state.recommendation).toBeNull();

    await act(async () => {
      await result.current.actions.generate();
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});
