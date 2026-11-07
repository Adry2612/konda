import { render, screen } from "@testing-library/react";
import { useReducedMotion } from "framer-motion";
import { describe, expect, it, vi } from "vitest";
import { Reveal } from "@/components/ui/reveal";

vi.mock("framer-motion", async (importOriginal) => {
  const actual = await importOriginal<typeof import("framer-motion")>();
  return { ...actual, useReducedMotion: vi.fn() };
});

describe("Reveal", () => {
  it("anima la entrada cuando el movimiento está permitido", () => {
    vi.mocked(useReducedMotion).mockReturnValue(false);
    const { container } = render(
      <Reveal>
        <p>Contenido</p>
      </Reveal>,
    );

    expect(container.firstElementChild).toHaveAttribute(
      "data-reveal",
      "animated",
    );
    expect(screen.getByText("Contenido")).toBeInTheDocument();
  });

  it("no aplica animación cuando la persona prefiere movimiento reducido", () => {
    vi.mocked(useReducedMotion).mockReturnValue(true);
    const { container } = render(
      <Reveal className="grid gap-2">
        <p>Contenido</p>
      </Reveal>,
    );

    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveAttribute("data-reveal", "static");
    expect(wrapper).toHaveClass("grid", "gap-2");
    expect(wrapper).not.toHaveStyle({ opacity: "0" });
  });
});
