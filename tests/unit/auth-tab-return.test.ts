import { describe, expect, it } from "vitest";
import {
  createAuthReturnMessage,
  isAuthAckMessage,
  isAuthReturnMessage,
  parseAuthTabMessage,
  safeAuthNextPath,
} from "@/lib/auth/tab-return";

describe("coordinación de pestañas del acceso", () => {
  it("solo admite destinos internos", () => {
    expect(safeAuthNextPath("/recipes/abc")).toBe("/recipes/abc");
    expect(safeAuthNextPath(null)).toBe("/");
    expect(safeAuthNextPath("https://example.com")).toBe("/");
    expect(safeAuthNextPath("//evil.example")).toBe("/");
  });

  it("crea un mensaje de retorno sin tokens y con id único", () => {
    const first = createAuthReturnMessage("/recipes/abc");
    const second = createAuthReturnMessage("/recipes/abc");

    expect(first).toMatchObject({
      type: "auth-return",
      next: "/recipes/abc",
    });
    expect(first.id.length).toBeGreaterThan(0);
    expect(first.id).not.toBe(second.id);
    expect(isAuthReturnMessage(first)).toBe(true);
    expect(isAuthReturnMessage({ ...first, next: undefined })).toBe(false);
  });

  it("reconoce acuses y descarta mensajes ajenos", () => {
    expect(isAuthAckMessage({ type: "auth-ack", id: "abc" })).toBe(true);
    expect(isAuthAckMessage({ type: "auth-ack" })).toBe(false);
    expect(parseAuthTabMessage('{"type":"auth-ack","id":"abc"}')).toEqual({
      type: "auth-ack",
      id: "abc",
    });
    expect(parseAuthTabMessage("no es json")).toBeNull();
    expect(parseAuthTabMessage({ type: "otro" })).toBeNull();
  });
});
