import { describe, expect, it } from "vitest";
import {
  activeMinutes,
  formatMinutes,
  formatStepDuration,
  splitMinutes,
} from "@/lib/recipes/time";

describe("activeMinutes", () => {
  it("suma preparación y cocción", () => {
    expect(activeMinutes({ prepMinutes: 20, cookMinutes: 35 })).toBe(55);
  });

  it("no suma la espera porque no forma parte del tiempo activo", () => {
    expect(
      activeMinutes({
        prepMinutes: 10,
        cookMinutes: 20,
        // La espera se guarda aparte y no la recibe este helper.
        waitMinutes: 480,
      } as Parameters<typeof activeMinutes>[0]),
    ).toBe(30);
  });

  it("acepta solo preparación o solo cocción", () => {
    expect(activeMinutes({ prepMinutes: 15, cookMinutes: null })).toBe(15);
    expect(activeMinutes({ prepMinutes: null, cookMinutes: 40 })).toBe(40);
  });

  it("devuelve null cuando no hay ningún tiempo", () => {
    expect(activeMinutes({ prepMinutes: null, cookMinutes: null })).toBeNull();
  });

  it("mantiene los cero minutos explícitos", () => {
    expect(activeMinutes({ prepMinutes: 0, cookMinutes: null })).toBe(0);
  });
});

describe("formatMinutes", () => {
  it("usa minutos por debajo de una hora", () => {
    expect(formatMinutes(10)).toBe("10 min");
    expect(formatMinutes(59)).toBe("59 min");
  });

  it("usa horas y minutos a partir de una hora", () => {
    expect(formatMinutes(60)).toBe("1h");
    expect(formatMinutes(80)).toBe("1h 20min");
    expect(formatMinutes(135)).toBe("2h 15min");
  });

  it("devuelve un guion cuando no hay tiempo", () => {
    expect(formatMinutes(null)).toBe("—");
  });
});

describe("splitMinutes", () => {
  it("separa valor y unidad para la barra de resumen", () => {
    expect(splitMinutes(10)).toEqual({ value: "10", unit: "min" });
    expect(splitMinutes(60)).toEqual({ value: "1h", unit: "" });
    expect(splitMinutes(80)).toEqual({ value: "1h 20", unit: "min" });
    expect(splitMinutes(null)).toEqual({ value: "—", unit: "" });
  });
});

describe("formatStepDuration", () => {
  it("muestra segundos, minutos u horas", () => {
    expect(formatStepDuration(30)).toBe("30 s");
    expect(formatStepDuration(120)).toBe("2 min");
    expect(formatStepDuration(5400)).toBe("1h 30min");
  });
});
