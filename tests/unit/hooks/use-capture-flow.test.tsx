import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  findDuplicateRecipe: vi.fn(),
  saveRecipeDraft: vi.fn(),
  importMarkdownFile: vi.fn(),
  discardPendingRecipe: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));

vi.mock("@/app/(app)/recipes/new/actions", () => ({
  findDuplicateRecipe: mocks.findDuplicateRecipe,
  saveRecipeDraft: mocks.saveRecipeDraft,
}));

vi.mock("@/app/(app)/recipes/new/import-actions", () => ({
  importMarkdownFile: mocks.importMarkdownFile,
}));

vi.mock("@/app/(app)/recipes/pending/actions", () => ({
  discardPendingRecipe: mocks.discardPendingRecipe,
}));

import { AI_CREDENTIALS_STORAGE_KEY } from "@/lib/ai/credentials";
import { useCaptureFlow } from "@/hooks/capture/use-capture-flow";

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

function submitEvent() {
  return {
    preventDefault: vi.fn(),
  } as unknown as React.FormEvent<HTMLFormElement>;
}

describe("useCaptureFlow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mocks.push.mockReset();
    mocks.refresh.mockReset();
    mocks.findDuplicateRecipe.mockReset().mockResolvedValue(null);
    mocks.saveRecipeDraft.mockReset().mockResolvedValue({ ok: true, id: "r1" });
    mocks.discardPendingRecipe.mockReset().mockResolvedValue({ ok: true });
    mocks.importMarkdownFile.mockReset().mockResolvedValue({
      ok: true,
      imported: 1,
      skipped: 0,
      imagesSkipped: 0,
      coversRecovered: 0,
      truncated: false,
      items: [],
    });
  });

  it("conserva la URL y el texto al alternar los modos", () => {
    const { result } = renderHook(() => useCaptureFlow());

    act(() => {
      result.current.actions.setUrl("https://youtu.be/abc123");
      result.current.actions.setText("Receta escrita");
    });

    act(() => result.current.actions.setMode("text"));
    expect(result.current.state.url).toBe("https://youtu.be/abc123");
    expect(result.current.state.text).toBe("Receta escrita");

    act(() => result.current.actions.setMode("url"));
    expect(result.current.state.url).toBe("https://youtu.be/abc123");
    expect(result.current.state.text).toBe("Receta escrita");
  });

  it("detecta un duplicado antes de llamar al proveedor", async () => {
    storeCredentials();
    mocks.findDuplicateRecipe.mockResolvedValue({
      id: "existente",
      title: "Ramen ya guardado",
    });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useCaptureFlow());

    act(() => result.current.actions.setUrl("https://youtu.be/abc123"));
    await act(async () => {
      await result.current.actions.submit(submitEvent());
    });

    expect(result.current.state.duplicate).toEqual({
      id: "existente",
      title: "Ramen ya guardado",
    });
    expect(result.current.state.pendingInput).toMatchObject({
      kind: "youtube",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("expone el código de error sin texto y reintenta con la última entrada", async () => {
    storeCredentials();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "invalid_key" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useCaptureFlow());

    act(() => result.current.actions.setUrl("https://youtu.be/abc123"));
    await act(async () => {
      await result.current.actions.submit(submitEvent());
    });

    await waitFor(() =>
      expect(result.current.state.error).toEqual({
        code: "invalid_key",
        action: "settings",
      }),
    );

    await act(async () => {
      result.current.actions.retry();
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it("marca el error de clasificación como código", async () => {
    const { result } = renderHook(() => useCaptureFlow());

    act(() => result.current.actions.setUrl("no-es-una-url"));
    await act(async () => {
      await result.current.actions.submit(submitEvent());
    });

    expect(result.current.state.error).toEqual({ code: "invalid_url" });
    expect(mocks.findDuplicateRecipe).not.toHaveBeenCalled();
  });

  it("importa markdown y conserva el texto escrito", async () => {
    storeCredentials();
    const { result } = renderHook(() => useCaptureFlow());

    act(() => result.current.actions.setText("Texto previo"));

    const file = new File(["# Tortilla\nIngredientes."], "recetas.md", {
      type: "text/markdown",
    });

    await act(async () => {
      await result.current.actions.importFiles([file]);
    });

    await waitFor(() =>
      expect(result.current.state.importResult).toMatchObject({
        ok: true,
        imported: 1,
      }),
    );
    expect(result.current.state.text).toBe("Texto previo");
    expect(mocks.refresh).toHaveBeenCalled();
  });
});
