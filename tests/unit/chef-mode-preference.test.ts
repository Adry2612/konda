import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CHEF_MODE_STORAGE_KEY,
  clearChefMode,
  getChefModeSnapshot,
  readChefMode,
  saveChefMode,
  setChefModeEnabled,
  subscribeChefMode,
} from "@/lib/chef-modes/preference";

describe("preferencia del modo de chef", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("empieza desactivada", () => {
    expect(readChefMode()).toBeNull();
    expect(getChefModeSnapshot()).toBeNull();
  });

  it("guarda y lee el modo bear", () => {
    saveChefMode("bear");

    expect(window.localStorage.getItem(CHEF_MODE_STORAGE_KEY)).toBe("bear");
    expect(readChefMode()).toBe("bear");
    expect(getChefModeSnapshot()).toBe("bear");
  });

  it("se conserva al volver a cargar el módulo", async () => {
    saveChefMode("bear");
    vi.resetModules();

    const reloaded = await import("@/lib/chef-modes/preference");

    expect(reloaded.readChefMode()).toBe("bear");
    expect(reloaded.getChefModeSnapshot()).toBe("bear");
  });

  it("descarta un valor corrupto o desconocido", () => {
    window.localStorage.setItem(CHEF_MODE_STORAGE_KEY, "otro");
    expect(getChefModeSnapshot()).toBeNull();

    window.localStorage.setItem(CHEF_MODE_STORAGE_KEY, '"bear"');
    expect(readChefMode()).toBeNull();
  });

  it("activa y desactiva con el interruptor", () => {
    setChefModeEnabled(true);
    expect(readChefMode()).toBe("bear");

    setChefModeEnabled(false);
    expect(readChefMode()).toBeNull();
  });

  it("notifica a los suscriptores al guardar y borrar", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeChefMode(listener);

    saveChefMode("bear");
    clearChefMode();
    unsubscribe();
    saveChefMode("bear");

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("escucha los cambios de otra pestaña", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeChefMode(listener);

    window.dispatchEvent(
      new StorageEvent("storage", { key: CHEF_MODE_STORAGE_KEY }),
    );
    unsubscribe();

    expect(listener).toHaveBeenCalledOnce();
  });
});
