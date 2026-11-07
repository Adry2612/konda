import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { CaptureFlow } from "@/app/(app)/recipes/new/capture-flow";
import { AI_CREDENTIALS_STORAGE_KEY } from "@/lib/ai/credentials";
import { CHEF_MODE_STORAGE_KEY } from "@/lib/chef-modes/preference";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  findDuplicateRecipe: vi.fn(),
  saveRecipeDraft: vi.fn(),
  importMarkdownFile: vi.fn(),
  discardPendingRecipe: vi.fn(),
  refresh: vi.fn(),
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

const recipe = {
  title: "Ramen de miso",
  description: null,
  prepMinutes: 20,
  cookMinutes: 30,
  waitMinutes: 480,
  servings: 4,
  servingsEstimated: false,
  difficulty: "medium",
  mealType: "dinner",
  dishType: "spoon",
  category: "soups",
  cookingMethod: "stew",
  mainIngredient: "Miso",
  ingredients: [
    { name: "Miso", quantity: 2, unit: "cucharadas", note: null, firstStep: 1 },
    { name: "Pimienta", quantity: null, unit: null, note: "al gusto", firstStep: 2 },
  ],
  steps: [
    { instruction: "Calienta el caldo.", durationSeconds: 600 },
    { instruction: "Sirve.", durationSeconds: null },
  ],
  macros: {
    kcal: 120,
    protein: 6,
    carbs: 10,
    fat: 4,
    estimated: true,
    basis: "per100g",
    totalGrams: 1200,
  },
  sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  sourceKind: "youtube",
};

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

function renderFlow(pendingCount = 0) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <CaptureFlow pendingCount={pendingCount} />
    </NextIntlClientProvider>,
  );
}

async function submitUrl(url: string) {
  await userEvent.type(screen.getByLabelText("URL del vídeo"), url);
  await userEvent.click(screen.getByRole("button", { name: "Extraer receta" }));
}

