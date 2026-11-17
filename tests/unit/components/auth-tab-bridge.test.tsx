import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthTabBridge } from "@/components/app-shell/auth-tab-bridge";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  pathname: "/",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
  usePathname: () => mocks.pathname,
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

function renderBridge() {
  render(<AuthTabBridge />);

  const channel = FakeBroadcastChannel.instances.at(-1);

  if (!channel) {
    throw new Error("No se creó el canal");
  }

  return channel;
}

describe("AuthTabBridge", () => {
  beforeEach(() => {
    mocks.replace.mockReset();
    mocks.pathname = "/";
    FakeBroadcastChannel.instances = [];
    vi.stubGlobal("BroadcastChannel", FakeBroadcastChannel);
    vi.spyOn(window, "focus").mockImplementation(() => {});
  });

  it("toma el foco, navega y confirma el acuse", () => {
    const channel = renderBridge();

    act(() => {
      channel.emit({
        type: "auth-return",
        id: "sesion-1",
        next: "/recipes/abc",
      });
    });

    expect(window.focus).toHaveBeenCalledTimes(1);
    expect(mocks.replace).toHaveBeenCalledWith("/recipes/abc");
    expect(channel.posted).toContainEqual({
      type: "auth-ack",
      id: "sesion-1",
    });
  });

  it("no navega dos veces con el mismo mensaje", () => {
    const channel = renderBridge();

    act(() => {
      channel.emit({
        type: "auth-return",
        id: "sesion-1",
        next: "/recipes/abc",
      });
      channel.emit({
        type: "auth-return",
        id: "sesion-1",
        next: "/recipes/abc",
      });
    });

    expect(mocks.replace).toHaveBeenCalledTimes(1);
  });

  it("no se escucha a sí mismo en la página de retorno", () => {
    mocks.pathname = "/auth/return";

    render(<AuthTabBridge />);

    expect(FakeBroadcastChannel.instances).toHaveLength(0);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("funciona con el respaldo de storage", () => {
    render(<AuthTabBridge />);

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "konda-auth-return",
          newValue: JSON.stringify({
            type: "auth-return",
            id: "sesion-2",
            next: "/pantry",
          }),
        }),
      );
    });

    expect(mocks.replace).toHaveBeenCalledWith("/pantry");
  });
});
