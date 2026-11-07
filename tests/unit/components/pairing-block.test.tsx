import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import en from "@/messages/en.json";
import { BottleCard } from "@/components/pairings/bottle-card";
import { PairingBlock } from "@/components/pairings/pairing-block";
import {
  clearAiCredentials,
  saveAiCredentials,
} from "@/lib/ai/credentials";
import { pairingBottles, pairingCatalog } from "@/lib/pairings/catalog";
import { recommendPairing } from "@/lib/pairings/engine";
import type {
  DishProfile,
  PairingCatalog,
  PairingRecipeCandidate,
  PersistedPairing,
} from "@/lib/pairings/schema";

const profile: DishProfile = {
  weight: 5,
  fat: 4,
  acidity: 2,
  sweetness: 0,
  spice: 0,
  umami: 3,
  smoke: 2,
  salt: 2,
  sauce: true,
  protein: "meat",
  course: "main",
  temperature: "hot",
  cuisine: "spanish",
};

const salad: PairingRecipeCandidate = {
  id: "22222222-2222-4222-8222-222222222222",
  title: "Ensalada verde",
  category: "salads",
  mealType: "lunch",
  dishType: "quick",
  mainIngredient: "Lechuga",
  cookingMethod: "raw",
  tags: [],
  prepMinutes: 10,
  cookMinutes: 0,
};

const dessert: PairingRecipeCandidate = {
  id: "33333333-3333-4333-8333-333333333333",
  title: "Tarta de chocolate",
  category: "desserts",
  mealType: "snack",
  dishType: "quick",
  mainIngredient: "Chocolate",
  cookingMethod: "oven",
  tags: ["sweet"],
  prepMinutes: 20,
  cookMinutes: 30,
};

function persisted(
  options: {
    recipes?: PairingRecipeCandidate[];
    catalog?: PairingCatalog;
    locale?: "es" | "en";
  } = {},
): PersistedPairing {
  const recommendations = recommendPairing(profile, {
    locale: options.locale ?? "es",
    recipes: options.recipes ?? [salad, dessert],
    catalog: options.catalog,
  });

  return {
    profile,
    profileVersion: recommendations.profileVersion,
    recommendations,
    catalogVersion: recommendations.catalogVersion,
    locale: options.locale ?? "es",
    generatedAt: "2026-11-06T10:00:00.000Z",
  };
}

function renderBlock(
  initialPairing: PersistedPairing | null,
  locale: "es" | "en" = "es",
) {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : es}
    >
      <PairingBlock initialPairing={initialPairing} recipeId="r1" />
    </NextIntlClientProvider>,
  );
}

