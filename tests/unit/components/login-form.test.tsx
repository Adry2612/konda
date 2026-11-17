import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/app/(auth)/login/login-form";
import es from "@/messages/es.json";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
  signInWithOAuth: vi.fn(),
  signInWithOtp: vi.fn(),
  signInAnonymously: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signInWithOAuth: mocks.signInWithOAuth,
      signInWithOtp: mocks.signInWithOtp,
      signInAnonymously: mocks.signInAnonymously,
    },
  }),
}));

function renderForm({
  emailEnabled = false,
  initialError = null,
  nextPath = "/recipes/abc",
}: {
  emailEnabled?: boolean;
  initialError?: string | null;
  nextPath?: string;
} = {}) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <LoginForm
        emailEnabled={emailEnabled}
        initialError={initialError}
        nextPath={nextPath}
      />
    </NextIntlClientProvider>,
  );
}

async function clickWhenReady(
  user: ReturnType<typeof userEvent.setup>,
  name: string | RegExp,
) {
  const button = screen.getByRole("button", { name });
  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
  return button;
}

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.signInWithOAuth.mockResolvedValue({
      data: { provider: "google", url: "https://accounts.google.com" },
      error: null,
    });
    mocks.signInWithOtp.mockResolvedValue({ data: {}, error: null });
    mocks.signInAnonymously.mockResolvedValue({ data: {}, error: null });
  });

  it("muestra Google e invitado y oculta el correo por defecto", () => {
    renderForm();

    expect(
      screen.getByRole("button", { name: "Continuar con Google" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Probar sin cuenta" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Correo electrónico"),
    ).not.toBeInTheDocument();
  });

  it("inicia OAuth con Google y conserva la ruta solicitada", async () => {
    const user = userEvent.setup();
    renderForm();

    await clickWhenReady(user, "Continuar con Google");

    await waitFor(() => expect(mocks.signInWithOAuth).toHaveBeenCalledOnce());
    expect(mocks.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: expect.stringContaining(
          "/auth/callback?next=%2Frecipes%2Fabc",
        ),
      },
    });
  });

  it("muestra el formulario de correo cuando el flag está activo", () => {
    renderForm({ emailEnabled: true });

    expect(screen.getByLabelText("Correo electrónico")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Enviar enlace de acceso" }),
    ).toBeInTheDocument();
  });

  it("mantiene el enlace mágico operativo con el flag activo", async () => {
    const user = userEvent.setup();
    renderForm({ emailEnabled: true });

    await user.type(
      screen.getByLabelText("Correo electrónico"),
      "cook@example.com",
    );
    await clickWhenReady(user, "Enviar enlace de acceso");

    await waitFor(() => expect(mocks.signInWithOtp).toHaveBeenCalledOnce());
    expect(
      await screen.findByRole("heading", { name: "Revisa tu correo" }),
    ).toBeInTheDocument();
  });

  it("muestra un error accionable si Google falla", async () => {
    const user = userEvent.setup();
    mocks.signInWithOAuth.mockResolvedValue({
      data: { provider: "google", url: null },
      error: { message: "provider unavailable" },
    });
    renderForm();

    await clickWhenReady(user, "Continuar con Google");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo iniciar sesión con Google",
    );
  });

  it("entra como invitado y respeta la ruta solicitada", async () => {
    const user = userEvent.setup();
    renderForm();

    await clickWhenReady(user, "Probar sin cuenta");

    await waitFor(() => expect(mocks.signInAnonymously).toHaveBeenCalledOnce());
    expect(mocks.replace).toHaveBeenCalledWith("/recipes/abc");
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });
});
