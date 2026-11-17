import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const TEMPLATE = readFileSync(
  join(process.cwd(), "supabase", "email-templates", "magic-link.html"),
  "utf8",
);

const THEME_COLORS = [
  "#121212",
  "#1e1e20",
  "#f4f4f5",
  "#a1a1aa",
  "#e63946",
  "#0b0b0c",
  "#f58a93",
];

describe("plantilla del correo de acceso", () => {
  it("incluye el enlace mágico y el sello rojo sin imágenes remotas", () => {
    expect(TEMPLATE).toContain("{{ .ConfirmationURL }}");
    expect(TEMPLATE).toContain("献");
    expect(TEMPLATE).toContain('aria-label="Konda"');
    expect(TEMPLATE).toContain('bgcolor="#e63946"');
    expect(TEMPLATE).not.toContain("<img");
    expect(TEMPLATE).not.toContain("<svg");
  });

  it("está en español y tiene una sola cabecera principal", () => {
    expect(TEMPLATE).toContain('lang="es"');
    expect(TEMPLATE.match(/<h1\b/g)).toHaveLength(1);
  });

  it("no incluye scripts ni códigos de un solo uso en claro", () => {
    expect(TEMPLATE).not.toContain("<script");
    expect(TEMPLATE).not.toContain("{{ .Token }}");
  });

  it("usa los colores del tema de la aplicación", () => {
    const normalized = TEMPLATE.toLowerCase();

    for (const color of THEME_COLORS) {
      expect(normalized).toContain(color);
    }
  });
});
