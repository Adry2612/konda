import { act, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import {
  ServiceMode,
  type CookingRecipe,
} from "@/app/(cook)/recipes/[id]/cook/service-mode";
import { CHEF_MODE_STORAGE_KEY } from "@/lib/chef-modes/preference";
import { sessionStorageKey } from "@/lib/cooking/session";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

const recipe: CookingRecipe = {
  id: "r1",
  title: "Ramen",
  servings: 4,
  baseServings: 4,
  equipment: ["Cacerola"],
  ingredients: [
    { id: "i1", name: "Miso", quantity: 2, unit: "cucharadas", note: null },
    { id: "i2", name: "Sal", quantity: null, unit: null, note: "al gusto" },
  ],
  steps: [
    {
      id: "s1",
      instruction: "Calienta el caldo.",
      durationSeconds: 60, startSeconds: null,
      temperatures: [],
    },
    { id: "s2", instruction: "Sirve.", durationSeconds: null, startSeconds: null, temperatures: [] },
  ],
  styled: null,
};

function renderMode(custom: CookingRecipe = recipe) {
  return render(
    <NextIntlClientProvider locale="es" messages={es}>
      <ServiceMode recipe={custom} />
    </NextIntlClientProvider>,
  );
}

describe("ServiceMode", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mocks.push.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("muestra un paso cada vez con su posición", () => {
    renderMode();

    expect(screen.getByText("Calienta el caldo.")).toBeInTheDocument();
    expect(screen.getByText("Paso 1 de 2")).toBeInTheDocument();
    expect(screen.queryByText("Sirve.")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));

    expect(screen.getByText("Sirve.")).toBeInTheDocument();
    expect(screen.getByText("Paso 2 de 2")).toBeInTheDocument();
  });

  it("conserva la checklist al cambiar de paso y al remontar", () => {
    const first = renderMode();

    fireEvent.click(screen.getByRole("checkbox", { name: /Miso/ }));
    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));

    expect(screen.getByText("1 de 3 preparados")).toBeInTheDocument();

    first.unmount();
    renderMode();

    expect(screen.getByText("Sirve.")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Miso/ })).toBeChecked();
  });

  it("incluye los utensilios en la preparación y en el progreso", () => {
    renderMode();

    expect(screen.getByText("0 de 3 preparados")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "Cacerola" }));

    expect(screen.getByText("1 de 3 preparados")).toBeInTheDocument();
  });

  it("indica las raciones elegidas y si están ajustadas", () => {
    renderMode({ ...recipe, servings: 2, baseServings: 4 });

    expect(screen.getByText("2 raciones · cantidades ajustadas")).toBeInTheDocument();
  });

  it("muestra las temperaturas del paso actual sin tocar el temporizador", () => {
    renderMode({
      ...recipe,
      steps: [
        {
          id: "s1",
          instruction: "Fríe el pollo.",
          durationSeconds: 60, startSeconds: null,
          temperatures: [
            { celsius: 180, context: "oil", source: "recipe" },
            { celsius: 75, context: "internal", source: "suggested" },
          ],
        },
        { id: "s2", instruction: "Sirve.", durationSeconds: null, startSeconds: null, temperatures: [] },
      ],
    });

    expect(screen.getByText(/180 °C/)).toBeInTheDocument();
    expect(screen.getByText(/aceite/)).toBeInTheDocument();
    expect(screen.getByText("Sugerida")).toBeInTheDocument();
    expect(screen.getByText("01:00")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));

    expect(screen.queryByText(/180 °C/)).not.toBeInTheDocument();
    expect(screen.queryByText("Sugerida")).not.toBeInTheDocument();
    expect(screen.getByText("Sirve.")).toBeInTheDocument();
  });

  it("avisa al terminar el temporizador una sola vez", () => {
    vi.useFakeTimers();
    renderMode();

    fireEvent.click(screen.getByRole("button", { name: "Iniciar" }));

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.getByText("Tiempo cumplido")).toBeInTheDocument();
    expect(screen.getByText("00:00")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5_000);
    });

    expect(screen.getAllByText("Tiempo cumplido")).toHaveLength(1);
  });

  it("pausa y reanuda el temporizador", () => {
    vi.useFakeTimers();
    renderMode();

    fireEvent.click(screen.getByRole("button", { name: "Iniciar" }));

    act(() => {
      vi.advanceTimersByTime(15_000);
    });

    fireEvent.click(screen.getByRole("button", { name: "Pausar" }));

    const paused = screen.getByText("00:45");
    expect(paused).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    expect(screen.getByText("00:45")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reanudar" })).toBeInTheDocument();
  });

  it("muestra la narración y mantiene la duración original del temporizador", () => {
    vi.useFakeTimers();
    window.localStorage.setItem(CHEF_MODE_STORAGE_KEY, "bear");

    renderMode({
      ...recipe,
      styled: {
        mode: "bear",
        closing: "¡Servicio!",
        steps: [
          {
            speaker: "carmy",
            instruction: "Calienta el caldo, fuego alto.",
          },
          { speaker: "richie", instruction: "Sirve." },
        ],
      },
    });

    expect(screen.getByText(/Carmy/)).toBeInTheDocument();
    expect(
      screen.getByText("Calienta el caldo, fuego alto."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Calienta el caldo.")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Iniciar" }));

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(screen.getByText("Tiempo cumplido")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Ver original" }));

    expect(screen.getByText("Calienta el caldo.")).toBeInTheDocument();
  });

  it("mantiene las temperaturas visibles con narración chef", () => {
    window.localStorage.setItem(CHEF_MODE_STORAGE_KEY, "bear");

    renderMode({
      ...recipe,
      steps: [
        {
          id: "s1",
          instruction: "Fríe el pollo.",
          durationSeconds: 60, startSeconds: null,
          temperatures: [
            { celsius: 180, context: "oil", source: "recipe" },
          ],
        },
        { id: "s2", instruction: "Sirve.", durationSeconds: null, startSeconds: null, temperatures: [] },
      ],
      styled: {
        mode: "bear",
        closing: "¡Servicio!",
        steps: [
          {
            speaker: "carmy",
            instruction: "Fuego alto. El pollo, dorado. Vamos.",
          },
          { speaker: "richie", instruction: "Sirve." },
        ],
      },
    });

    expect(
      screen.getByText("Fuego alto. El pollo, dorado. Vamos."),
    ).toBeInTheDocument();
    expect(screen.getByText(/180 °C/)).toBeInTheDocument();
    expect(screen.getByText(/aceite/)).toBeInTheDocument();
  });

  it("muestra la pantalla de cierre al terminar el último paso", () => {
    renderMode();

    fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    fireEvent.click(screen.getByRole("button", { name: "Terminar" }));

    expect(screen.getByText("Servicio terminado")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Volver a la receta" }),
    ).toBeInTheDocument();
  });

  it("permite descartar la sesión desde el diálogo de salida", () => {
    renderMode();

    fireEvent.click(screen.getByRole("button", { name: "Salir" }));
    fireEvent.click(screen.getByRole("button", { name: "Descartar sesión" }));

    expect(window.localStorage.getItem(sessionStorageKey("r1"))).toBeNull();
    expect(mocks.push).toHaveBeenCalledWith("/recipes/r1");
  });

  it("conserva la sesión al salir sin descartar", () => {
    renderMode();

    fireEvent.click(screen.getByRole("button", { name: "Salir" }));
    fireEvent.click(screen.getByRole("button", { name: "Conservar y salir" }));

    expect(
      window.localStorage.getItem(sessionStorageKey("r1")),
    ).not.toBeNull();
    expect(mocks.push).toHaveBeenCalledWith("/recipes/r1");
  });
});
