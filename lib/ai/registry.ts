import { AiProviderError } from "@/lib/ai/errors";
import type { AiProvider } from "@/lib/ai/types";

const factories = new Map<string, () => AiProvider>();

export function registerProvider(
  id: string,
  factory: () => AiProvider,
): void {
  factories.set(id, factory);
}

/**
 * Devuelve una instancia del proveedor o falla antes de tocar la red.
 */
export function getProvider(id: string): AiProvider {
  const factory = factories.get(id);

  if (!factory) {
    throw new AiProviderError("unsupported_provider", id);
  }

  return factory();
}

export function supportedProviders(): string[] {
  return [...factories.keys()];
}

/** Solo para pruebas: deja el registro vacío. */
export function resetProviders(): void {
  factories.clear();
}
