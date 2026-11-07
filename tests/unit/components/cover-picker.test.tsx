import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { CoverPicker } from "@/components/recipe/cover-picker";
import type { ImageCandidate } from "@/lib/media/search";

const videoId = "dQw4w9WgXcQ";

function candidate(overrides: Partial<ImageCandidate> = {}): ImageCandidate {
  return {
    id: "candidata-1",
    title: "Tortilla de patatas",
    thumbnailUrl: "https://images.example.com/tortilla-thumb.jpg",
    imageUrl: "https://images.example.com/tortilla.jpg",
    author: "Ana Cocina",
    authorUrl: "https://example.com/ana",
    license: "by-sa",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    sourceUrl: "https://example.com/tortilla",
    width: 1200,
    height: 800,
    ...overrides,
  };
}

function renderPicker(
  props: Partial<Parameters<typeof CoverPicker>[0]> = {},
) {
  const onChange = vi.fn();

  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <CoverPicker
        mainIngredient={null}
        onChange={onChange}
        sourceKind="youtube"
        title="Tortilla"
        value={{ kind: "frame", frame: "maxres" }}
        videoId={videoId}
        {...props}
      />
    </NextIntlClientProvider>,
  );

  return { onChange };
}

function mockSearch(candidates: unknown[] | Error) {
  const fetchMock = vi.fn().mockImplementation(async () => {
    if (candidates instanceof Error) {
      throw candidates;
    }

    return new Response(JSON.stringify({ candidates }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  });

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CoverPicker de vídeo", () => {
  it("muestra cuatro candidatas y marca la propuesta", () => {
    renderPicker();

    expect(screen.getByText("Elige la imagen de portada")).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(
      screen.getByRole("radio", { name: /Imagen candidata 1/ }),
    ).toBeChecked();
    expect(screen.getByText("Propuesta")).toBeInTheDocument();
    expect(screen.getByAltText("Imagen candidata 1 para Tortilla")).toHaveAttribute(
      "src",
      `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
    );
  });

  it("permite elegir otra candidata con el teclado", async () => {
    const { onChange } = renderPicker();
    const user = userEvent.setup();

    screen.getByRole("radio", { name: /Imagen candidata 2/ }).focus();
    await user.keyboard(" ");

    expect(onChange).toHaveBeenCalledWith({ kind: "frame", frame: "hq1" });
  });

  it("oculta una candidata que falla y propone la siguiente", () => {
    const { onChange } = renderPicker();

    fireEvent.error(screen.getByAltText("Imagen candidata 1 para Tortilla"));

    expect(
      screen.queryByAltText("Imagen candidata 1 para Tortilla"),
    ).not.toBeInTheDocument();
    expect(onChange).toHaveBeenCalledWith({ kind: "frame", frame: "hq1" });
  });

  it("no deja imágenes rotas si fallan todas", () => {
    renderPicker();

    for (const index of [1, 2, 3, 4]) {
      fireEvent.error(
        screen.getByAltText(`Imagen candidata ${index} para Tortilla`),
      );
    }

    expect(screen.queryAllByRole("img")).toHaveLength(0);
    expect(
      screen.getByRole("radio", { name: /Sin portada/ }),
    ).toBeInTheDocument();
  });

  it("permite no usar portada", async () => {
    const { onChange } = renderPicker();
    const user = userEvent.setup();

    await user.click(screen.getByRole("radio", { name: /Sin portada/ }));

    expect(onChange).toHaveBeenCalledWith({ kind: "none" });
  });
});

describe("CoverPicker de texto", () => {
  it("pregunta si la imagen es el plato y muestra la atribución", async () => {
    const fetchMock = mockSearch([candidate()]);
    const { onChange } = renderPicker({
      sourceKind: "text",
      videoId: null,
      value: null,
    });

    expect(screen.getByText("¿Es este el plato?")).toBeInTheDocument();

    const image = await screen.findByAltText("Imagen candidata 1 para Tortilla");

    expect(image).toHaveAttribute(
      "src",
      "https://images.example.com/tortilla-thumb.jpg",
    );
    expect(screen.getByText("Imagen de Ana Cocina · by-sa")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledOnce();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];

    expect(url).toBe("/api/media/search");
    expect(JSON.parse(String(init.body))).toMatchObject({
      title: "Tortilla",
      mainIngredient: null,
    });

    await userEvent.click(
      screen.getByRole("radio", { name: /Imagen candidata 1/ }),
    );

    expect(onChange).toHaveBeenCalledWith({
      kind: "bank",
      candidateId: "candidata-1",
    });
  });

  it("sigue sin portada si el servicio no responde", async () => {
    mockSearch(new Error("caído"));

    renderPicker({
      sourceKind: "text",
      videoId: null,
      value: null,
    });

    await waitFor(() =>
      expect(
        screen.getByText(/No se pudieron buscar imágenes/),
      ).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("radio", { name: /Sin portada/ }),
    ).not.toBeChecked();
  });

  it("no muestra un error si no hay resultados", async () => {
    mockSearch([]);

    renderPicker({
      sourceKind: "text",
      videoId: null,
      value: null,
    });

    await waitFor(() =>
      expect(
        screen.getByText(/No hay imágenes disponibles/),
      ).toBeInTheDocument(),
    );
    expect(
      screen.queryByText(/No se pudieron buscar imágenes/),
    ).not.toBeInTheDocument();
  });
});
