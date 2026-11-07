import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExtractionProgress } from "@/components/capture/extraction-progress";
import type { ExtractionStage } from "@/lib/ai/handler";
import es from "@/messages/es.json";

function renderProgress(
  stage: ExtractionStage | null,
  complete = false,
) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <ExtractionProgress complete={complete} stage={stage} />
    </NextIntlClientProvider>,
  );
}

const STAGES: [ExtractionStage, string, string][] = [
  ["captions", "tomato", "Buscando la transcripción"],
  ["description", "onion", "Leyendo la descripción del vídeo"],
  ["video", "carrot", "Analizando el vídeo"],
  ["structuring", "tomato", "Estructurando ingredientes y pasos"],
  ["validating", "onion", "Revisando el resultado"],
];

describe("ExtractionProgress", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(STAGES)(
    "muestra la tabla y el texto de la etapa %s",
    (stage, variant, label) => {
      renderProgress(stage);

      expect(screen.getByText(label)).toBeInTheDocument();
      expect(
        document.querySelector(
          `svg[data-scene="board"][data-variant="${variant}"]`,
        ),
      ).toBeInTheDocument();
      expect(screen.getByRole("progressbar")).toHaveAttribute(
        "aria-valuetext",
        label,
      );
    },
  );

  it("nunca llega al 100 % antes del resultado", () => {
    for (const [stage] of STAGES) {
      const { unmount } = renderProgress(stage);
      const bar = screen.getByRole("progressbar");
      const value = Number(bar.getAttribute("aria-valuenow"));

      expect(value).toBeGreaterThan(0);
      expect(value).toBeLessThan(100);

      unmount();
    }
  });

  it("marca el 100 % solo cuando ya hay resultado", () => {
    renderProgress("validating", true);

    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
    expect(
      document.querySelector('svg[data-scene="board"][data-variant="tomato"]'),
    ).toBeInTheDocument();
  });

  it("muestra una barra indeterminada sin eventos del servidor", () => {
    renderProgress(null);

    expect(screen.getByText("Extrayendo la receta")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).not.toHaveAttribute(
      "aria-valuenow",
    );
    expect(document.querySelector("[data-progress='indeterminate']")).toBeInTheDocument();
  });

  it("cambia el ingrediente de la escena según la etapa", () => {
    renderProgress("captions");

    expect(
      document.querySelector('[data-vegetable="tomato"]'),
    ).toBeInTheDocument();
  });

  it("oculta la escena a tecnologías de asistencia", () => {
    renderProgress("captions");

    expect(document.querySelector('svg[data-scene="board"]')).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("anima solo transformaciones en la escena", () => {
    renderProgress("captions");
    const svg = document.querySelector('svg[data-scene="board"]');

    expect(svg?.querySelectorAll('[style*="transform"]').length).toBeGreaterThan(
      0,
    );
    expect(svg?.innerHTML).not.toMatch(
      /style="[^"]*(width|height|top|left|margin)/,
    );
  });

  it("anuncia los cambios de etapa con aria-live", () => {
    renderProgress("captions");

    expect(
      screen.getByText("Buscando la transcripción").closest("[aria-live]"),
    ).not.toBeNull();
  });

  it("no usa colores literales ni degradados en las escenas", () => {
    for (const [stage] of STAGES) {
      const { unmount } = renderProgress(stage);
      const svg = document.querySelector("svg");

      expect(svg?.outerHTML).not.toMatch(/#[0-9a-f]{3,8}/i);
      expect(svg?.outerHTML).not.toMatch(/gradient/i);

      unmount();
    }
  });

  it("con movimiento reducido muestra la escena estática", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query.includes("prefers-reduced-motion"),
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList,
    );

    const { container } = renderProgress("structuring");

    expect(
      container.querySelector('[data-motion="static"]'),
    ).toBeInTheDocument();
    expect(container.querySelector(".animate-pulse")).toBeNull();
    expect(screen.getByText("Estructurando ingredientes y pasos")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toBeVisible();
  });
});
