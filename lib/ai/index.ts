import { registerProvider, resetProviders } from "@/lib/ai/registry";
import { createGeminiProvider } from "@/lib/ai/gemini";

export function registerBuiltInProviders(): void {
  resetProviders();
  registerProvider("gemini", () => createGeminiProvider());
}

registerBuiltInProviders();

export {
  getProvider,
  registerProvider,
  resetProviders,
  supportedProviders,
} from "@/lib/ai/registry";
export { AiProviderError, isAiProviderError } from "@/lib/ai/errors";
export type {
  AiOperation,
  AiProvider,
  ExtractInput,
  Substitution,
  SubstitutionInput,
} from "@/lib/ai/types";
