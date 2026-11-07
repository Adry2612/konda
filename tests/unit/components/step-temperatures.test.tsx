import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import es from "@/messages/es.json";
import en from "@/messages/en.json";
import {
  formatTemperature,
  StepTemperatures,
} from "@/components/recipe/step-temperatures";

function renderTemperatures(
  temperatures: Array<{
    celsius: number;
    context: "oil" | "oven" | "internal" | "water" | "other";
    source: "recipe" | "suggested";
  }>,
  locale: "es" | "en" = "es",
) {
  return render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : es}>
      <StepTemperatures temperatures={temperatures} />
    </NextIntlClientProvider>,
  );
}

describe("formatTemperature", () => {
  it("muestra solo Celsius en español", () => {
    expect(formatTemperature(180, "es")).toBe("180 °C");
  });

  it("añade Fahrenheit en inglés", () => {
    expect(formatTemperature(180, "en")).toBe("180 °C / 356 °F");
  });

  it("redondea los grados", () => {
    expect(formatTemperature(179.6, "en")).toBe("180 °C / 355 °F");
  });
});

describe("StepTemperatures", () => {
  it("traduce los contextos de aceite, horno e interior", () => {
    renderTemperatures([
      { celsius: 180, context: "oil", source: "recipe" },
      { celsius: 200, context: "oven", source: "recipe" },
      { celsius: 75, context: "internal", source: "recipe" },
    ]);

    expect(screen.getByText(/aceite/)).toBeInTheDocument();
    expect(screen.getByText(/horno/)).toBeInTheDocument();
    expect(screen.getByText(/interior/)).toBeInTheDocument();
    expect(screen.queryByText("Sugerida")).not.toBeInTheDocument();
  });

  it("traduce los contextos de agua y otro", () => {
    renderTemperatures([
      { celsius: 100, context: "water", source: "recipe" },
      { celsius: 50, context: "other", source: "recipe" },
    ]);

    expect(screen.getByText(/agua/)).toBeInTheDocument();
    expect(screen.getByText(/otro/)).toBeInTheDocument();
  });

  it("marca solo las temperaturas sugeridas", () => {
    renderTemperatures([
      { celsius: 180, context: "oil", source: "recipe" },
      { celsius: 75, context: "internal", source: "suggested" },
    ]);

    expect(screen.getAllByText("Sugerida")).toHaveLength(1);
  });

  it("no pinta nada si el paso no tiene temperaturas", () => {
    const { container } = renderTemperatures([]);

    expect(container).toBeEmptyDOMElement();
  });

  it("usa Fahrenheit en inglés", () => {
    renderTemperatures(
      [{ celsius: 180, context: "oil", source: "recipe" }],
      "en",
    );

    expect(screen.getByText(/180 °C \/ 356 °F/)).toBeInTheDocument();
    expect(screen.getByText(/oil/)).toBeInTheDocument();
  });
});
