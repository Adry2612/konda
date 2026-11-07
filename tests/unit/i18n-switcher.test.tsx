import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { LocaleSwitcher } from "@/components/app-shell/locale-switcher";

const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: null } }),
    },
    from: () => ({
      update: () => ({ eq: async () => ({ error: null }) }),
    }),
  }),
}));

function renderSwitcher(locale: "es" | "en" = "es") {
  return render(
    <NextIntlClientProvider locale={locale} messages={es}>
      <LocaleSwitcher />
    </NextIntlClientProvider>,
  );
}

describe("LocaleSwitcher", () => {
  beforeEach(() => {
    refresh.mockClear();
    document.cookie = "konda.locale=; path=/; max-age=0";
  });

  it("marca el idioma activo", () => {
    renderSwitcher("es");

    expect(screen.getByRole("button", { name: "es" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "en" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("guarda la elección en cookie y refresca la interfaz sin recargar", async () => {
    renderSwitcher("es");

    await userEvent.click(screen.getByRole("button", { name: "en" }));

    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(document.cookie).toContain("konda.locale=en");
  });
});
