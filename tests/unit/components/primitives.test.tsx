import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Badge } from "@/components/ui/badge";
import { BrandSeal } from "@/components/ui/brand-seal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";

describe("Button", () => {
  it("es un botón de tipo button por defecto", () => {
    render(<Button>Guardar</Button>);

    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute(
      "type",
      "button",
    );
  });

  it("aplica la variante y el tamaño indicados", () => {
    render(
      <Button size="sm" variant="danger">
        Eliminar
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Eliminar" });
    expect(button).toHaveClass("h-9", "text-accent-ink");
  });

  it("propaga el evento de clic", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Cocinar</Button>);

    await userEvent.click(screen.getByRole("button", { name: "Cocinar" }));

    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("Card", () => {
  it("usa borde de 1px y radio de tarjeta", () => {
    render(<Card data-testid="card">Contenido</Card>);

    const card = screen.getByTestId("card");
    expect(card).toHaveClass("border", "border-line", "rounded-card");
  });
});

describe("Badge", () => {
  it("usa el tono neutro por defecto", () => {
    render(<Badge>Rápido</Badge>);

    expect(screen.getByText("Rápido")).toHaveClass("bg-raised", "text-ink-muted");
  });

  it("aplica el tono semántico solicitado", () => {
    render(<Badge tone="green">Cena</Badge>);

    expect(screen.getByText("Cena")).toHaveClass("bg-tag-green-surface");
  });
});

describe("Kbd", () => {
  it("renderiza una tecla física", () => {
    render(<Kbd>Esc</Kbd>);

    const key = screen.getByText("Esc");
    expect(key.tagName).toBe("KBD");
    expect(key).toHaveClass("border-line", "bg-raised", "font-mono");
  });
});

describe("BrandSeal", () => {
  it("expone la marca con etiqueta accesible", () => {
    render(<BrandSeal />);

    expect(screen.getByRole("img", { name: "Konda" })).toHaveTextContent("献");
  });

  it("se oculta a tecnologías de asistencia cuando es decorativo", () => {
    const { container } = render(<BrandSeal decorative />);

    const seal = container.firstElementChild;
    expect(seal).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
