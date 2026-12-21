import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";

const mocks = vi.hoisted(() => ({
  credentials: { provider: "gemini", apiKey: "clave", validatedAt: "2026-01-01" } as
    | { provider: string; apiKey: string; validatedAt: string }
    | null,
  saveRecipeDraft: vi.fn(),
  discardPendingRecipe: vi.fn(),
  push: vi.fn(),
  readSseEvents: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: vi.fn() }),
}));

vi.mock("@/lib/ai/credentials", () => ({
  aiRequestHeaders: () => ({}),
  getAiCredentialsSnapshot: () => mocks.credentials,
  subscribeAiCredentials: () => () => undefined,
}));

vi.mock("@/lib/capture/sse", () => ({
  readSseEvents: mocks.readSseEvents,
}));

vi.mock("@/app/(app)/recipes/new/actions", () => ({
  saveRecipeDraft: mocks.saveRecipeDraft,
}));

vi.mock("@/app/(app)/recipes/pending/actions", () => ({
  discardPendingRecipe: mocks.discardPendingRecipe,
}));

const { PendingReview } = await import(
  "@/app/(app)/recipes/pending/[id]/pending-review"
);

const pending = {
  id: "p1",
  title: "Tortilla de patatas",
  sourceName: "recetas.md",
  body: "# Tortilla de patatas\nIngredientes y pasos.",
  coverUrl: null,
  createdAt: "2026-11-07T10:00:00.000Z",
};

const draft = {
  title: "Tortilla de patatas",
  description: null,
  prepMinutes: 10,
  cookMinutes: 20,
  waitMinutes: null,
  servings: 4,
  servingsEstimated: false,
  difficulty: "easy",
  mealType: "lunch",
  dishType: "quick",
  foodType: "savory",
  isFit: false,
  category: "eggs",
  cookingMethod: "pan",
  mainIngredient: "Patata",
  ingredients: [
    { name: "Patata", quantity: 1, unit: "kg", note: null, firstStep: 1 },
  ],
  steps: [
    { instruction: "Cuaja la tortilla.", durationSeconds: 300, temperatures: [] },
  ],
  miseEnPlace: null,
  tags: [],
  equipment: ["Sartén"],
  tips: ["No cuajes demasiado la tortilla."],
  macros: {
    kcal: 150,
    protein: 8,
    carbs: 12,
    fat: 9,
    estimated: true,
    basis: "per100g",
    totalGrams: 650,
  },
  sourceUrl: null,
  sourceKind: "text",
  styled: null,
  sourceThumbnailUrl: null,
};

function renderReview() {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <PendingReview pending={pending} />
    </NextIntlClientProvider>,
  );
}

describe("PendingReview", () => {
  beforeEach(() => {
    mocks.credentials = {
      provider: "gemini",
      apiKey: "clave",
      validatedAt: "2026-01-01",
    };
    mocks.saveRecipeDraft.mockReset().mockResolvedValue({ ok: true, id: "r1" });
    mocks.discardPendingRecipe.mockReset().mockResolvedValue({ ok: true });
    mocks.push.mockReset();
    mocks.readSseEvents.mockReset();
  });

  it("explica que falta la clave sin perder la pendiente", () => {
    mocks.credentials = null;
    renderReview();

    expect(screen.getByText("Falta tu clave de IA")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Configurar la clave" }),
    ).toHaveAttribute("href", "/settings");
    expect(
      screen.getByText("Tortilla de patatas"),
    ).toBeInTheDocument();
  });

  it("extrae la receta y muestra la revisión con consejos", async () => {
    mocks.readSseEvents.mockImplementation(async function* () {
      yield { event: "stage", data: { id: "structuring" } };
      yield { event: "result", data: { recipes: [draft] } };
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => "text/event-stream" },
        body: {},
      }),
    );

    renderReview();
    await userEvent.click(
      screen.getByRole("button", { name: "Extraer y revisar" }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Guardar receta" }),
      ).toBeInTheDocument(),
    );
    expect(
      screen.getByText("No cuajes demasiado la tortilla."),
    ).toBeInTheDocument();

    const steps = screen.getByRole("heading", { level: 2, name: "Pasos" });
    const tips = screen.getByRole("heading", { level: 2, name: "Consejos" });

    expect(tips).toHaveClass("font-mono");
    expect(tips).toHaveClass("uppercase");
    expect(
      steps.compareDocumentPosition(tips) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(fetch).toHaveBeenCalledWith(
      "/api/ai/extract",
      expect.objectContaining({
        body: JSON.stringify({
          input: { kind: "text", text: pending.body },
        }),
      }),
    );
  });

  it("mantiene la pendiente si la extracción falla", async () => {
    mocks.readSseEvents.mockImplementation(async function* () {
      yield { event: "error", data: { error: "invalid_result" } };
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => "text/event-stream" },
        body: {},
      }),
    );

    renderReview();
    await userEvent.click(
      screen.getByRole("button", { name: "Extraer y revisar" }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Reintentar" }),
      ).toBeInTheDocument(),
    );
    expect(
      screen.getByText(/No se pudo extraer una receta/),
    ).toBeInTheDocument();
  });
});
