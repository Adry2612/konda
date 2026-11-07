import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { AiSettings } from "@/app/(app)/settings/ai-settings";
import {
  AI_CREDENTIALS_STORAGE_KEY,
  readAiCredentials,
} from "@/lib/ai/credentials";

function renderSettings() {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <AiSettings />
    </NextIntlClientProvider>,
  );
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("AiSettings", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("explica cómo configurar la clave cuando no hay ninguna", async () => {
    renderSettings();

    expect(
      await screen.findByText(/Konda usa tu propia clave/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Clave de API")).toHaveValue("");
    expect(
      screen.getByRole("link", { name: /Google AI Studio/ }),
    ).toHaveAttribute("href", "https://aistudio.google.com/apikey");
  });

  it("valida, guarda y muestra solo los últimos caracteres", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    renderSettings();

    await userEvent.type(
      screen.getByLabelText("Clave de API"),
      "AIzaSyCLAVE-COMPLETA-1234",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Validar y guardar" }),
    );

    expect(await screen.findByText("••••••••1234")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain(
      "AIzaSyCLAVE-COMPLETA-1234",
    );
    expect(readAiCredentials()?.apiKey).toBe("AIzaSyCLAVE-COMPLETA-1234");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/ai/validate");
    expect((init.headers as Record<string, string>)["x-ai-key"]).toBe(
      "AIzaSyCLAVE-COMPLETA-1234",
    );
    expect((init.headers as Record<string, string>)["x-ai-provider"]).toBe(
      "gemini",
    );
  });

  it("no guarda una clave rechazada y muestra el motivo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: "invalid_key" }, 401)),
    );

    renderSettings();

    await userEvent.type(screen.getByLabelText("Clave de API"), "clave-mala");
    await userEvent.click(
      screen.getByRole("button", { name: "Validar y guardar" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Google rechazó esta clave",
    );
    expect(readAiCredentials()).toBeNull();
  });

  it("elimina la clave tras confirmar y bloquea la vista configurada", async () => {
    window.localStorage.setItem(
      AI_CREDENTIALS_STORAGE_KEY,
      JSON.stringify({
        provider: "gemini",
        apiKey: "clave-secreta-9999",
        validatedAt: "2026-10-01T00:00:00.000Z",
      }),
    );

    renderSettings();

    expect(await screen.findByText("••••••••9999")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Eliminar" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Sí, eliminar la clave" }),
    );

    await waitFor(() => expect(readAiCredentials()).toBeNull());
    expect(screen.queryByText("••••••••9999")).not.toBeInTheDocument();
    expect(screen.getByText("Sin configurar")).toBeInTheDocument();
  });

  it("nunca precarga la clave completa al reemplazarla", async () => {
    window.localStorage.setItem(
      AI_CREDENTIALS_STORAGE_KEY,
      JSON.stringify({
        provider: "gemini",
        apiKey: "clave-secreta-9999",
        validatedAt: "2026-10-01T00:00:00.000Z",
      }),
    );

    renderSettings();

    await screen.findByText("••••••••9999");
    await userEvent.click(screen.getByRole("button", { name: "Reemplazar" }));

    expect(screen.getByLabelText("Clave de API")).toHaveValue("");
    expect(document.body.textContent).not.toContain("clave-secreta-9999");
  });
});
