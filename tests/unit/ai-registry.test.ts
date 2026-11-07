import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiProviderError } from "@/lib/ai/errors";
import {
  getProvider,
  registerProvider,
  resetProviders,
  supportedProviders,
} from "@/lib/ai/registry";
import type { AiProvider } from "@/lib/ai/types";

function fakeProvider(id = "fake"): AiProvider {
  return {
    id,
    validateKey: vi.fn(),
    extractRecipes: vi.fn(),
    extractRecipeFragments: vi.fn(),
    suggestSubstitutions: vi.fn(),
    inferPairingProfile: vi.fn(),
    narrateRecipe: vi.fn(),
    transcribeMedia: vi.fn(),
  };
}

describe("registro de proveedores", () => {
  beforeEach(() => {
    resetProviders();
  });

  it("devuelve una instancia del proveedor registrado", () => {
    const provider = fakeProvider();
    registerProvider("fake", () => provider);

    expect(getProvider("fake")).toBe(provider);
    expect(supportedProviders()).toContain("fake");
  });

  it("rechaza un proveedor desconocido sin tocar la red", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    expect(() => getProvider("inexistente")).toThrow(AiProviderError);

    try {
      getProvider("inexistente");
    } catch (error) {
      expect(error).toBeInstanceOf(AiProviderError);
      expect((error as AiProviderError).code).toBe("unsupported_provider");
      expect((error as AiProviderError).providerId).toBe("inexistente");
    }

    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
