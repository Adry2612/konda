import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { MarkdownImport } from "@/components/capture/markdown-import";

function renderImport(onFiles = vi.fn()) {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <MarkdownImport
        busy={false}
        error={null}
        onFiles={onFiles}
        result={null}
      />
    </NextIntlClientProvider>,
  );

  return onFiles;
}

describe("MarkdownImport", () => {
  it("no muestra el acceso a recetas pendientes", () => {
    renderImport();

    expect(
      screen.queryByRole("link", { name: /Ver recetas pendientes/ }),
    ).not.toBeInTheDocument();
  });

  it("envía los archivos seleccionados", async () => {
    const onFiles = renderImport();
    const input = screen.getByLabelText(
      "Añadir archivo markdown",
    ) as HTMLInputElement;
    const file = new File(["# Tortilla"], "recetas.md", {
      type: "text/markdown",
    });

    await userEvent.upload(input, file);

    expect(onFiles).toHaveBeenCalledWith([file]);
  });

  it("anuncia el error de importación", () => {
    render(
      <NextIntlClientProvider locale="es" messages={es}>
        <MarkdownImport
          busy={false}
          error="too_large"
          onFiles={vi.fn()}
          result={null}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
