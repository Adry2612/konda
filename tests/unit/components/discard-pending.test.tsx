import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";

const mocks = vi.hoisted(() => ({
  discardPendingRecipe: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));

vi.mock("@/app/(app)/recipes/pending/actions", () => ({
  discardPendingRecipe: mocks.discardPendingRecipe,
}));

const { DiscardPendingButton } = await import(
  "@/components/pending/discard-pending-button"
);

describe("DiscardPendingButton", () => {
  beforeEach(() => {
    mocks.discardPendingRecipe.mockReset().mockResolvedValue({ ok: true });
    mocks.refresh.mockReset();
  });

  it("cancela sin descartar la pendiente", async () => {
    render(
      <NextIntlClientProvider locale="es" messages={es}>
        <DiscardPendingButton id="p1" />
      </NextIntlClientProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Descartar" }));
    expect(screen.getByText("¿Descartar esta receta pendiente?")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(
      screen.queryByText("¿Descartar esta receta pendiente?"),
    ).not.toBeInTheDocument();
    expect(mocks.discardPendingRecipe).not.toHaveBeenCalled();
  });

  it("descarta tras la confirmación y refresca la lista", async () => {
    render(
      <NextIntlClientProvider locale="es" messages={es}>
        <DiscardPendingButton id="p1" />
      </NextIntlClientProvider>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Descartar" }));
    await userEvent.click(
      screen.getAllByRole("button", { name: "Descartar" })[0],
    );

    expect(mocks.discardPendingRecipe).toHaveBeenCalledWith("p1");
    expect(mocks.refresh).toHaveBeenCalled();
  });
});