describe("PairingBlock", () => {
  beforeEach(() => {
    clearAiCredentials();
    saveAiCredentials({
      provider: "gemini",
      apiKey: "clave",
      validatedAt: "2026-11-06T00:00:00.000Z",
    });
  });

  afterEach(() => {
    clearAiCredentials();
    vi.unstubAllGlobals();
  });

  it("muestra perfil, pestañas, presupuesto y aviso de consumo responsable", () => {
    renderBlock(persisted());

    expect(
      screen.getByRole("heading", { name: "Para acompañar" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bebidas" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "Acompañamientos" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Postres" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByText("Contundente")).toBeInTheDocument();
    expect(screen.getByText("Con salsa")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Hasta 5 €" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Consumo responsable/)).toBeInTheDocument();
    expect(
      screen.getAllByText(/El cuerpo de esta bebida acompaña/).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Cerveza sin alcohol")).toBeInTheDocument();
    expect(screen.getByText("Refresco")).toBeInTheDocument();
  });

  it("no muestra tramos sin botellas", () => {
    const sparseCatalog: PairingCatalog = {
      ...pairingCatalog,
      bottles: [
        {
          ...pairingBottles[0],
          id: "sparse-under",
          styleId: "tinto-guarda",
          priceBand: "under5",
        },
        {
          ...pairingBottles[0],
          id: "sparse-over",
          styleId: "tinto-reserva",
          priceBand: "over100",
        },
      ],
    };

    renderBlock(persisted({ catalog: sparseCatalog }));

    expect(
      screen.getByRole("button", { name: "Hasta 5 €" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Más de 100 €" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "25–50 €" }),
    ).not.toBeInTheDocument();
  });

  it("oculta las bebidas alcohólicas y mantiene la opción sin alcohol", async () => {
    const user = userEvent.setup();
    renderBlock(persisted());

    await user.click(screen.getByRole("button", { name: "Ocultar alcohol" }));

    expect(
      screen.getByRole("button", { name: "Ocultar alcohol" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByText("Sin alcohol").length).toBeGreaterThan(0);
    expect(screen.queryByText(/Consumo responsable/)).not.toBeInTheDocument();
  });

  it("filtra por tramo con las píldoras de presupuesto", async () => {
    const user = userEvent.setup();
    renderBlock(persisted());

    await user.click(screen.getByRole("button", { name: "Hasta 5 €" }));

    expect(
      screen.getByRole("button", { name: "Hasta 5 €" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("separa acompañamientos y postres de las recetas propias", async () => {
    const pairing = persisted();
    const user = userEvent.setup();
    renderBlock(pairing);

    await user.click(screen.getByRole("button", { name: "Acompañamientos" }));

    expect(screen.getByText("Ensalada verde")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir receta" }),
    ).toHaveAttribute("href", "/recipes/22222222-2222-4222-8222-222222222222");

    await user.click(screen.getByRole("button", { name: "Postres" }));

    expect(screen.getByText("Tarta de chocolate")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Abrir receta" }),
    ).toHaveAttribute("href", "/recipes/33333333-3333-4333-8333-333333333333");
  });

  it("no fuerza acompañamientos ni postres si no encaja ninguna receta", async () => {
    const pairing = persisted({ recipes: [] });
    const user = userEvent.setup();
    renderBlock(pairing);

    await user.click(screen.getByRole("button", { name: "Acompañamientos" }));
    expect(screen.getByText(/No hay recetas de acompañamiento/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Postres" }));
    expect(screen.getByText(/No hay postres de tu recetario/)).toBeInTheDocument();
  });

  it("sin clave no llama al proveedor y enlaza a Ajustes", () => {
    clearAiCredentials();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderBlock(null);

    expect(screen.getByText(/Necesitas una clave de IA/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Configurarla en Ajustes" }),
    ).toHaveAttribute("href", "/settings");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("genera automáticamente con la clave y muestra un skeleton mientras carga", async () => {
    const pairing = persisted();
    let resolveFetch: ((value: unknown) => void) | undefined;
    const fetchMock = vi.fn().mockReturnValue(
      new Promise((resolve) => {
        resolveFetch = resolve;
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    renderBlock(null);

    expect(await screen.findByText("Generando…")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ai/pairings",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ "x-ai-key": "clave" }),
      }),
    );

    resolveFetch?.({
      ok: true,
      json: async () => ({ pairing }),
    });

    expect(
      await screen.findByText(pairing.recommendations.styles[0].name),
    ).toBeInTheDocument();
  });

  it("muestra un error accionable sin romper el bloque", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: "timeout" }),
      }),
    );
    renderBlock(null);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /tardó demasiado/,
    );
    expect(
      screen.getByRole("button", { name: "Reintentar" }),
    ).toBeInTheDocument();
  });

  it("sustituye una foto rota por la ilustración", () => {
    const pairing = persisted();
    const style = pairing.recommendations.styles[0];
    const bottle = style.bottles[0];
    const { container } = render(
      <NextIntlClientProvider locale="es" messages={es}>
        <ul>
          <BottleCard
            bottle={bottle}
            kind={style.kind}
            wineColor={style.wineColor}
          />
        </ul>
      </NextIntlClientProvider>,
    );

    fireEvent.error(screen.getByRole("img", { name: bottle.name }));

    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: bottle.name }),
    ).not.toBeInTheDocument();
  });

  it("traduce la interfaz al inglés", () => {
    renderBlock(persisted({ locale: "en" }), "en");

    expect(
      screen.getByRole("heading", { name: "To pair with" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Drinks" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sides" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Desserts" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Full-bodied")).toBeInTheDocument();
  });
});
