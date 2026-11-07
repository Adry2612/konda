import { isChefMode, type ChefModeId } from "@/lib/chef-modes/catalog";

export const CHEF_MODE_STORAGE_KEY = "konda.chefMode";

const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined;
let cachedValue: ChefModeId | null = null;

function parse(raw: string | null): ChefModeId | null {
  return isChefMode(raw) ? raw : null;
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function readChefMode(): ChefModeId | null {
  if (typeof window === "undefined") {
    return null;
  }

  return parse(window.localStorage.getItem(CHEF_MODE_STORAGE_KEY));
}

/** Snapshot estable para useSyncExternalStore. */
export function getChefModeSnapshot(): ChefModeId | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(CHEF_MODE_STORAGE_KEY);

  if (raw === cachedRaw) {
    return cachedValue;
  }

  cachedRaw = raw;
  cachedValue = parse(raw);

  return cachedValue;
}

export function subscribeChefMode(listener: () => void): () => void {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CHEF_MODE_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveChefMode(mode: ChefModeId): void {
  window.localStorage.setItem(CHEF_MODE_STORAGE_KEY, mode);
  emit();
}

export function clearChefMode(): void {
  window.localStorage.removeItem(CHEF_MODE_STORAGE_KEY);
  emit();
}

export function setChefModeEnabled(enabled: boolean): void {
  if (enabled) {
    saveChefMode("bear");
  } else {
    clearChefMode();
  }
}

/** Cabecera que viaja a la extracción solo cuando el modo está activo. */
export function chefModeRequestHeaders(
  mode: ChefModeId | null,
): Record<string, string> {
  return mode ? { "x-chef-mode": mode } : {};
}
