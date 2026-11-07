import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { CoverEditor } from "@/components/recipe/cover-editor";
import { CoverAttribution } from "@/components/recipe/cover-attribution";

const mocks = vi.hoisted(() => ({
  setRecipeCover: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/app/(app)/recipes/[id]/cover-actions", () => ({
  setRecipeCover: mocks.setRecipeCover,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) => (key: string) =>
    `${namespace}.${key}`,
}));

function renderEditor(
  props: Partial<Parameters<typeof CoverEditor>[0]> = {},
) {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <CoverEditor
        currentCover={null}
        hasCover={false}
        initialChoice={{ kind: "frame", frame: "maxres" }}
        mainIngredient={null}
        recipeId="receta-1"
        sourceKind="youtube"
        title="Tortilla"
        videoId="dQw4w9WgXcQ"
        {...props}
      />
    </NextIntlClientProvider>,
  );
}

describe("CoverEditor", () => {
  beforeEach(() => {
    mocks.setRecipeCover.mockReset().mockResolvedValue({ ok: true });
    mocks.refresh.mockReset();
  });

  it("abre el selector y guarda la variante elegida", async () => {
    renderEditor();

    await userEvent.click(
      screen.getByRole("button", { name: "Elegir portada" }),
    );
    await userEvent.click(
      screen.getByRole("radio", { name: /Imagen candidata 2/ }),
    );

    expect(mocks.setRecipeCover).toHaveBeenCalledWith("receta-1", {
      kind: "frame",
      frame: "hq1",
    });
    await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
    expect(
      screen.queryByRole("radio", { name: /Imagen candidata 2/ }),
    ).not.toBeInTheDocument();
  });

  it("cambia la etiqueta cuando la receta ya tiene portada", () => {
    renderEditor({ hasCover: true });

    expect(
      screen.getByRole("button", { name: "Cambiar portada" }),
    ).toBeInTheDocument();
  });

  it("avisa si la imagen no se pudo guardar", async () => {
    mocks.setRecipeCover.mockResolvedValue({
      ok: true,
      warning: "cover_failed",
    });
    renderEditor();

    await userEvent.click(
      screen.getByRole("button", { name: "Elegir portada" }),
    );
    await userEvent.click(
      screen.getByRole("radio", { name: /Imagen candidata 2/ }),
    );

    expect(
      await screen.findByText(/no se pudo guardar/),
    ).toBeInTheDocument();
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("avisa si la portada no se pudo cambiar", async () => {
    mocks.setRecipeCover.mockResolvedValue({
      ok: false,
      error: "save_failed",
    });
    renderEditor();

    await userEvent.click(
      screen.getByRole("button", { name: "Elegir portada" }),
    );
    await userEvent.click(
      screen.getByRole("radio", { name: /Imagen candidata 2/ }),
    );

    expect(
      await screen.findByText(/No se pudo cambiar la portada/),
    ).toBeInTheDocument();
  });

  it("ofrece cerrar el selector sin guardar", async () => {
    renderEditor();

    await userEvent.click(
      screen.getByRole("button", { name: "Elegir portada" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Cerrar" }));

    expect(
      screen.queryByRole("radio", { name: /Imagen candidata 2/ }),
    ).not.toBeInTheDocument();
    expect(mocks.setRecipeCover).not.toHaveBeenCalled();
  });
});

describe("CoverAttribution", () => {
  it("muestra el autor, la licencia y el enlace de origen", async () => {
    const { container } = render(
      await CoverAttribution({
        credit: {
          author: "Ana Cocina",
          license: "by-sa",
          licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
          sourceUrl: "https://example.com/tortilla",
        },
      }),
    );

    expect(screen.getByText(/cover.attributionAuthor/)).toBeInTheDocument();
    expect(
      container.querySelector(
        'a[href="https://creativecommons.org/licenses/by-sa/4.0/"]',
      ),
    ).toHaveTextContent("by-sa");
    expect(
      container.querySelector('a[href="https://example.com/tortilla"]'),
    ).toHaveTextContent("cover.attributionLink");
  });
});
