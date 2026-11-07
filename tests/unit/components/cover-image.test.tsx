import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CoverImage } from "@/components/library/cover-image";

const maxres = "https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg";
const fallback = "https://i.ytimg.com/vi/dQw4w9WgXcQ/sddefault.jpg";

describe("CoverImage", () => {
  it("muestra la primera fuente con texto alternativo", () => {
    render(<CoverImage alt="Portada de Ramen" sources={[maxres]} />);

    const image = screen.getByAltText("Portada de Ramen");

    expect(image.getAttribute("src")).toContain("maxresdefault");
  });

  it("pasa a la siguiente fuente cuando una falla", () => {
    render(<CoverImage alt="Portada de Ramen" sources={[maxres, fallback]} />);

    fireEvent.error(screen.getByAltText("Portada de Ramen"));

    expect(
      screen.getByAltText("Portada de Ramen").getAttribute("src"),
    ).toContain("sddefault");
  });

  it("desaparece si todas las fuentes fallan", () => {
    render(<CoverImage alt="Portada de Ramen" sources={[maxres]} />);

    fireEvent.error(screen.getByAltText("Portada de Ramen"));

    expect(screen.queryByAltText("Portada de Ramen")).not.toBeInTheDocument();
  });

  it("mantiene la imagen completa con fondo difuminado en un vídeo vertical", () => {
    render(<CoverImage alt="Portada de Ramen" sources={[maxres]} />);

    expect(screen.getByAltText("Portada de Ramen").className).toContain(
      "object-contain",
    );
    expect(document.querySelector("[aria-hidden='true']")).toBeTruthy();
  });
});
