import type { GoogleGenAI } from "@google/genai";
import { describe, expect, it, vi } from "vitest";
import { createGeminiProvider } from "@/lib/ai/gemini";

const profile = {
  weight: 3,
  fat: 4,
  acidity: 2,
  sweetness: 0,
  spice: 0,
  umami: 3,
  smoke: 1,
  salt: 3,
  sauce: false,
  protein: "fish",
  course: "main",
  temperature: "hot",
  cuisine: "mediterranean",
};

const input = {
  recipe: {
    title: "Pescado frito",
    description: null,
    ingredients: ["Pescado", "Aceite", "Limón"],
    steps: ["Fríe el pescado.", "Sirve con limón."],
    cookingMethod: "fry",
    category: "fish",
    mainIngredient: "Pescado",
    mealType: "dinner",
  },
};

function fakeClient(generateContent: ReturnType<typeof vi.fn>) {
  return {
    models: { generateContent },
  } as unknown as GoogleGenAI;
}

describe("inferPairingProfile", () => {
  it("devuelve un perfil válido", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValue({ text: JSON.stringify(profile) });
    const provider = createGeminiProvider({
      createClient: () => fakeClient(generateContent),
    });

    const result = await provider.inferPairingProfile(input, "clave");

    expect(result).toEqual(profile);
    expect(generateContent.mock.calls[0][0].config.responseMimeType).toBe(
      "application/json",
    );
  });

  it("rechaza un JSON inválido", async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: "no es json" });
    const provider = createGeminiProvider({
      createClient: () => fakeClient(generateContent),
    });

    await expect(
      provider.inferPairingProfile(input, "clave"),
    ).rejects.toMatchObject({ code: "invalid_result" });
  });

  it("rechaza un perfil fuera de rango", async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValue({ text: JSON.stringify({ ...profile, spice: 9 }) });
    const provider = createGeminiProvider({
      createClient: () => fakeClient(generateContent),
    });

    await expect(
      provider.inferPairingProfile(input, "clave"),
    ).rejects.toMatchObject({ code: "invalid_result" });
  });

  it("respeta el tiempo máximo", async () => {
    const generateContent = vi.fn().mockReturnValue(new Promise(() => {}));
    const provider = createGeminiProvider({
      createClient: () => fakeClient(generateContent),
      timeoutMs: 10,
    });

    await expect(
      provider.inferPairingProfile(input, "clave"),
    ).rejects.toMatchObject({ code: "timeout" });
  });

  it("propaga un error del proveedor", async () => {
    const generateContent = vi.fn().mockRejectedValue({ status: 401 });
    const provider = createGeminiProvider({
      createClient: () => fakeClient(generateContent),
    });

    await expect(
      provider.inferPairingProfile(input, "clave"),
    ).rejects.toMatchObject({ code: "invalid_key" });
  });
});