describe("CaptureFlow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mocks.push.mockReset();
    mocks.refresh.mockReset();
    mocks.discardPendingRecipe.mockReset().mockResolvedValue({ ok: true });
    mocks.findDuplicateRecipe.mockReset().mockResolvedValue(null);
    mocks.saveRecipeDraft.mockReset().mockResolvedValue({ ok: true, id: "r1" });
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

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("bloquea la captura sin clave y enlaza a ajustes", () => {
    renderFlow();

    expect(screen.getByText("Falta tu clave de IA")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Falta tu clave de IA",
    );
    expect(
      screen.getByRole("link", { name: "Configurar la clave" }),
    ).toHaveAttribute("href", "/settings");
    expect(screen.queryByLabelText("URL del vídeo")).not.toBeInTheDocument();
    expect(
      screen.getByText("Añadir archivo markdown"),
    ).toBeInTheDocument();
  });

  it("conserva la URL y el texto al alternar los modos de origen", async () => {
    storeCredentials();
    renderFlow();

    await userEvent.type(
      screen.getByLabelText("URL del vídeo"),
      "https://youtu.be/abc123",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Desde texto" }),
    );
    await userEvent.type(
      screen.getByLabelText("Receta o transcripción"),
      "Receta escrita",
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Desde un vídeo" }),
    );
    expect(screen.getByLabelText("URL del vídeo")).toHaveValue(
      "https://youtu.be/abc123",
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Desde texto" }),
    );
    expect(screen.getByLabelText("Receta o transcripción")).toHaveValue(
      "Receta escrita",
    );
  });

  it("importa un markdown sin borrar el texto escrito", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "invalid_result" }), {
          status: 422,
          headers: { "content-type": "application/json" },
        }),
      ),
    );
    mocks.importMarkdownFile.mockResolvedValue({
      ok: true,
      imported: 2,
      skipped: 0,
      imagesSkipped: 0,
      coversRecovered: 0,
      truncated: false,
      items: [],
    });
    const { container } = renderFlow(3);

    await userEvent.click(screen.getByRole("button", { name: "Desde texto" }));
    await userEvent.type(
      screen.getByLabelText("Receta o transcripción"),
      "Texto previo",
    );

    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const file = new File(
      ["# Tortilla\nIngredientes.\n# Croquetas\nIngredientes."],
      "recetas.md",
      { type: "text/markdown" },
    );

    await userEvent.upload(input, file);

    await waitFor(() =>
      expect(mocks.importMarkdownFile).toHaveBeenCalledWith({
        fileName: "recetas.md",
        text: "# Tortilla\nIngredientes.\n# Croquetas\nIngredientes.",
      }),
    );
    expect(screen.getByLabelText("Receta o transcripción")).toHaveValue(
      "Texto previo",
    );
    expect(
      screen.getByText("2 recetas nuevas · 0 ya estaban importadas"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver recetas pendientes (3)" }),
    ).toHaveAttribute("href", "/recipes/pending");
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("rechaza un archivo que no es markdown sin perder el texto", async () => {
    storeCredentials();
    const { container } = renderFlow();

    await userEvent.click(screen.getByRole("button", { name: "Desde texto" }));
    await userEvent.type(
      screen.getByLabelText("Receta o transcripción"),
      "Texto previo",
    );

    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    fireEvent.change(input, {
      target: {
        files: [new File(["contenido"], "recetas.txt", { type: "text/plain" })],
      },
    });

    expect(mocks.importMarkdownFile).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Solo se admiten archivos .md o .markdown.",
    );
    expect(screen.getByLabelText("Receta o transcripción")).toHaveValue(
      "Texto previo",
    );
  });

  it("acepta una URL de TikTok y envía la extracción social", async () => {
    storeCredentials();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    renderFlow();
    await submitUrl("https://www.tiktok.com/@chef/video/123");
    await screen.findByText("Revisa la receta");

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(init.body)) as {
      input: { kind: string; platform?: string; url?: string };
    };

    expect(body.input).toMatchObject({
      kind: "social",
      platform: "tiktok",
      url: "https://www.tiktok.com/@chef/video/123",
    });
  });

  it("acepta una URL de Instagram y envía la extracción social", async () => {
    storeCredentials();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    renderFlow();
    await submitUrl("https://www.instagram.com/reel/Cx3fO5WoWo5/");
    await screen.findByText("Revisa la receta");

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const body = JSON.parse(String(init.body)) as {
      input: { kind: string; platform?: string; url?: string };
    };

    expect(body.input).toMatchObject({
      kind: "social",
      platform: "instagram",
      url: "https://www.instagram.com/reel/Cx3fO5WoWo5/",
    });
  });

  it("rechaza una URL que no es válida", async () => {
    storeCredentials();
    renderFlow();

    await submitUrl("no-es-una-url");

    expect(
      await screen.findByText(/Esa URL no es válida/),
    ).toBeInTheDocument();
    expect(mocks.findDuplicateRecipe).not.toHaveBeenCalled();
  });

  it("extrae, revisa y guarda la receta", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");

    expect(await screen.findByText("Revisa la receta")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Ramen de miso" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Nueva receta")).not.toBeInTheDocument();
    expect(screen.queryByText("Origen")).not.toBeInTheDocument();
    expect(screen.getByText("Ingredientes")).toBeInTheDocument();
    expect(screen.getByText("Paso 1")).toBeInTheDocument();
    expect(screen.getByText("Paso 2")).toBeInTheDocument();
    expect(screen.queryByLabelText("Categoría")).not.toBeInTheDocument();
    expect(await screen.findByTitle("Vídeo de Ramen de miso")).toBeInTheDocument();
    expect(screen.getByTitle("Vídeo de Ramen de miso").parentElement?.className).toContain(
      "aspect-video",
    );
    expect(screen.getByText("al gusto")).toBeInTheDocument();
    expect(screen.getByText("Estimado")).toBeInTheDocument();
    expect(mocks.findDuplicateRecipe).toHaveBeenCalledWith(
      "https://www.youtube.com/watch?v=abc123",
    );

    await userEvent.click(screen.getByRole("button", { name: "Guardar receta" }));

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/recipes/r1"));
    expect(mocks.saveRecipeDraft).toHaveBeenCalledOnce();
  });

  it("muestra los tiempos separados, los comensales y la clasificación", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    expect(screen.getByText("Activo")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Activo/ }));
    expect(screen.getByText("20 min de preparación")).toBeInTheDocument();
    expect(screen.getByText("30 min de cocción")).toBeInTheDocument();
    expect(screen.getByText("8h de espera")).toBeInTheDocument();
    const servingsGroup = screen.getByRole("group", { name: "Raciones" });
    expect(within(servingsGroup).getByText("4")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Información adicional" }),
    );
    expect(
      screen.getByRole("button", { name: "Por ración" }),
    ).toBeInTheDocument();
  });

  it("muestra etiquetas curadas y utensilios quitables", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            recipes: [
              {
                ...recipe,
                tags: ["quick", "vegetarian"],
                equipment: ["Sartén", "Batidora"],
              },
            ],
            warnings: [],
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    expect(screen.getByText("Rápida")).toBeInTheDocument();
    expect(screen.getByText("Vegetariana")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Quitar Sartén" }),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Quitar Sartén" }),
    );

    expect(
      screen.queryByRole("button", { name: "Quitar Sartén" }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Guardar receta" }),
    );

    await waitFor(() =>
      expect(mocks.saveRecipeDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: ["quick", "vegetarian"],
          equipment: ["Batidora"],
        }),
        null,
        null,
      ),
    );
  });

  it("muestra ocho ingredientes y despliega el resto con un botón", async () => {
    storeCredentials();
    const longIngredients = Array.from({ length: 10 }, (_, index) => ({
      name: `Ingrediente ${index + 1}`,
      quantity: index + 1,
      unit: "g",
      note: null,
      firstStep: null,
    }));
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            recipes: [{ ...recipe, ingredients: longIngredients }],
            warnings: [],
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    const list = document.getElementById("review-ingredients-list");

    expect(list?.querySelectorAll("li")).toHaveLength(8);
    expect(
      screen.getByRole("button", { name: "Mostrar todos (2 más)" }),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Mostrar todos (2 más)" }),
    );

    expect(list?.querySelectorAll("li")).toHaveLength(10);
    expect(
      screen.getByRole("button", { name: "Mostrar menos" }),
    ).toBeInTheDocument();
  });

  it("ordena ingredientes antes que pasos y macros al final", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    const ingredients = screen.getByRole("heading", {
      name: "Ingredientes",
    });
    const steps = screen.getByRole("heading", { name: "Pasos" });
    const macros = screen.getByText("Información nutricional");

    expect(
      ingredients.compareDocumentPosition(steps) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      steps.compareDocumentPosition(macros) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("no ofrece campos editables para los tiempos", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    expect(
      screen.queryByRole("spinbutton", { name: "Preparación (min)" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("spinbutton", { name: "Cocción (min)" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("spinbutton", { name: "Espera (min)" }),
    ).not.toBeInTheDocument();
    expect(screen.queryAllByRole("spinbutton")).toHaveLength(0);
  });

  it("guarda los comensales corregidos sin tocar los tiempos ni la clasificación", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    const decrease = screen.getByRole("button", { name: "Quitar una ración" });
    await userEvent.click(decrease);
    await userEvent.click(decrease);

    await userEvent.click(
      screen.getByRole("button", { name: "Guardar receta" }),
    );

    await waitFor(() =>
      expect(mocks.saveRecipeDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          prepMinutes: 20,
          cookMinutes: 30,
          waitMinutes: 480,
          servings: 2,
          servingsEstimated: false,
          cookingMethod: "stew",
          mainIngredient: "Miso",
          category: "soups",
        }),
        null,
        null,
      ),
    );
  });

  it("conserva el mise en place y las temperaturas al ajustar los comensales", async () => {
    storeCredentials();
    const recipeWithPrep = {
      ...recipe,
      miseEnPlace: ["Pela la cebolla", "Calienta el caldo"],
      steps: [
        {
          ...recipe.steps[0],
          temperatures: [
            { celsius: 180, context: "oil", source: "recipe" },
            { celsius: 75, context: "internal", source: "suggested" },
          ],
        },
        recipe.steps[1],
      ],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ recipes: [recipeWithPrep], warnings: [] }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    await userEvent.click(
      screen.getByRole("button", { name: "Quitar una ración" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar receta" }),
    );

    await waitFor(() => expect(mocks.saveRecipeDraft).toHaveBeenCalled());

    const saved = mocks.saveRecipeDraft.mock.calls[0][0] as {
      servings: number;
      miseEnPlace: string[] | null;
      steps: Array<{
        temperatures: Array<{
          celsius: number;
          context: string;
          source: string;
        }>;
      }>;
    };

    expect(saved.servings).toBe(3);
    expect(saved.miseEnPlace).toEqual([
      "Pela la cebolla",
      "Calienta el caldo",
    ]);
    expect(saved.steps[0].temperatures).toEqual([
      { celsius: 180, context: "oil", source: "recipe" },
      { celsius: 75, context: "internal", source: "suggested" },
    ]);
    expect(saved.steps[1].temperatures).toEqual([]);
  });

  it("anota términos en la revisión sin alterar el borrador guardado", async () => {
    storeCredentials();
    const annotated = {
      ...recipe,
      miseEnPlace: ["Prepara el mise en place"],
      steps: [
        {
          instruction: "Saltea la cebolla en juliana.",
          durationSeconds: 600,
        },
        recipe.steps[1],
      ],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ recipes: [annotated], warnings: [] }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    await userEvent.click(
      screen.getByRole("button", { name: "Saltea" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Definición de saltear" }),
    ).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Guardar receta" }),
    );
    await waitFor(() => expect(mocks.saveRecipeDraft).toHaveBeenCalled());

    const saved = mocks.saveRecipeDraft.mock.calls[0][0] as {
      miseEnPlace: string[] | null;
      steps: Array<{ instruction: string }>;
    };

    expect(saved.steps[0].instruction).toBe(
      "Saltea la cebolla en juliana.",
    );
    expect(saved.miseEnPlace).toEqual(["Prepara el mise en place"]);
  });

  it("muestra el mise en place en la revisión sin numerarlo como paso", async () => {    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            recipes: [
              {
                ...recipe,
                miseEnPlace: ["Pela la cebolla", "Calienta el caldo"],
              },
            ],
            warnings: [],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    const mise = screen.getByText("Mise en place");

    expect(screen.getByText("Pela la cebolla")).toBeInTheDocument();
    expect(screen.getByText("Calienta el caldo")).toBeInTheDocument();
    expect(screen.getByText("01")).toBeInTheDocument();
    expect(mise.closest("section")).not.toContainElement(
      screen.getByText("01"),
    );
  });

  it("limita las raciones entre 1 y 50 con los botones", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    const decrease = screen.getByRole("button", { name: "Quitar una ración" });
    const increase = screen.getByRole("button", { name: "Añadir una ración" });
    const group = screen.getByRole("group", { name: "Raciones" });

    await userEvent.click(decrease);
    await userEvent.click(decrease);
    await userEvent.click(decrease);

    expect(within(group).getByText("1")).toBeInTheDocument();
    expect(decrease).toBeDisabled();
    expect(increase).toBeEnabled();
    expect(mocks.saveRecipeDraft).not.toHaveBeenCalled();
  });

  it("muestra el error de clave inválida con enlace a ajustes", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "invalid_key" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://youtu.be/abc123");

    expect(
      await screen.findByText(/Tu clave de IA no es válida/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Configurar la clave" }),
    ).toHaveAttribute("href", "/settings");
  });

  it.each([
    ["quota_exceeded", 429, /sin cuota/],
    ["timeout", 504, /tardó demasiado/],
    ["provider_unavailable", 502, /no está disponible ahora mismo/],
    ["model_unavailable", 503, /modelo de IA configurado/],
    ["invalid_result", 422, /No se pudo extraer una receta/],
  ])("traduce el error %s a un mensaje propio", async (code, status, expected) => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: code }), {
          status,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://youtu.be/abc123");

    expect(await screen.findByText(expected)).toBeInTheDocument();
  });

  it("un 403 de permisos ofrece pegar el texto", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "permission_denied" }), {
          status: 403,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://youtu.be/abc123");

    expect(
      await screen.findByText(/Google denegó el acceso/),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Usar texto" }));

    expect(screen.getByLabelText("Receta o transcripción")).toBeVisible();
  });

  it("muestra la clasificación y las etiquetas como texto, sin controles", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            recipes: [{ ...recipe, tags: ["quick"] }],
            warnings: [],
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await screen.findByText("Revisa la receta");

    expect(screen.getByText("Guiso")).toBeInTheDocument();
    expect(screen.getByText("Cena")).toBeInTheDocument();
    expect(screen.getByText("Rápida")).toBeInTheDocument();
    expect(screen.getAllByText("Miso").length).toBeGreaterThan(0);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryAllByRole("spinbutton")).toHaveLength(0);
  });

  it("coloca el Short en vertical junto a la revisión", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            recipes: [
              {
                ...recipe,
                sourceUrl: "https://www.youtube.com/shorts/00RriFTC-no",
              },
            ],
            warnings: [],
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/shorts/00RriFTC-no");
    await screen.findByText("Revisa la receta");

    const frame = screen.getByTitle("Vídeo de Ramen de miso");

    expect(frame.parentElement?.className).toContain("aspect-[9/16]");
    expect(frame).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/00RriFTC-no",
    );
  });

  it("muestra el reproductor nativo vertical de TikTok en la revisión", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            recipes: [
              {
                ...recipe,
                sourceKind: "tiktok",
                sourceUrl: "https://www.tiktok.com/@chef/video/123",
              },
            ],
            warnings: [],
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.tiktok.com/@chef/video/123");
    await screen.findByText("Revisa la receta");

    const video = screen.getByLabelText("Vídeo de Ramen de miso", {
      selector: "video",
    });

    expect(video.getAttribute("src")).toContain(
      "/api/media/stream?url=https%3A%2F%2Fwww.tiktok.com%2F%40chef%2Fvideo%2F123",
    );
    expect(video.parentElement?.className).toContain("aspect-[9/16]");
  });

  it("no muestra vídeo cuando la receta viene de texto", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            recipes: [{ ...recipe, sourceKind: "text", sourceUrl: null }],
            warnings: [],
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://youtu.be/abc123");
    await screen.findByText("Revisa la receta");

    expect(screen.queryByTitle(/Vídeo de/)).not.toBeInTheDocument();
  });

  it("avisa cuando el borrador llegó incompleto", async () => {
    storeCredentials();
    mocks.saveRecipeDraft.mockResolvedValue({
      ok: false,
      error: "invalid_draft",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await screen.findByText("Revisa la receta");
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar receta" }),
    );

    expect(
      await screen.findByText(/llegó incompleta/),
    ).toBeInTheDocument();
  });

  it("descarta el borrador sin guardar", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://youtu.be/abc123");
    await screen.findByText("Revisa la receta");

    await userEvent.click(screen.getByRole("button", { name: "Descartar" }));

    expect(screen.getByLabelText("URL del vídeo")).toBeInTheDocument();
    expect(mocks.saveRecipeDraft).not.toHaveBeenCalled();
  });

  it("guarda y avanza a la siguiente receta", async () => {
    storeCredentials();
    const second = { ...recipe, title: "Ensalada de miso" };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ recipes: [recipe, second], warnings: [] }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    expect(screen.getByText("Receta 1 de 2")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Ramen de miso" }),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Guardar y siguiente" }),
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: "Ensalada de miso" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Receta 2 de 2")).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Guardar receta" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Recetas revisadas" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Has guardado 2 y descartado 0."),
    ).toBeInTheDocument();
    expect(mocks.saveRecipeDraft).toHaveBeenCalledTimes(2);
  }, 15_000);

  it("descarta y avanza sin guardar", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            recipes: [recipe, { ...recipe, title: "Ensalada de miso" }],
            warnings: [],
          }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");
    await screen.findByText("Revisa la receta");

    await userEvent.click(
      screen.getByRole("button", { name: "Descartar y siguiente" }),
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: "Ensalada de miso" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Descartar" }));

    expect(
      await screen.findByText("Has guardado 0 y descartado 2."),
    ).toBeInTheDocument();
    expect(mocks.saveRecipeDraft).not.toHaveBeenCalled();
  }, 15_000);

  it("avisa cuando parte del vídeo no se pudo procesar", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ recipes: [recipe], warnings: ["partial"] }),
          {
            status: 200,
            headers: { "content-type": "application/json" },
          },
        ),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");

    expect(
      await screen.findByText(/Parte del vídeo no se pudo procesar/),
    ).toBeInTheDocument();
  });

  it("avisa de un duplicado antes de llamar al proveedor", async () => {
    storeCredentials();
    mocks.findDuplicateRecipe.mockResolvedValue({
      id: "existente",
      title: "Ramen ya guardado",
    });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    renderFlow();
    await submitUrl("https://youtu.be/abc123");

    expect(
      await screen.findByText("Ese vídeo ya está en tu biblioteca"),
    ).toBeInTheDocument();
    expect(screen.getByText("Ramen ya guardado")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Ese vídeo ya está en tu biblioteca",
    );
    expect(
      screen.getByRole("link", { name: "Abrir la receta existente" }),
    ).toHaveAttribute("href", "/recipes/existente");
    expect(
      screen.getByRole("button", { name: "Extraer de todos modos" }),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("CaptureFlow · progreso y errores de vídeo", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mocks.push.mockReset();
    mocks.refresh.mockReset();
    mocks.discardPendingRecipe.mockReset().mockResolvedValue({ ok: true });
    mocks.findDuplicateRecipe.mockReset().mockResolvedValue(null);
    mocks.saveRecipeDraft.mockReset().mockResolvedValue({ ok: true, id: "r1" });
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

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["youtube_rate_limited", 429, /limitando las descargas/],
    ["transcriber_missing", 503, /yt-dlp/],
    ["video_unavailable", 422, /Es privado|privado/],
  ])("traduce el error %s a un mensaje propio", async (code, status, expected) => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: code }), {
          status,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://youtu.be/abc123");

    expect(await screen.findByText(expected)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reintentar" }),
    ).toBeInTheDocument();
  });

  it("muestra la etapa real y luego la revisión al recibir el resultado", async () => {
    storeCredentials();
    let push: (chunk: string) => void = () => {};
    let close: () => void = () => {};

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        push = (chunk) =>
          controller.enqueue(new TextEncoder().encode(chunk));
        close = () => controller.close();
      },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(stream, {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=abc123");

    expect(
      await screen.findByText("Buscando la transcripción"),
    ).toBeInTheDocument();

    push('event: stage\ndata: {"id":"structuring"}\n\n');

    expect(
      await screen.findByText("Estructurando ingredientes y pasos"),
    ).toBeInTheDocument();
    expect(document.querySelector('svg[data-scene="board"]')).toBeInTheDocument();

    push(`event: result\ndata: ${JSON.stringify({ recipes: [recipe], warnings: [] })}\n\n`);
    close();

    expect(await screen.findByText("Revisa la receta")).toBeInTheDocument();
    expect(screen.getByText("Ramen de miso")).toBeInTheDocument();
  });

  it("procesa el markdown como texto y asocia la portada pendiente", async () => {
    storeCredentials();
    mocks.importMarkdownFile.mockResolvedValue({
      ok: true,
      imported: 1,
      skipped: 0,
      imagesSkipped: 0,
      coversRecovered: 0,
      truncated: false,
      items: [
        {
          id: "p1",
          title: "Ramen de miso",
          body: "# Ramen de miso\nIngredientes y pasos.",
          coverUrl:
            "https://demo.supabase.co/storage/v1/object/public/recipe-covers/u/p1.jpg",
        },
      ],
    });

    let push: (chunk: string) => void = () => {};
    let close: () => void = () => {};
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        push = (chunk) =>
          controller.enqueue(new TextEncoder().encode(chunk));
        close = () => controller.close();
      },
    });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(stream, {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { container } = renderFlow();
    await userEvent.click(screen.getByRole("button", { name: "Desde texto" }));

    await userEvent.upload(
      container.querySelector('input[type="file"]') as HTMLInputElement,
      new File(["# Ramen de miso\nIngredientes y pasos."], "recetas.md", {
        type: "text/markdown",
      }),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    const [url, init] = fetchMock.mock.calls[0] as [
      string,
      { body: string },
    ];

    expect(url).toBe("/api/ai/extract");
    expect(JSON.parse(init.body)).toEqual({
      input: { kind: "text", text: "# Ramen de miso\nIngredientes y pasos." },
    });

    push(
      `event: result\ndata: ${JSON.stringify({
        recipes: [{ ...recipe, sourceUrl: null, sourceKind: "text" }],
        warnings: [],
      })}\n\n`,
    );
    close();

    expect(await screen.findByText("Revisa la receta")).toBeInTheDocument();
    expect(screen.getByAltText(/Portada de/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Guardar receta" }));

    expect(mocks.saveRecipeDraft).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Ramen de miso" }),
      null,
      "p1",
    );
  });

  it("retira el progreso y ofrece reintentar cuando el flujo falla", async () => {
    storeCredentials();
    let push: (chunk: string) => void = () => {};
    let close: () => void = () => {};

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        push = (chunk) =>
          controller.enqueue(new TextEncoder().encode(chunk));
        close = () => controller.close();
      },
    });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(stream, {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    renderFlow();
    await submitUrl("https://youtu.be/abc123");

    await screen.findByText("Buscando la transcripción");
    push('event: stage\ndata: {"id":"video"}\n\n');
    push('event: error\ndata: {"error":"youtube_rate_limited"}\n\n');
    close();

    expect(
      await screen.findByText(/limitando las descargas/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("progressbar"),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("no muestra selector de portada y guarda sin portada explícita", async () => {
    storeCredentials();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await screen.findByText("Revisa la receta");

    expect(
      screen.queryByRole("radio", { name: /Sin portada/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("radio", { name: /Imagen candidata/ }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Guardar receta" }),
    );

    expect(mocks.saveRecipeDraft).toHaveBeenCalledWith(
      expect.anything(),
      null,
      null,
    );
  });

  it("avisa si la receta se guardó sin la portada elegida", async () => {
    storeCredentials();
    mocks.saveRecipeDraft.mockResolvedValue({
      ok: true,
      id: "r1",
      coverWarning: true,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await screen.findByText("Revisa la receta");
    await userEvent.click(
      screen.getByRole("button", { name: "Guardar receta" }),
    );

    expect(
      await screen.findByText(/se guardó sin la portada elegida/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver la receta guardada" }),
    ).toHaveAttribute("href", "/recipes/r1");
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("envía el modo activo y conserva la narración hasta guardar", async () => {
    storeCredentials();
    window.localStorage.setItem(CHEF_MODE_STORAGE_KEY, "bear");

    const styled = {
      mode: "bear",
      closing: "¡Servicio!",
      steps: recipe.steps.map((step) => ({
        speaker: "sydney",
        instruction: step.instruction,
      })),
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          recipes: [{ ...recipe, styled }],
          warnings: [],
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await screen.findByText("Revisa la receta");

    const init = fetchMock.mock.calls[0][1] as RequestInit;

    expect(init.headers).toMatchObject({ "x-chef-mode": "bear" });

    await userEvent.click(
      screen.getByRole("button", { name: "Guardar receta" }),
    );

    await waitFor(() =>
      expect(mocks.saveRecipeDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          styled: expect.objectContaining({ mode: "bear" }),
        }),
        null,
        null,
      ),
    );
  });

  it("muestra la etapa de transcripción de audio para un vídeo social", async () => {
    storeCredentials();
    let push: (chunk: string) => void = () => {};
    let close: () => void = () => {};

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        push = (chunk) =>
          controller.enqueue(new TextEncoder().encode(chunk));
        close = () => controller.close();
      },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(stream, {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        }),
      ),
    );

    renderFlow();
    await submitUrl("https://www.tiktok.com/@chef/video/123");

    await screen.findByText("Buscando la transcripción");
    push('event: stage\ndata: {"id":"transcribing"}\n\n');

    expect(
      await screen.findByText("Transcribiendo el audio"),
    ).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "55",
    );

    push('event: error\ndata: {"error":"transcription_failed"}\n\n');
    close();

    expect(
      await screen.findByText(/No pudimos transcribir el audio/),
    ).toBeInTheDocument();
  });

  it.each([
    ["social_login_required", 422, /Instagram no permite descargar/],
    ["social_unavailable", 422, /No pudimos acceder a ese vídeo social/],
    ["media_unavailable", 422, /No pudimos descargar el audio/],
    ["transcription_failed", 503, /No pudimos transcribir el audio/],
    ["transcription_empty", 422, /El audio no contiene voz aprovechable/],
  ])(
    "traduce el error social %s y ofrece pegar el texto",
    async (code, status, expected) => {
      storeCredentials();
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(JSON.stringify({ error: code }), {
            status,
            headers: { "content-type": "application/json" },
          }),
        ),
      );

      renderFlow();
      await submitUrl("https://www.tiktok.com/@chef/video/123");

      expect(await screen.findByText(expected)).toBeInTheDocument();
      expect(screen.getByRole("alert")).not.toHaveTextContent(
        /Gemini|Google AI/i,
      );

      await userEvent.click(screen.getByRole("button", { name: "Usar texto" }));

      expect(screen.getByLabelText("Receta o transcripción")).toBeVisible();
    },
  );

  it("no envía cabecera de modo si está desactivado", async () => {
    storeCredentials();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ recipes: [recipe], warnings: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    renderFlow();
    await submitUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await screen.findByText("Revisa la receta");

    const init = fetchMock.mock.calls[0][1] as RequestInit;

    expect(init.headers).not.toHaveProperty("x-chef-mode");
  });
});
