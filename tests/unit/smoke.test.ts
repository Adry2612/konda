import { describe, expect, it } from "vitest";

describe("entorno de pruebas", () => {
  it("ejecuta pruebas en jsdom", () => {
    expect(typeof document).toBe("object");
  });
});
