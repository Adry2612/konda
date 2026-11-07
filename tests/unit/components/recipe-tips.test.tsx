import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import { RecipeTips } from "@/components/recipe/recipe-tips";
import es from "@/messages/es.json";

function renderTips(tips: string[], label = "Consejos") {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <RecipeTips label={label} tips={tips} />
    </NextIntlClientProvider>,
  );
}

describe("RecipeTips", () => {
  it("muestra el encabezado y la lista dentro del bloque carmesí", () => {
    const { container } = renderTips([
      "No cuajes demasiado la tortilla.",
      "Deja reposar cinco minutos.",
    ]);

    const region = screen.getByRole("region", { name: "Consejos" });
    const heading = screen.getByRole("heading", {
      level: 2,
      name: "Consejos",
    });
    const block = heading.closest("[data-tips-block]");

    expect(region).toContainElement(heading);
    expect(region).toHaveAttribute("aria-labelledby", heading.id);
    expect(region).toHaveClass("relative");
    expect(block).toHaveClass("bg-accent-ink");
    expect(block).toHaveClass("text-accent-deep");
    expect(heading).toHaveClass("font-mono");
    expect(heading).toHaveClass("uppercase");
    expect(heading).toHaveClass("top-0");
    expect(heading).toHaveClass("bg-canvas");
    expect(heading).toHaveClass("px-2");
    expect(heading).toHaveClass("py-1");
    expect(heading).toHaveClass("rounded-b-sm");
    expect(heading).toHaveClass("text-accent-ink");
    expect(heading).not.toHaveClass("-translate-y-1/2");
    expect(heading).toHaveClass("whitespace-nowrap");
    expect(container.textContent).toContain(
      "No cuajes demasiado la tortilla.",
    );
    expect(container.textContent).toContain("Deja reposar cinco minutos.");
  });

  it("no renderiza nada sin consejos", () => {
    const { container } = renderTips([]);

    expect(container).toBeEmptyDOMElement();
  });

  it("mantiene las anotaciones del glosario en tono de acento", () => {
    renderTips(["Corta la cebolla en juliana."]);

    const term = screen.getByRole("button", { name: "juliana" });

    expect(term).toHaveClass("glossary-term-on-deep");
    expect(term).toHaveClass("focus-visible:ring-accent-deep");
    expect(term).toHaveClass("focus-visible:ring-offset-accent-ink");
  });
});
