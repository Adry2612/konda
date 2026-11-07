import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import { AnnotatedText } from "@/components/glossary/annotated-text";
import es from "@/messages/es.json";

const CSS = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");

function renderText(tone?: "default" | "deep") {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <AnnotatedText text="Corta la cebolla en juliana." tone={tone} />
    </NextIntlClientProvider>,
  );
}

describe("AnnotatedText", () => {
  it("conserva el carmesí en el tono por defecto", () => {
    renderText();

    const term = screen.getByRole("button", { name: "juliana" });

    expect(term).toHaveClass("glossary-term");
    expect(term).not.toHaveClass("glossary-term-on-deep");
    expect(term).toHaveClass("focus-visible:ring-accent");
    expect(term).toHaveClass("focus-visible:ring-offset-canvas");
    expect(CSS).toContain("--glossary-term-ink: var(--color-accent);");
  });

  it("usa carmesí profundo sobre el bloque claro", () => {
    renderText("deep");

    const term = screen.getByRole("button", { name: "juliana" });

    expect(term).toHaveClass("glossary-term-on-deep");
    expect(term).toHaveClass("focus-visible:ring-accent-deep");
    expect(term).toHaveClass("focus-visible:ring-offset-accent-ink");
    expect(CSS).toContain("--glossary-term-ink: var(--color-accent-deep);");
  });
});
