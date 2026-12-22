import { act, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import es from "@/messages/es.json";
import { AuthReturnClient } from "@/app/auth/return/auth-return-client";

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

class FakeBroadcastChannel {
  static instances: FakeBroadcastChannel[] = [];

  listeners = new Set<(event: MessageEvent) => void>();
  posted: unknown[] = [];
  close = vi.fn();

  constructor(readonly name: string) {
    FakeBroadcastChannel.instances.push(this);
  }

  addEventListener(type: string, listener: (event: MessageEvent) => void) {
    if (type === "message") {
      this.listeners.add(listener);
    }
  }

  removeEventListener(type: string, listener: (event: MessageEvent) => void) {
    if (type === "message") {
      this.listeners.delete(listener);
    }
  }

  postMessage(data: unknown) {
    this.posted.push(data);
  }

  emit(data: unknown) {
    for (const listener of this.listeners) {
      listener({ data } as MessageEvent);
    }
  }
}

function renderReturn() {
  render(
    <NextIntlClientProvider locale="es" messages={es}>
      <AuthReturnClient next="/recipes/abc" />
    </NextIntlClientProvider>,
  );

  const channel = FakeBroadcastChannel.instances.at(-1);

  if (!channel) {
    throw new Error("No se creó el canal");
  }

  return channel;
}

describe("AuthReturnClient", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    FakeBroadcastChannel.instances = [];
    vi.stubGlobal("BroadcastChannel", FakeBroadcastChannel);
    vi.useFakeTimers();
  });

  it("navega al destino cuando ninguna pestaña responde", () => {
    renderReturn();

    expect(screen.getByRole("status")).toHaveTextContent("Abriendo Konda");

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(mocks.replace).toHaveBeenCalledWith("/recipes/abc");
  });

  it("pide foco a la pestaña existente y navega si el cierre se bloquea", () => {
    const close = vi.spyOn(window, "close").mockImplementation(() => {});
    const channel = renderReturn();
    const message = channel.posted[0] as { id: string };

    act(() => {
      channel.emit({ type: "auth-ack", id: message.id });
    });

    expect(close).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(mocks.replace).toHaveBeenCalledWith("/recipes/abc");
  });

  it("no navega si la pestaña consigue cerrarse", () => {
    let closed = false;
    Object.defineProperty(window, "closed", {
      configurable: true,
      get: () => closed,
    });
    vi.spyOn(window, "close").mockImplementation(() => {
      closed = true;
    });
    const channel = renderReturn();
    const message = channel.posted[0] as { id: string };

    act(() => {
      channel.emit({ type: "auth-ack", id: message.id });
    });
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
