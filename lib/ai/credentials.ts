export const AI_CREDENTIALS_STORAGE_KEY = "konda.ai";
export const DEFAULT_AI_PROVIDER = "gemini";

export type StoredAiCredentials = {
  provider: string;
  apiKey: string;
  validatedAt: string;
};

const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined;
let cachedValue: StoredAiCredentials | null = null;

function isStoredCredentials(value: unknown): value is StoredAiCredentials {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.provider === "string" &&
    typeof candidate.apiKey === "string" &&
    candidate.apiKey.length > 0 &&
    typeof candidate.validatedAt === "string"
  );
}

function parse(raw: string | null): StoredAiCredentials | null {
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return isStoredCredentials(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function readAiCredentials(): StoredAiCredentials | null {
  if (typeof window === "undefined") {
    return null;
  }

  return parse(window.localStorage.getItem(AI_CREDENTIALS_STORAGE_KEY));
}

/**
 * Snapshot estable para useSyncExternalStore: solo cambia la referencia
 * cuando cambia el valor almacenado.
 */
export function getAiCredentialsSnapshot(): StoredAiCredentials | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(AI_CREDENTIALS_STORAGE_KEY);

  if (raw === cachedRaw) {
    return cachedValue;
  }

  cachedRaw = raw;
  cachedValue = parse(raw);

  return cachedValue;
}

export function subscribeAiCredentials(listener: () => void): () => void {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === AI_CREDENTIALS_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveAiCredentials(credentials: StoredAiCredentials): void {
  window.localStorage.setItem(
    AI_CREDENTIALS_STORAGE_KEY,
    JSON.stringify(credentials),
  );
  emit();
}

export function clearAiCredentials(): void {
  window.localStorage.removeItem(AI_CREDENTIALS_STORAGE_KEY);
  emit();
}

export function maskApiKey(apiKey: string): string {
  const visible = apiKey.slice(-4);
  return `••••••••${visible}`;
}

export function aiRequestHeaders(
  credentials: Pick<StoredAiCredentials, "provider" | "apiKey">,
): Record<string, string> {
  return {
    "content-type": "application/json",
    "x-ai-provider": credentials.provider,
    "x-ai-key": credentials.apiKey,
  };
}
