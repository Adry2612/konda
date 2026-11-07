import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PendingRecipeSummary } from "@/lib/pending/queries";

const mocks = vi.hoisted(() => ({
  listPendingRecipes: vi.fn(),
}));

vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) => (key: string) =>
    `${namespace}.${key}`,
  getLocale: async () => "es",
}));

vi.mock("@/lib/pending/queries", () => ({
  listPendingRecipes: mocks.listPendingRecipes,
}));

vi.mock("@/components/pending/discard-pending-button", () => ({
  DiscardPendingButton: () => <button type="button">Discard</button>,
}));

const { default: PendingRecipesPage } = await import(
  "@/app/(app)/recipes/pending/page"
);

function pending(overrides: Partial<PendingRecipeSummary> = {}) {
  return {
    id: "p1",
    title: "Tortilla de patatas",
    sourceName: "recetas.md",
    coverUrl:
      "https://demo.supabase.co/storage/v1/object/public/recipe-covers/u/p.jpg",
    createdAt: "2026-11-07T10:00:00.000Z",
    ...overrides,
  } satisfies PendingRecipeSummary;
}

describe("PendingRecipesPage", () => {
  beforeEach(() => {
    mocks.listPendingRecipes.mockReset();
  });

  it("muestra las pendientes con su archivo y enlace de revisión", async () => {
    mocks.listPendingRecipes.mockResolvedValue([pending()]);

    render(await PendingRecipesPage());

    expect(screen.getByText("Tortilla de patatas")).toBeInTheDocument();
    expect(screen.getByText("pending.source")).toBeInTheDocument();
    expect(screen.getByText("pending.importedAt")).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "pending.review" })[0],
    ).toHaveAttribute("href", "/recipes/pending/p1");
    expect(screen.getByAltText("pending.imageAlt")).toBeInTheDocument();
  });

  it("muestra el estado vacío con un enlace a la captura", async () => {
    mocks.listPendingRecipes.mockResolvedValue([]);

    render(await PendingRecipesPage());

    expect(screen.getByText("pending.emptyTitle")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "pending.emptyAction" }),
    ).toHaveAttribute("href", "/recipes/new");
  });
});
